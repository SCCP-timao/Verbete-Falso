import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { encerrarEscrita, enviarDefinicao } from "../sala/api";
import { Estado } from "../sala/estado";
import { cores, fontes } from "../tema";
import {
  Botao,
  Carta,
  Mensagem,
  Tela,
  useAcao,
  useSegundosRestantes,
} from "./componentes";

export default function Escrita({ estado }: { estado: Estado }) {
  const rodada = estado.rodada;
  const [texto, setTexto] = useState("");
  const { ocupado, erro, executar } = useAcao();
  const encerramentoDisparado = useRef<string | null>(null);

  const segundos = useSegundosRestantes(rodada?.prazo_escrita ?? null);

  const jaEnviei = estado.definicoes.some(
    (d) => d.autor_id === estado.meuId
  );

  useEffect(() => {
    if (
      rodada &&
      rodada.fase === "escrita" &&
      segundos === 0 &&
      encerramentoDisparado.current !== rodada.id
    ) {
      encerramentoDisparado.current = rodada.id;
      void encerrarEscrita(rodada.id).catch(console.error);
    }
  }, [rodada, segundos]);

  if (!rodada) return null;

  async function enviar() {
    if (!texto.trim() || ocupado || jaEnviei) return;

    await executar(async () => {
      await enviarDefinicao(rodada.id, texto.trim());
      setTexto("");
    });
  }

  return (
    <Tela>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.conteudo}>
          <Text style={styles.rotulo}>RODADA {rodada.numero}</Text>

          <Text style={styles.titulo}>Qual é o significado?</Text>

          <Carta>
            <Text style={styles.palavra}>
              {estado.palavra?.palavra ?? "Carregando palavra..."}
            </Text>
            <Text style={styles.classe}>
              {estado.palavra?.classe ?? ""}
            </Text>
          </Carta>

          <Text style={styles.instrucao}>
            Escreva uma definição convincente. Os outros jogadores tentarão
            descobrir qual é a verdadeira.
          </Text>

          <Text style={styles.tempo}>
            {segundos === null
              ? " "
              : `Tempo restante: ${segundos}s`}
          </Text>

          {jaEnviei ? (
            <Carta>
              <Text style={styles.confirmacao}>Definição enviada.</Text>
              <Text style={styles.instrucao}>
                Aguarde os outros jogadores.
              </Text>
            </Carta>
          ) : (
            <View style={styles.formulario}>
              <TextInput
                value={texto}
                onChangeText={setTexto}
                placeholder="Escreva sua definição..."
                placeholderTextColor={cores.tintaSuave}
                multiline
                maxLength={200}
                editable={!ocupado && segundos !== 0}
                textAlignVertical="top"
                style={styles.input}
              />

              <Text style={styles.contador}>
                {texto.length}/200 caracteres
              </Text>

              <Botao
                texto={ocupado ? "Enviando..." : "Enviar definição"}
                onPress={enviar}
                desabilitado={
                  ocupado || !texto.trim() || segundos === 0
                }
                variante="ouro"
              />
            </View>
          )}

          {erro && <Mensagem texto={erro} erro />}
        </ScrollView>
      </KeyboardAvoidingView>
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  conteudo: { gap: 18, paddingBottom: 24 },
  rotulo: {
    fontFamily: fontes.destaque,
    fontSize: 13,
    color: cores.ouro,
  },
  titulo: {
    fontFamily: fontes.titulo,
    fontSize: 30,
    color: cores.textoClaro,
  },
  palavra: {
    fontFamily: fontes.titulo,
    fontSize: 32,
    color: cores.tinta,
    textAlign: "center",
  },
  classe: {
    fontFamily: fontes.corpo,
    fontSize: 14,
    color: cores.tintaSuave,
    textAlign: "center",
  },
  instrucao: {
    fontFamily: fontes.corpo,
    fontSize: 15,
    color: cores.textoApoio,
  },
  tempo: {
    fontFamily: fontes.destaque,
    fontSize: 16,
    color: cores.ouro,
    textAlign: "center",
  },
  formulario: { gap: 10 },
  input: {
    minHeight: 130,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: cores.papelBorda,
    backgroundColor: "#FFFBF0",
    color: cores.tinta,
    fontFamily: fontes.corpo,
    fontSize: 16,
    padding: 14,
  },
  contador: {
    fontFamily: fontes.corpo,
    fontSize: 12,
    color: cores.textoApoio,
    textAlign: "right",
  },
  confirmacao: {
    fontFamily: fontes.titulo,
    fontSize: 21,
    color: cores.tinta,
  },
});