// Testa o banco com PGlite (PostgreSQL em WebAssembly), aplicando as migrações reais.
// Stub de auth.uid() e dos papéis anon/authenticated imita o Supabase.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";

const RAIZ = new URL("../", import.meta.url).pathname;
const A = "a0000000-0000-0000-0000-000000000001"; // Ana, anfitriã
const B = "a0000000-0000-0000-0000-000000000002"; // Bruno
const C = "a0000000-0000-0000-0000-000000000003"; // Carla
const D = "a0000000-0000-0000-0000-000000000004"; // Dani, fora da sala

let db;

before(async () => {
  db = await PGlite.create({ extensions: { unaccent } });
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
  `);
  const migracoes = join(RAIZ, "migrations");
  for (const arq of readdirSync(migracoes).sort()) {
    await db.exec(readFileSync(join(migracoes, arq), "utf8"));
  }
  await db.exec(readFileSync(join(RAIZ, "seed.sql"), "utf8"));
});

after(async () => {
  await db?.close();
});

// Executa a consulta com o papel authenticated e o uid informado, como o cliente faria.
async function como(uid, sql) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`);
  try {
    return await db.query(sql);
  } finally {
    await db.exec("reset role;");
  }
}

// Consulta como superusuário, para checar o estado interno.
const admin = (sql) => db.query(sql);

test("funções de normalização e acerto direto", async () => {
  const n = await admin(`select normalizar_resposta('  vasilha   de óleo ') as t`);
  assert.equal(n.rows[0].t, "Vasilha de óleo.");
  const a1 = await admin(`select acerto_direto('Uma vasilha qualquer', array['vasilha','bico']) as ok`);
  assert.equal(a1.rows[0].ok, false);
  const a2 = await admin(`select acerto_direto('VASILHA com BICO', array['vasilha','bico']) as ok`);
  assert.equal(a2.rows[0].ok, true);
  // Com 5 palavras-chave, o mínimo é 3: duas não bastam, três bastam.
  const cinco = `array['vasilha','recipiente','óleo','azeite','bico']`;
  const b1 = await admin(`select acerto_direto('vasilha com bico', ${cinco}) as ok`);
  assert.equal(b1.rows[0].ok, false);
  const b2 = await admin(`select acerto_direto('vasilha com bico e óleo', ${cinco}) as ok`);
  assert.equal(b2.rows[0].ok, true);
});

let sala;
let codigo;
let rodada1;
let rodada2;
let idAcertoDeAna;

test("criação e entrada em sala", async () => {
  const r = await como(A, `select * from criar_sala('Ana')`);
  sala = r.rows[0].id_sala;
  codigo = r.rows[0].codigo_sala;
  assert.match(codigo, /^[A-HJKMNP-Z2-9]{6}$/);

  await como(B, `select entrar_sala('${codigo}', 'Bruno')`);
  await como(C, `select entrar_sala('${codigo}', 'Carla')`);
  // Entrar de novo não duplica.
  await como(B, `select entrar_sala('${codigo}', 'Bruno')`);
  const n = await admin(`select count(*)::int as n from jogadores where sala_id = '${sala}'`);
  assert.equal(n.rows[0].n, 3);
});

test("só o anfitrião inicia, e só com 3 jogadores e verbetes suficientes", async () => {
  await admin(`update salas set total_rodadas = 2 where id = '${sala}'`);
  await assert.rejects(como(B, `select iniciar_partida('${sala}')`), /apenas o anfitrião/);
  await como(A, `select iniciar_partida('${sala}')`);
  const r = await como(A, `select id from rodadas where sala_id = '${sala}' and numero = 1`);
  rodada1 = r.rows[0].id;
});

test("escrita: acerto direto, sem vazar as respostas dos outros", async () => {
  // O verbete é sorteado; a resposta de acerto usa duas palavras-chave dele.
  const pal = (await admin(`select v.palavras_chave from rodada_segredo s join verbetes v on v.id = s.verbete_id where s.rodada_id = '${rodada1}'`)).rows[0].palavras_chave;
  const textoAcerto = `Algo com ${pal[0]}, ${pal[1]} e ${pal[2]}`;
  const a = await como(A, `select enviar_definicao('${rodada1}', '${textoAcerto}') as acerto`);
  assert.equal(a.rows[0].acerto, true);
  const b = await como(B, `select enviar_definicao('${rodada1}', 'Coisa sem relação alguma') as acerto`);
  assert.equal(b.rows[0].acerto, false);
  await como(C, `select enviar_definicao('${rodada1}', 'Pote de cerâmica para temperos') as acerto`);

  // Durante a escrita, Bruno só vê a própria definição.
  const visiveis = await como(B, `select count(*)::int as n from definicoes where rodada_id = '${rodada1}'`);
  assert.equal(visiveis.rows[0].n, 1);

  await assert.rejects(
    como(B, `select enviar_definicao('${rodada1}', 'Outra tentativa')`),
    /já enviou/
  );
});

test("encerrar escrita, votação secreta e voto sem trapaça", async () => {
  await como(B, `select encerrar_escrita('${rodada1}')`);

  // Votação: Bruno vê definições de Ana? Não, o acerto de Ana fica fora. Vê real, sistema, a sua e a de Carla.
  const vis = await como(B, `select count(*)::int as n from definicoes where rodada_id = '${rodada1}'`);
  assert.equal(vis.rows[0].n, 4);

  const defs = await como(B, `select id, tipo, autor_id from definicoes where rodada_id = '${rodada1}'`);
  const real = defs.rows.find((d) => d.tipo === "real").id;
  const sistema = defs.rows.find((d) => d.tipo === "sistema").id;
  const minha = (await como(B, `select id from definicoes where rodada_id = '${rodada1}' and tipo='jogador'`)).rows[0].id;

  idAcertoDeAna = (await admin(`select id from definicoes where rodada_id = '${rodada1}' and acerto_direto`)).rows[0].id;

  await assert.rejects(como(B, `select votar('${minha}')`), /própria definição/);
  await assert.rejects(como(B, `select votar('${idAcertoDeAna}')`), /não está na votação|não encontrada/);

  await como(B, `select votar('${real}')`);
  await assert.rejects(como(B, `select votar('${sistema}')`), /já votou/);
  await como(C, `select votar('${sistema}')`);

  // Ana (anfitriã) vota na definição de Bruno.
  const defDeBruno = (await como(A, `select id from definicoes where rodada_id = '${rodada1}' and tipo='jogador' and autor_id = (select id from jogadores where auth_uid = '${B}')`)).rows[0].id;
  await como(A, `select votar('${defDeBruno}')`);
});

test("apuração: pontos batem com a regra 5 / 2 / 1", async () => {
  await como(A, `select encerrar_votacao('${rodada1}')`);
  const p = await admin(`
    select j.nome, coalesce(sum(p.valor), 0)::int as total
    from jogadores j left join pontos p on p.jogador_id = j.id and p.rodada_id = '${rodada1}'
    where j.sala_id = '${sala}' group by j.nome order by j.nome`);
  const mapa = Object.fromEntries(p.rows.map((r) => [r.nome, r.total]));
  assert.equal(mapa.Ana, 5);   // acerto na escrita
  assert.equal(mapa.Bruno, 3); // voto na real (2) + voto recebido (1)
  assert.equal(mapa.Carla, 0);
});

test("placar: depois da apuração, todas as definições ficam visíveis", async () => {
  const r = await como(B, `select count(*)::int as n from definicoes where rodada_id = '${rodada1}'`);
  assert.equal(r.rows[0].n, 5);
});

test("avanço de rodada: só o anfitrião, e só depois do placar", async () => {
  await assert.rejects(como(B, `select avancar_rodada('${sala}')`), /apenas o anfitrião/);
  await como(A, `select avancar_rodada('${sala}')`);
  const r = await como(A, `select id, fase from rodadas where sala_id = '${sala}' and numero = 2`);
  rodada2 = r.rows[0].id;
  assert.equal(r.rows[0].fase, "escrita");
});

test("rodada 2 até o fim: todos escrevem, votam na real, e a partida termina", async () => {
  await como(A, `select enviar_definicao('${rodada2}', 'Algo qualquer')`);
  await como(B, `select enviar_definicao('${rodada2}', 'Outra coisa')`);
  await como(C, `select enviar_definicao('${rodada2}', 'Mais uma')`);
  await como(A, `select encerrar_escrita('${rodada2}')`);

  const real = (await admin(`select id from definicoes where rodada_id = '${rodada2}' and tipo='real'`)).rows[0].id;
  await como(A, `select votar('${real}')`);
  await como(B, `select votar('${real}')`);
  await como(C, `select votar('${real}')`);
  await como(A, `select encerrar_votacao('${rodada2}')`);

  await como(A, `select avancar_rodada('${sala}')`);
  const s = await admin(`select status from salas where id = '${sala}'`);
  assert.equal(s.rows[0].status, "fim");

  const p = await admin(`
    select j.nome, coalesce(sum(p.valor), 0)::int as total
    from jogadores j left join pontos p on p.jogador_id = j.id
    where j.sala_id = '${sala}' group by j.nome order by j.nome`);
  const mapa = Object.fromEntries(p.rows.map((r) => [r.nome, r.total]));
  assert.equal(mapa.Ana, 5 + 2);
  assert.equal(mapa.Bruno, 3 + 2);
  assert.equal(mapa.Carla, 0 + 2);
});

test("palavra da rodada: visível para membros, negada a quem está fora", async () => {
  const r = await como(B, `select * from palavra_da_rodada('${rodada1}')`);
  assert.equal(r.rows.length, 1);
  assert.ok(r.rows[0].palavra_rodada.length > 0);
  await assert.rejects(como(D, `select * from palavra_da_rodada('${rodada1}')`), /não está nesta sala/);
});

test("isolamento: quem não está na sala não vê nada dela", async () => {
  const r = await como(D, `select count(*)::int as n from salas`);
  assert.equal(r.rows[0].n, 0);
  const j = await como(D, `select count(*)::int as n from jogadores`);
  assert.equal(j.rows[0].n, 0);
});

test("segurança: segredos e escritas diretas são bloqueados", async () => {
  await assert.rejects(como(B, `select * from rodada_segredo`), /permission denied/);
  await assert.rejects(como(B, `select * from verbetes`), /permission denied/);
  await assert.rejects(
    como(B, `insert into definicoes (rodada_id, tipo, texto) values ('${rodada1}', 'real', 'falsificada')`),
    /permission denied/
  );
  await assert.rejects(como(B, `update salas set status = 'fim'`), /permission denied/);
});

test("anônimo não lê nada", async () => {
  await db.exec("reset role; set role anon;");
  try {
    await assert.rejects(db.query("select * from salas"), /permission denied/);
    await assert.rejects(db.query("select criar_sala('x')"), /permission denied/);
  } finally {
    await db.exec("reset role;");
  }
});
