// Padroniza uma resposta antes da votação: espaços, primeira letra maiúscula e ponto final.
export function normalizarResposta(texto: string): string {
  const limpo = texto.trim().replace(/\s+/g, " ");
  if (limpo === "") return "";
  const comMaiuscula = limpo.charAt(0).toLocaleUpperCase("pt-BR") + limpo.slice(1);
  return /[.!?]$/.test(comMaiuscula) ? comMaiuscula : comMaiuscula + ".";
}

// Remove acentos e caixa para comparar palavras.
export function chaveDeComparacao(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}
