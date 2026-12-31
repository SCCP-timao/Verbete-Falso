import { PontosRodada } from "./tipos";

export const PONTOS_ACERTO_NA_ESCRITA = 5;
export const PONTOS_VOTO_NA_VERDADEIRA = 2;
export const PONTOS_POR_VOTO_RECEBIDO = 1;

export function pontosDaRodada(p: PontosRodada): number {
  if (p.votosRecebidos < 0) throw new Error("votosRecebidos não pode ser negativo");
  return (
    (p.acertouNaEscrita ? PONTOS_ACERTO_NA_ESCRITA : 0) +
    (p.votouNaVerdadeira ? PONTOS_VOTO_NA_VERDADEIRA : 0) +
    p.votosRecebidos * PONTOS_POR_VOTO_RECEBIDO
  );
}

// Um jogador não pode votar na própria definição.
export function podeVotar(votanteId: string, autorDaDefinicaoId: string): boolean {
  return votanteId !== autorDaDefinicaoId;
}
