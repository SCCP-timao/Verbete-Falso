import { Verbete } from "./tipos";
import { chaveDeComparacao } from "./normalizacao";

// Acerto direto exige metade das palavras-chave do verbete (arredondada para cima),
// com um mínimo de 2. Espelha minimo_palavras_chave em supabase/migrations/0003_funcoes.sql.
export function minimoPalavrasChave(totalPalavrasChave: number): number {
  return Math.max(2, Math.ceil(totalPalavrasChave / 2));
}

export function acertoDireto(resposta: string, verbete: Verbete): boolean {
  const respostaChave = chaveDeComparacao(resposta);
  const encontradas = verbete.palavras_chave.filter((chave) =>
    respostaChave.includes(chaveDeComparacao(chave))
  );
  return encontradas.length >= minimoPalavrasChave(verbete.palavras_chave.length);
}
