import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { criarSala, entrarSala } from "../sala/api";
import { cores, fontes } from "../tema";
import { Botao, Carta, Mensagem, Tela, useAcao } from "./componentes";

type Props = { onEntrou: (salaId: string, codigo: string) => void };

export default function Inicio({ onEntrou }: Props) {
  const [nome, setNome] = useState("");
  const [codigo, setCodigo] = useState("");
  const { ocupado, erro, executar } = useAcao();
  const [aviso, setAviso] = useState<string | null>(null);

  function nomeValido(): boolean {
    if (nome.trim().length === 0) {
      setAviso("Digite seu nome.");
      return false;
    }
    setAviso(null);
    return true;
  }

  const criar = () => {
    if (!nomeValido()) return;
    executar(async () => {
      const sala = await criarSala(nome.trim());
      onEntrou(sala.salaId, sala.codigo);
    });
  };

  const entrar = () => {
    if (!nomeValido()) return;
    const codigoLimpo = codigo.trim().toUpperCase();
    if (codigoLimpo.length !== 6) {
      setAviso("O código tem 6 letras.");
      return;
    }
    executar(async () => {
      const salaId = await entrarSala(codigoLimpo, nome.trim());
      onEntrou(salaId, codigoLimpo);
    });
  };

  return (
    <Tela>
      <KeyboardAvoidingView style={styles.conteudo} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.topo}>
          <Text style={styles.titulo}>Verbete Falso</Text>
          <Text style={styles.sub}>Espalhe suas definições na mesa e deixe os outros acreditarem.</Text>
        </View>

        <View style={styles.campoNome}>
          <Text style={styles.rotulo}>Seu nome</Text>
          <TextInput
            value={nome}
            onChangeText={setNome}
            maxLength={20}
            placeholder="Como os outros te veem"
            placeholderTextColor={cores.tintaSuave}
            style={styles.input}
          />
        </View>

        <Carta inclinacao={-1.2}>
          <Text style={styles.cartaTitulo}>Criar sala</Text>
          <Text style={styles.cartaTexto}>Você recebe um código para os amigos entrarem.</Text>
          <Botao texto="Criar sala" onPress={criar} desabilitado={ocupado} />
        </Carta>

        <Carta inclinacao={0.9}>
          <Text style={styles.cartaTitulo}>Entrar numa sala</Text>
          <Text style={styles.cartaTexto}>Digite o código que seu anfitrião passou.</Text>
          <TextInput
            value={codigo}
            onChangeText={(t) => setCodigo(t.toUpperCase())}
            maxLength={6}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder="······"
            placeholderTextColor={cores.tintaSuave}
            style={styles.codigo}
            accessibilityLabel="Código da sala"
          />
          <Botao texto="Entrar" onPress={entrar} desabilitado={ocupado} variante="ouro" />
        </Carta>

        {(aviso || erro) && <Mensagem texto={(aviso ?? erro) as string} erro />}
        <Text style={styles.rodape}>Verbetes reais, definições inventadas.</Text>
      </KeyboardAvoidingView>
    </Tela>
  );
}

const styles = StyleSheet.create({
  conteudo: { flex: 1, gap: 18 },
  topo: { paddingTop: 8 },
  titulo: { fontFamily: fontes.titulo, fontSize: 40, lineHeight: 44, color: cores.textoClaro },
  sub: { fontFamily: fontes.corpo, fontSize: 15, color: cores.textoApoio, marginTop: 8 },
  campoNome: { gap: 6 },
  rotulo: { fontFamily: fontes.destaque, fontSize: 13, color: cores.textoApoio },
  input: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: cores.papelBorda,
    backgroundColor: "#FFFBF0",
    color: cores.tinta,
    fontFamily: fontes.corpo,
    fontSize: 16,
    paddingHorizontal: 12,
  },
  cartaTitulo: { fontFamily: fontes.titulo, fontSize: 22, color: cores.tinta },
  cartaTexto: { fontFamily: fontes.corpo, fontSize: 14, color: cores.tintaSuave },
  codigo: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: cores.papelBorda,
    backgroundColor: "#FFFBF0",
    color: cores.tinta,
    fontFamily: fontes.destaque,
    fontSize: 22,
    letterSpacing: 6,
    textAlign: "center",
  },
  rodape: { fontFamily: fontes.corpo, fontSize: 13, color: cores.textoApoio, textAlign: "center", marginTop: "auto" },
});
