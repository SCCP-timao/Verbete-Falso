import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { cores, fontes } from "../tema";

export function Tela({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.tela} edges={["top", "bottom"]}>
      {children}
    </SafeAreaView>
  );
}

export function Carta({ inclinacao = 0, children }: { inclinacao?: number; children: React.ReactNode }) {
  return (
    <View style={[styles.cartaWrap, { transform: [{ rotate: `${inclinacao}deg` }] }]}>
      <View style={styles.cartaSombra} />
      <View style={styles.carta}>{children}</View>
    </View>
  );
}

export function Botao({
  texto,
  onPress,
  desabilitado = false,
  variante = "vinho",
}: {
  texto: string;
  onPress: () => void;
  desabilitado?: boolean;
  variante?: "vinho" | "ouro" | "texto";
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.botao,
        variante === "vinho" && styles.botaoVinho,
        variante === "ouro" && styles.botaoOuro,
        variante === "texto" && styles.botaoTexto,
        pressed && styles.pressionado,
        desabilitado && styles.desabilitado,
      ]}
    >
      <Text
        style={[
          styles.botaoRotulo,
          variante === "ouro" && styles.botaoRotuloOuro,
          variante === "texto" && styles.botaoRotuloTexto,
        ]}
      >
        {texto}
      </Text>
    </Pressable>
  );
}

export function Mensagem({ texto, erro = false }: { texto: string; erro?: boolean }) {
  return (
    <Text style={[styles.mensagem, erro && styles.mensagemErro]} accessibilityLiveRegion="polite">
      {texto}
    </Text>
  );
}

// Controle de ação: evita toques repetidos e guarda o erro para mostrar na tela.
export function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function executar(acao: () => Promise<unknown>) {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Algo deu errado.");
    } finally {
      setOcupado(false);
    }
  }

  return { ocupado, erro, executar };
}

// Segundos restantes até um prazo, atualizados a cada meio segundo.
export function useSegundosRestantes(prazo: string | null): number | null {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  if (!prazo) return null;
  return Math.max(0, Math.ceil((new Date(prazo).getTime() - agora) / 1000));
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.feltro, paddingHorizontal: 22, paddingTop: 16, paddingBottom: 12 },
  cartaWrap: { position: "relative" },
  cartaSombra: {
    position: "absolute",
    top: 5,
    left: 0,
    right: 0,
    bottom: -5,
    borderRadius: 12,
    backgroundColor: cores.sombra,
  },
  carta: {
    backgroundColor: cores.papel,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: cores.papelBorda,
    padding: 18,
    gap: 10,
  },
  botao: {
    minHeight: 50,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  botaoVinho: { backgroundColor: cores.vinho, borderBottomWidth: 3, borderBottomColor: cores.vinhoSombra },
  botaoOuro: { backgroundColor: cores.ouro, borderBottomWidth: 3, borderBottomColor: cores.ouroSombra },
  botaoTexto: { minHeight: 48, backgroundColor: "transparent" },
  botaoRotulo: { fontFamily: fontes.destaque, fontSize: 16, color: cores.papel },
  botaoRotuloOuro: { color: cores.tinta },
  botaoRotuloTexto: { color: cores.textoApoio, textDecorationLine: "underline" },
  pressionado: { transform: [{ translateY: 2 }], opacity: 0.92 },
  desabilitado: { opacity: 0.5 },
  mensagem: { fontFamily: fontes.destaque, fontSize: 15, color: cores.textoClaro, textAlign: "center" },
  mensagemErro: { color: cores.erro },
});
