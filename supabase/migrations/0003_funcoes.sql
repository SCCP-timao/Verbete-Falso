-- Funções de jogo. Toda escrita do cliente passa por aqui.
-- Regras espelham src/motor/: normalização, acerto direto e pontuação (5 / 2 / 1).

create or replace function normalizar_resposta(p_texto text) returns text
language plpgsql immutable as $$
declare
  v_limpo text := regexp_replace(btrim(p_texto), '\s+', ' ', 'g');
begin
  if v_limpo = '' then
    return '';
  end if;
  v_limpo := upper(left(v_limpo, 1)) || substr(v_limpo, 2);
  if v_limpo ~ '[.!?]$' then
    return v_limpo;
  end if;
  return v_limpo || '.';
end;
$$;

-- Mínimo de palavras-chave: metade do verbete, arredondada para cima, com piso de 2.
-- Espelha minimoPalavrasChave em src/motor/acerto.ts. Mantenha os dois iguais.
create or replace function minimo_palavras_chave(p_total int) returns int
language sql immutable as $$
  select greatest(2, ceil(p_total / 2.0)::int);
$$;

create or replace function acerto_direto(p_resposta text, p_palavras text[]) returns boolean
language sql stable as $$
  select (
    select count(*) from unnest(p_palavras) k
    where position(lower(unaccent(k)) in lower(unaccent(p_resposta))) > 0
  ) >= minimo_palavras_chave(cardinality(p_palavras));
$$;

create or replace function criar_sala(p_nome text)
returns table (id_sala uuid, codigo_sala text)
language plpgsql security definer set search_path = public as $$
declare
  v_alfabeto constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_codigo text;
  v_sala uuid;
begin
  if auth.uid() is null then
    raise exception 'não autenticado';
  end if;
  loop
    v_codigo := '';
    for i in 1..6 loop
      v_codigo := v_codigo || substr(v_alfabeto, 1 + floor(random() * length(v_alfabeto))::int, 1);
    end loop;
    exit when not exists (select 1 from salas s where s.codigo = v_codigo);
  end loop;

  insert into salas (codigo, host_uid) values (v_codigo, auth.uid())
    returning salas.id into v_sala;
  insert into jogadores (sala_id, auth_uid, nome) values (v_sala, auth.uid(), p_nome);

  return query select v_sala, v_codigo;
end;
$$;

create or replace function entrar_sala(p_codigo text, p_nome text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_sala salas;
  v_jogador uuid;
begin
  if auth.uid() is null then
    raise exception 'não autenticado';
  end if;

  select * into v_sala from salas s where s.codigo = upper(btrim(p_codigo));
  if not found then
    raise exception 'sala não encontrada';
  end if;

  -- Quem já está na sala pode reabrir o app sem ser contado de novo.
  select j.id into v_jogador from jogadores j
    where j.sala_id = v_sala.id and j.auth_uid = auth.uid();
  if found then
    return v_jogador;
  end if;

  if v_sala.status <> 'lobby' then
    raise exception 'a partida já começou';
  end if;

  insert into jogadores (sala_id, auth_uid, nome) values (v_sala.id, auth.uid(), p_nome)
    returning jogadores.id into v_jogador;
  return v_jogador;
end;
$$;

create or replace function iniciar_partida(p_sala uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_sala salas;
  v_verbete verbetes;
  v_rodada uuid;
  v_numero int := 0;
  v_jogadores int;
begin
  select * into v_sala from salas s where s.id = p_sala for update;
  if not found or v_sala.host_uid <> auth.uid() then
    raise exception 'apenas o anfitrião pode iniciar';
  end if;
  if v_sala.status <> 'lobby' then
    raise exception 'partida já iniciada';
  end if;

  select count(*) into v_jogadores from jogadores j where j.sala_id = p_sala;
  if v_jogadores < 3 then
    raise exception 'são necessários pelo menos 3 jogadores';
  end if;
  if (select count(*) from verbetes) < v_sala.total_rodadas then
    raise exception 'verbetes insuficientes para o número de rodadas';
  end if;

  for v_verbete in
    select * from verbetes order by random() limit v_sala.total_rodadas
  loop
    v_numero := v_numero + 1;
    insert into rodadas (sala_id, numero, fase, prazo_escrita)
      values (
        p_sala,
        v_numero,
        case when v_numero = 1 then 'escrita' else 'pendente' end,
        case when v_numero = 1 then now() + interval '90 seconds' end
      )
      returning rodadas.id into v_rodada;

    insert into rodada_segredo (rodada_id, verbete_id) values (v_rodada, v_verbete.id);

    insert into definicoes (rodada_id, tipo, texto) values
      (v_rodada, 'real', normalizar_resposta(v_verbete.definicao_real)),
      (v_rodada, 'sistema', normalizar_resposta(v_verbete.definicao_falsa_sistema));
  end loop;

  update salas set status = 'jogando', rodada_atual = 1 where salas.id = p_sala;
end;
$$;

-- Envia a definição inventada. Acerto direto ganha 5 pontos e não entra na votação.
create or replace function enviar_definicao(p_rodada uuid, p_texto text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_rodada rodadas;
  v_jogador uuid;
  v_palavras text[];
  v_texto text;
  v_acerto boolean;
begin
  select * into v_rodada from rodadas r where r.id = p_rodada;
  if not found then
    raise exception 'rodada não encontrada';
  end if;

  v_jogador := meu_jogador(v_rodada.sala_id);
  if v_jogador is null then
    raise exception 'você não está nesta sala';
  end if;
  if v_rodada.fase <> 'escrita' then
    raise exception 'fora da fase de escrita';
  end if;
  if now() > v_rodada.prazo_escrita then
    raise exception 'tempo de escrita esgotado';
  end if;
  if char_length(btrim(p_texto)) = 0 or char_length(p_texto) > 200 then
    raise exception 'a resposta precisa ter de 1 a 200 caracteres';
  end if;
  if exists (select 1 from definicoes d where d.rodada_id = p_rodada and d.autor_id = v_jogador) then
    raise exception 'você já enviou uma resposta nesta rodada';
  end if;

  v_texto := normalizar_resposta(p_texto);
  select v.palavras_chave into v_palavras
    from rodada_segredo s join verbetes v on v.id = s.verbete_id
    where s.rodada_id = p_rodada;
  v_acerto := acerto_direto(v_texto, v_palavras);

  insert into definicoes (rodada_id, tipo, autor_id, texto, acerto_direto)
    values (p_rodada, 'jogador', v_jogador, v_texto, v_acerto);

  if v_acerto then
    insert into pontos (sala_id, rodada_id, jogador_id, valor, motivo)
      values (v_rodada.sala_id, p_rodada, v_jogador, 5, 'acerto_escrita');
  end if;

  return v_acerto;
end;
$$;

-- Encerra a escrita quando todos enviaram ou o prazo acabou, e abre a votação.
create or replace function encerrar_escrita(p_rodada uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_rodada rodadas;
  v_jogadores int;
  v_enviados int;
begin
  select * into v_rodada from rodadas r where r.id = p_rodada for update;
  if not found or v_rodada.fase <> 'escrita' then
    raise exception 'rodada não está na fase de escrita';
  end if;
  if meu_jogador(v_rodada.sala_id) is null then
    raise exception 'você não está nesta sala';
  end if;

  select count(*) into v_jogadores from jogadores j where j.sala_id = v_rodada.sala_id;
  select count(*) into v_enviados from definicoes d
    where d.rodada_id = p_rodada and d.tipo = 'jogador';

  if now() < v_rodada.prazo_escrita and v_enviados < v_jogadores then
    raise exception 'ainda há jogadores escrevendo e o prazo não acabou';
  end if;

  update rodadas set fase = 'votacao' where rodadas.id = p_rodada;
end;
$$;

create or replace function votar(p_definicao uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_definicao definicoes;
  v_rodada rodadas;
  v_jogador uuid;
begin
  select * into v_definicao from definicoes d where d.id = p_definicao;
  if not found then
    raise exception 'definição não encontrada';
  end if;

  select * into v_rodada from rodadas r where r.id = v_definicao.rodada_id;
  v_jogador := meu_jogador(v_rodada.sala_id);
  if v_jogador is null then
    raise exception 'você não está nesta sala';
  end if;
  if v_rodada.fase <> 'votacao' then
    raise exception 'fora da fase de votação';
  end if;
  if v_definicao.acerto_direto then
    raise exception 'esta definição não está na votação';
  end if;
  if v_definicao.autor_id = v_jogador then
    raise exception 'não é possível votar na própria definição';
  end if;
  if exists (select 1 from votos v where v.rodada_id = v_rodada.id and v.votante_id = v_jogador) then
    raise exception 'você já votou nesta rodada';
  end if;

  insert into votos (rodada_id, votante_id, definicao_id)
    values (v_rodada.id, v_jogador, v_definicao.id);
end;
$$;

-- Encerra a votação e apura os pontos. Pode ser chamada quando todos votaram,
-- ou pelo anfitrião para destravar uma rodada.
create or replace function encerrar_votacao(p_rodada uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_rodada rodadas;
  v_sala salas;
  v_jogadores int;
  v_votos int;
begin
  select * into v_rodada from rodadas r where r.id = p_rodada for update;
  if not found or v_rodada.fase <> 'votacao' then
    raise exception 'rodada não está na fase de votação';
  end if;
  if meu_jogador(v_rodada.sala_id) is null then
    raise exception 'você não está nesta sala';
  end if;

  select * into v_sala from salas s where s.id = v_rodada.sala_id;
  select count(*) into v_jogadores from jogadores j where j.sala_id = v_rodada.sala_id;
  select count(*) into v_votos from votos v where v.rodada_id = p_rodada;

  if v_votos < v_jogadores and v_sala.host_uid <> auth.uid() then
    raise exception 'nem todos votaram; o anfitrião pode encerrar mesmo assim';
  end if;

  -- +2 para quem votou na definição real.
  insert into pontos (sala_id, rodada_id, jogador_id, valor, motivo)
    select v_rodada.sala_id, p_rodada, v.votante_id, 2, 'voto_real'
    from votos v join definicoes d on d.id = v.definicao_id
    where v.rodada_id = p_rodada and d.tipo = 'real';

  -- +1 para o autor de cada definição inventada que recebeu voto.
  insert into pontos (sala_id, rodada_id, jogador_id, valor, motivo)
    select v_rodada.sala_id, p_rodada, d.autor_id, 1, 'voto_recebido'
    from votos v join definicoes d on d.id = v.definicao_id
    where v.rodada_id = p_rodada and d.tipo = 'jogador';

  update rodadas set fase = 'placar' where rodadas.id = p_rodada;
end;
$$;

-- Avança para a próxima rodada, ou encerra a partida na última. Só o anfitrião.
create or replace function avancar_rodada(p_sala uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_sala salas;
  v_proxima int;
begin
  select * into v_sala from salas s where s.id = p_sala for update;
  if not found or v_sala.host_uid <> auth.uid() then
    raise exception 'apenas o anfitrião pode avançar';
  end if;
  if v_sala.status <> 'jogando' then
    raise exception 'a partida não está em andamento';
  end if;
  if exists (
    select 1 from rodadas r
    where r.sala_id = p_sala and r.numero = v_sala.rodada_atual and r.fase <> 'placar'
  ) then
    raise exception 'a rodada atual ainda não terminou';
  end if;

  if v_sala.rodada_atual >= v_sala.total_rodadas then
    update salas set status = 'fim' where salas.id = p_sala;
    return;
  end if;

  v_proxima := v_sala.rodada_atual + 1;
  update rodadas
    set fase = 'escrita', prazo_escrita = now() + interval '90 seconds'
    where sala_id = p_sala and numero = v_proxima;
  update salas set rodada_atual = v_proxima where salas.id = p_sala;
end;
$$;

-- Só funções podem ser chamadas pelo cliente autenticado.
revoke execute on all functions in schema public from public, anon;
grant execute on function criar_sala(text) to authenticated;
grant execute on function entrar_sala(text, text) to authenticated;
grant execute on function iniciar_partida(uuid) to authenticated;
grant execute on function enviar_definicao(uuid, text) to authenticated;
grant execute on function encerrar_escrita(uuid) to authenticated;
grant execute on function votar(uuid) to authenticated;
grant execute on function encerrar_votacao(uuid) to authenticated;
grant execute on function avancar_rodada(uuid) to authenticated;

-- Palavra e classe da rodada, para exibir na tela. Não revela as definições nem as palavras-chave.
create or replace function palavra_da_rodada(p_rodada uuid)
returns table (palavra_rodada text, classe_rodada text)
language plpgsql security definer set search_path = public as $$
begin
  if meu_jogador(sala_da_rodada(p_rodada)) is null then
    raise exception 'você não está nesta sala';
  end if;
  return query
    select v.palavra, v.classe
    from rodada_segredo s join verbetes v on v.id = s.verbete_id
    where s.rodada_id = p_rodada;
end;
$$;

grant execute on function palavra_da_rodada(uuid) to authenticated;
