-- Esquema do Verbete Falso.
-- Verbetes e o verbete sorteado por rodada ficam fora do alcance do cliente (ver 0002).

create extension if not exists unaccent;

create table verbetes (
  id serial primary key,
  palavra text not null,
  classe text not null,
  definicao_real text not null,
  definicao_falsa_sistema text not null,
  palavras_chave text[] not null check (cardinality(palavras_chave) >= 2)
);

create table salas (
  id uuid primary key default gen_random_uuid(),
  -- Sem I, L, O, 0 e 1 para evitar confusão ao ler o código em voz alta.
  codigo text not null unique check (codigo ~ '^[A-HJKMNP-Z2-9]{6}$'),
  host_uid uuid not null,
  status text not null default 'lobby' check (status in ('lobby', 'jogando', 'fim')),
  total_rodadas int not null default 5 check (total_rodadas between 1 and 20),
  rodada_atual int not null default 0,
  criada_em timestamptz not null default now()
);

create table jogadores (
  id uuid primary key default gen_random_uuid(),
  sala_id uuid not null references salas(id) on delete cascade,
  auth_uid uuid not null,
  nome text not null check (char_length(btrim(nome)) between 1 and 20),
  entrou_em timestamptz not null default now(),
  unique (sala_id, auth_uid)
);

create table rodadas (
  id uuid primary key default gen_random_uuid(),
  sala_id uuid not null references salas(id) on delete cascade,
  numero int not null check (numero >= 1),
  fase text not null default 'pendente' check (fase in ('pendente', 'escrita', 'votacao', 'placar')),
  prazo_escrita timestamptz,
  unique (sala_id, numero)
);

-- Qual verbete foi sorteado. Sem política de leitura para clientes.
create table rodada_segredo (
  rodada_id uuid primary key references rodadas(id) on delete cascade,
  verbete_id int not null references verbetes(id)
);

create table definicoes (
  id uuid primary key default gen_random_uuid(),
  rodada_id uuid not null references rodadas(id) on delete cascade,
  tipo text not null check (tipo in ('real', 'jogador', 'sistema')),
  autor_id uuid references jogadores(id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 500),
  acerto_direto boolean not null default false,
  check ((tipo = 'jogador') = (autor_id is not null)),
  check (not acerto_direto or tipo = 'jogador')
);

-- Um texto por jogador por rodada.
create unique index definicoes_um_por_autor
  on definicoes (rodada_id, autor_id) where autor_id is not null;

create table votos (
  rodada_id uuid not null references rodadas(id) on delete cascade,
  votante_id uuid not null references jogadores(id) on delete cascade,
  definicao_id uuid not null references definicoes(id) on delete cascade,
  primary key (rodada_id, votante_id)
);

create table pontos (
  id bigserial primary key,
  sala_id uuid not null references salas(id) on delete cascade,
  rodada_id uuid not null references rodadas(id) on delete cascade,
  jogador_id uuid not null references jogadores(id) on delete cascade,
  valor int not null check (valor > 0),
  motivo text not null check (motivo in ('acerto_escrita', 'voto_real', 'voto_recebido'))
);

create index jogadores_sala_idx on jogadores (sala_id);
create index rodadas_sala_idx on rodadas (sala_id);
create index definicoes_rodada_idx on definicoes (rodada_id);
create index votos_definicao_idx on votos (definicao_id);
create index pontos_sala_idx on pontos (sala_id);
create index pontos_jogador_idx on pontos (jogador_id);
