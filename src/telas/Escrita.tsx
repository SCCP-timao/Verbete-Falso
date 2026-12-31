import React, { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { encerrarEscrita, enviarDefinicao } from "../sala/api";
import { Estado } from "../sala/estado";
import { cores, fontes } from "../tema";
import { Botao, Carta, Mensagem, Tela, useAcao, useSegundosRestantes } from "./componentes";

const LIMITE_CARACTERES = 200;

export default function Escrita({ estado }: { estado: Estado }) {
  const rodada = estado.rodada!;
  const [texto, setTexto] = useState("");
  const [acerto, setAcerto] = useState<boolean | null>(null);
  const { ocupado, erro, executar } = useAcao();
  const restantes = useSegundosRestantes(rodada.prazo_escrita);

  const jaEnviei = estado.definicoes.some((d) => d.tipo === "jogador" && d.autor_id === estado.meuId);
  const enviaram = estado.definicoes.filter((d) => d.tipo === "jogador").length;
  const todosEnviaram = enviaram >= estado.jogadores.length;

  // Quando o tempo acaba ou todos respondem, qualquer celular pede o encerramento.
  // O servidor aceita uma vez e ignora os outros, então não precisa de um dono da rodada.
  const ultimaTentativa = useRef(0);
  useEffect(() => {
    const expirou = restantes !== null && restantes <= 0;
    if (!expirou && !todosEnviaram) return;
    const agora = Date.now();
    if (agora - ultimaTentativa.current < 3000) return;
    ultimaTentativa.current = agora;
    encerrarEscrita(rodada.id).catch(() => {});
  }, [restantes, todosEnviaram, rodada.id]);

  const enviar = () => {
    const limpo = texto.trim();
    if (limpo.length === 0) return;
    executar(async () => {
      const acertou = await enviarDefinicao(rodada.id, limpo);
      setAcerto(acertou);
    });
  };

  const prazoEsgotado = restantes !== null && restantes <= 0;

  return (
    <Tela>
      <KeyboardAvoidingView style={styles.conteudo} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.cabecalho}>
          <Text style={styles.rodada}>
            Rodada {rodada.numero} de {estado.sala.total_rodadas}
          </Text>
          <Text style={[styles.tempo, (restantes ?? 0) <= 10 && styles.tempoUrgente]}>
            {prazoEsgotado ? "Tempo esgotado" : `${restantes ?? 0}s`}
          </Text>
        </View>

        <Carta>
          <Text style={styles.rotulo}>Escreva uma definição para</Text>
          <Text style={styles.palavra}>{estado.palavra?.palavra ?? "..."}</Text>
          <Text style={styles.classe}>{estado.palavra?.classe}</Text>
        </Carta>

        {jaEnviei || prazoEsgotado ? (
          <View style={styles.espera}>
            <Text style={styles.esperaTexto}>
              {jaEnviei ? "Sua definição está na mesa." : "Aguardando o fim da escrita."}
            </Text>
            <Text style={styles.esperaSub}>
              {enviaram} de {estado.jogadores.length} já escreveram.
            </Text>
            {acerto === true && (
              <Text style={styles.acerto}>Sua resposta bate com a definição real. Você ganha 5 pontos.</Text>
            )}
          </View>
        ) : (
          <View style={styles.form}>
            <TextInput
              value={texto}
              onChangeText={setTexto}
              multiline
              maxLength={LIMITE_CARACTERES}
              placeholder="Escreva a definição que parece verdadeira"
              placeholderTextColor={cores.tintaSuave}
              style={styles.campo}
              textAlignVertical="top"
            />
            <Text style={styles.contador}>
              {texto.length}/{LIMITE_CARACTERES}
            </Text>
            <Botao texto="Enviar definição" onPress={enviar} desabilitado={ocupado || texto.trim().length === 0} />
          </View>
        )}

        {erro && <Mensagem texto={erro} erro />}
      </KeyboardAvoidingView>
    </Tela>
  );
}

const styles = StyleSheet.create({
  conteudo: { flex: 1, gap: 18 },
  cabecalho: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rodada: { fontFamily: fontes.destaque, fontSize: 14, color: cores.textoApoio },
  tempo: { fontFamily: fontes.titulo, fontSize: 24, color: cores.textoClaro },
  tempoUrgente: { color: cores.erro },
  rotulo: { fontFamily: fontes.corpo, fontSize: 14, color: cores.tintaSuave },
  palavra: { fontFamily: fontes.titulo, fontSize: 34, color: cores.tinta },
  classe: { fontFamily: fontes.corpo, fontSize: 14, fontStyle: "italic", color: cores.tintaSuave },
  form: { gap: 10 },
  campo: {
    minHeight: 140,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: cores.papelBorda,
    backgroundColor: "#FFFBF0",
    color: cores.tinta,
    fontFamily: fontes.corpo,
    fontSize: 16,
    padding: 12,
  },
  contador: { fontFamily: fontes.corpo, fontSize: 13, color: cores.textoApoio, textAlign: "right" },
  espera: { gap: 8, alignItems: "center", paddingTop: 12 },
  esperaTexto: { fontFamily: fontes.titulo, fontSize: 22, color: cores.textoClaro, textAlign: "center" },
  esperaSub: { fontFamily: fontes.corpo, fontSize: 15, color: cores.textoApoio },
  acerto: { fontFamily: fontes.destaque, fontSize: 15, color: cores.ouro, textAlign: "center", marginTop: 8 },
});
