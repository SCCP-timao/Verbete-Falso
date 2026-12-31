// Chamadas às funções do banco. Os nomes e parâmetros batem com supabase/migrations/0003_funcoes.sql.
// Erros do banco chegam com a mensagem em português, então são repassados como estão.
import { garantirSessao, supabase } from "./cliente";

async function chamar<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  await garantirSessao();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export type SalaCriada = { salaId: string; codigo: string };

export async function criarSala(nome: string): Promise<SalaCriada> {
  const linhas = await chamar<{ id_sala: string; codigo_sala: string }[]>("criar_sala", {
    p_nome: nome,
  });
  return { salaId: linhas[0].id_sala, codigo: linhas[0].codigo_sala };
}

export function entrarSala(codigo: string, nome: string): Promise<string> {
  return chamar<string>("entrar_sala", { p_codigo: codigo, p_nome: nome });
}

export function iniciarPartida(salaId: string): Promise<void> {
  return chamar<void>("iniciar_partida", { p_sala: salaId });
}

export async function palavraDaRodada(rodadaId: string): Promise<{ palavra: string; classe: string }> {
  const linhas = await chamar<{ palavra_rodada: string; classe_rodada: string }[]>(
    "palavra_da_rodada",
    { p_rodada: rodadaId }
  );
  return { palavra: linhas[0].palavra_rodada, classe: linhas[0].classe_rodada };
}

export function enviarDefinicao(rodadaId: string, texto: string): Promise<boolean> {
  return chamar<boolean>("enviar_definicao", { p_rodada: rodadaId, p_texto: texto });
}

export function encerrarEscrita(rodadaId: string): Promise<void> {
  return chamar<void>("encerrar_escrita", { p_rodada: rodadaId });
}

export function votar(definicaoId: string): Promise<void> {
  return chamar<void>("votar", { p_definicao: definicaoId });
}

export function encerrarVotacao(rodadaId: string): Promise<void> {
  return chamar<void>("encerrar_votacao", { p_rodada: rodadaId });
}

export function avancarRodada(salaId: string): Promise<void> {
  return chamar<void>("avancar_rodada", { p_sala: salaId });
}
