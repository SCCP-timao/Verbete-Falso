export interface Verbete {
  id: number;
  palavra: string;
  classe: string;
  definicao_real: string;
  definicao_falsa_sistema: string;
  palavras_chave: string[];
}

export interface PontosRodada {
  acertouNaEscrita: boolean;
  votouNaVerdadeira: boolean;
  votosRecebidos: number;
}
