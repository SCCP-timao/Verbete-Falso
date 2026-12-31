import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../config";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Cada celular tem uma sessão anônima persistida. O jogador não precisa de cadastro.
let sessao: Promise<void> | null = null;

export function garantirSessao(): Promise<void> {
  sessao ??= (async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) return;
    const { error } = await supabase.auth.signInAnonymously();
    if (error) throw new Error(error.message);
  })().catch((erro) => {
    sessao = null; // permite tentar de novo depois de uma falha
    throw erro;
  });
  return sessao;
}
