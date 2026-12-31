// Valores públicos do projeto Supabase, injetados no build pelo Expo (prefixo EXPO_PUBLIC_).
// A chave publishable é pública por design: quem protege os dados é o RLS, não a chave.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

// Lista os valores que o build não recebeu. Não lança erro, para o App mostrar a causa.
export function variaveisFaltando(): string[] {
  const faltando: string[] = [];
  if (!SUPABASE_URL) faltando.push("EXPO_PUBLIC_SUPABASE_URL");
  if (!SUPABASE_ANON_KEY) faltando.push("EXPO_PUBLIC_SUPABASE_ANON_KEY");
  return faltando;
}
