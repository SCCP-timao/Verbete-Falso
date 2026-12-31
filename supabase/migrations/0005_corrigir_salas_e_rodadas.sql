-- Novas salas terão 10 rodadas.
alter table salas
  alter column total_rodadas set default 10;

-- Salas que ainda estão no lobby também passam a ter 10 rodadas.
update salas
set total_rodadas = 10
where status = 'lobby';


-- Corrige o retorno de entrar_sala:
-- o aplicativo precisa receber o ID da sala, não o ID do jogador.

create or replace function entrar_sala(p_codigo text, p_nome text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sala salas;
  v_jogador uuid;
begin
  if auth.uid() is null then
    raise exception 'não autenticado';
  end if;

  select *
  into v_sala
  from salas
  where codigo = upper(btrim(p_codigo));

  if not found then
    raise exception 'sala não encontrada';
  end if;

  select id
  into v_jogador
  from jogadores
  where sala_id = v_sala.id
    and auth_uid = auth.uid();

  if found then
    return v_sala.id;
  end if;

  if v_sala.status <> 'lobby' then
    raise exception 'a partida já começou';
  end if;

  insert into jogadores (sala_id, auth_uid, nome)
  values (v_sala.id, auth.uid(), p_nome);

  return v_sala.id;
end;
$$;


-- Inicia a partida com verbetes diferentes.
-- Também evita repetir a mesma palavra em duas rodadas da partida.

create or replace function iniciar_partida(p_sala uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sala salas;
  v_verbete verbetes;
  v_rodada uuid;
  v_numero int := 0;
  v_jogadores int;
  v_total_verbetes int;
begin
  select *
  into v_sala
  from salas
  where id = p_sala
  for update;

  if not found or v_sala.host_uid <> auth.uid() then
    raise exception 'apenas o anfitrião pode iniciar';
  end if;

  if v_sala.status <> 'lobby' then
    raise exception 'partida já iniciada';
  end if;

  select count(*)
  into v_jogadores
  from jogadores
  where sala_id = p_sala;

  if v_jogadores < 3 then
    raise exception 'são necessários pelo menos 3 jogadores';
  end if;

  select count(distinct lower(btrim(palavra)))
  into v_total_verbetes
  from verbetes;

  if v_total_verbetes < v_sala.total_rodadas then
    raise exception 'verbetes diferentes insuficientes para 10 rodadas';
  end if;

  for v_verbete in
    select escolhidos.*
    from (
      select distinct on (lower(btrim(v.palavra))) v.*
      from verbetes v
      order by lower(btrim(v.palavra)), random()
    ) escolhidos
    order by random()
    limit v_sala.total_rodadas
  loop
    v_numero := v_numero + 1;

    insert into rodadas (
      sala_id,
      numero,
      fase,
      prazo_escrita
    )
    values (
      p_sala,
      v_numero,
      case
        when v_numero = 1 then 'escrita'
        else 'pendente'
      end,
      case
        when v_numero = 1 then now() + interval '90 seconds'
        else null
      end
    )
    returning id into v_rodada;

    insert into rodada_segredo (rodada_id, verbete_id)
    values (v_rodada, v_verbete.id);

    insert into definicoes (rodada_id, tipo, texto)
    values
      (
        v_rodada,
        'real',
        normalizar_resposta(v_verbete.definicao_real)
      ),
      (
        v_rodada,
        'sistema',
        normalizar_resposta(v_verbete.definicao_falsa_sistema)
      );
  end loop;

  update salas
  set
    status = 'jogando',
    rodada_atual = 1,
    total_rodadas = v_numero
  where id = p_sala;
end;
$$;


grant execute on function entrar_sala(text, text) to authenticated;
grant execute on function iniciar_partida(uuid) to authenticated;