-- Regras de acesso. Clientes só leem; todas as escritas passam pelas funções de 0003.

create or replace function sou_membro(p_sala uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from jogadores j where j.sala_id = p_sala and j.auth_uid = auth.uid()
  );
$$;

create or replace function meu_jogador(p_sala uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select j.id from jogadores j where j.sala_id = p_sala and j.auth_uid = auth.uid();
$$;

create or replace function sala_da_rodada(p_rodada uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select r.sala_id from rodadas r where r.id = p_rodada;
$$;

alter table verbetes enable row level security;
alter table rodada_segredo enable row level security;
alter table salas enable row level security;
alter table jogadores enable row level security;
alter table rodadas enable row level security;
alter table definicoes enable row level security;
alter table votos enable row level security;
alter table pontos enable row level security;

-- verbetes e rodada_segredo não têm política: nenhum cliente as lê.

create policy salas_select on salas for select to authenticated
  using (sou_membro(id));

create policy jogadores_select on jogadores for select to authenticated
  using (sou_membro(sala_id));

create policy rodadas_select on rodadas for select to authenticated
  using (sou_membro(sala_id));

-- Definições: o autor vê a sua sempre. Os outros só veem as da votação
-- (sem acertos diretos, que não entram na votação) e, depois, todas no placar.
create policy definicoes_select on definicoes for select to authenticated
  using (
    autor_id = meu_jogador(sala_da_rodada(rodada_id))
    or (
      sou_membro(sala_da_rodada(rodada_id))
      and (
        exists (select 1 from rodadas r where r.id = definicoes.rodada_id and r.fase = 'placar')
        or (
          not definicoes.acerto_direto
          and exists (select 1 from rodadas r where r.id = definicoes.rodada_id and r.fase = 'votacao')
        )
      )
    )
  );

-- Votos: o votante vê o próprio; todos veem no placar. Antes disso a votação é secreta.
create policy votos_select on votos for select to authenticated
  using (
    votante_id = meu_jogador(sala_da_rodada(rodada_id))
    or exists (select 1 from rodadas r where r.id = votos.rodada_id and r.fase = 'placar')
      and sou_membro(sala_da_rodada(rodada_id))
  );

create policy pontos_select on pontos for select to authenticated
  using (sou_membro(sala_id));

-- Permissões: clientes autenticados só têm SELECT nas tabelas acima.
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on salas, jogadores, rodadas, definicoes, votos, pontos to authenticated;

grant execute on function sou_membro(uuid) to authenticated;
grant execute on function meu_jogador(uuid) to authenticated;
grant execute on function sala_da_rodada(uuid) to authenticated;

-- Realtime respeita o RLS acima. Só roda no Supabase, onde a publicação existe.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table salas, jogadores, rodadas, definicoes, votos;
  end if;
end $$;
