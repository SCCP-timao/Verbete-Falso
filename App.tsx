import React, { useState } from "react";
import { StatusBar, StyleSheet, Text, View } from "react-native";
import { useFonts } from "expo-font";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Fraunces_800ExtraBold } from "@expo-google-fonts/fraunces";
import { Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { variaveisFaltando } from "./src/config";
import { cores } from "./src/tema";

type SalaAtual = { id: string; codigo: string } | null;

export default function App() {
  const [fontesCarregadas, erroFontes] = useFonts({
    Fraunces_800ExtraBold,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const [salaAtual, setSalaAtual] = useState<SalaAtual>(null);

  // Enquanto as fontes carregam, mostra só o feltro. Se falharem, segue com a fonte do sistema.
  if (!fontesCarregadas && !erroFontes) {
    return <View style={{ flex: 1, backgroundColor: cores.feltro }} />;
  }

  // Sem a configuração, as telas que falam com o Supabase não são carregadas.
  const faltando = variaveisFaltando();
  if (faltando.length > 0) {
    return <TelaConfiguracao faltando={faltando} />;
  }

  // Carregadas só aqui: as telas importam o cliente do Supabase, que exige a configuração.
  const Inicio = require("./src/telas/Inicio").default;
  const Sala = require("./src/telas/Sala").default;

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={cores.feltro} />
      {salaAtual ? (
        <Sala salaId={salaAtual.id} onSair={() => setSalaAtual(null)} />
      ) : (
        <Inicio onEntrou={(id: string, codigo: string) => setSalaAtual({ id, codigo })} />
      )}
    </SafeAreaProvider>
  );
}

function TelaConfiguracao({ faltando }: { faltando: string[] }) {
  return (
    <View style={styles.tela}>
      <StatusBar barStyle="light-content" backgroundColor={cores.feltro} />
      <Text style={styles.titulo}>Configuração incompleta</Text>
      <Text style={styles.texto}>Este APK foi gerado sem estes valores:</Text>
      {faltando.map((nome) => (
        <Text key={nome} style={styles.nome}>
          {nome}
        </Text>
      ))}
      <Text style={styles.texto}>Confira os secrets no GitHub com esses nomes exatos e gere o APK de novo.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.feltro, padding: 24, justifyContent: "center", gap: 14 },
  titulo: { fontSize: 24, fontWeight: "700", color: cores.textoClaro },
  texto: { fontSize: 16, color: cores.textoApoio },
  nome: { fontSize: 16, fontWeight: "700", color: cores.ouro },
});
