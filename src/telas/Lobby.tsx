import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { iniciarPartida } from "../sala/api";
import { Estado } from "../sala/estado";
import { cores, fontes } from "../tema";
import { Botao, Carta, Mensagem, Tela, useAcao } from "./componentes";

export const MINIMO_JOGADORES = 3;

export default function Lobby({ estado, onSair }: { estado: Estado; onSair: () => void }) {
  const { ocupado, erro, executar } = useAcao();
  const total = estado.jogadores.length;
  const podeIniciar = estado.souHost && total >= MINIMO_JOGADORES;

  return (
    <Tela>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.topo}>
          <Text style={styles.rotulo}>Código da sala</Text>
          <Text style={styles.codigo} selectable>
            {estado.sala.codigo}
          </Text>
          <Text style={styles.sub}>Passe esse código para os amigos entrarem.</Text>
        </View>

        <Carta>
          <Text style={styles.cartaTitulo}>Jogadores ({total})</Text>
          {estado.jogadores.map((j) => (
            <Text key={j.id} style={styles.jogador}>
              {j.nome}
              {j.id === estado.meuId ? " (você)" : ""}
              {j.auth_uid === estado.sala.host_uid ? " · anfitrião" : ""}
            </Text>
          ))}
        </Carta>

        {estado.souHost ? (
          <View style={styles.acoes}>
            <Botao
              texto="Iniciar partida"
              onPress={() => executar(() => iniciarPartida(estado.sala.id))}
              desabilitado={!podeIniciar || ocupado}
            />
            {total < MINIMO_JOGADORES && (
              <Text style={styles.dica}>Faltam {MINIMO_JOGADORES - total} jogador(es) para começar.</Text>
            )}
          </View>
        ) : (
          <Text style={styles.dica}>Aguardando o anfitrião iniciar a partida.</Text>
        )}

        {erro && <Mensagem texto={erro} erro />}
        <Botao texto="Sair da sala" onPress={onSair} variante="texto" />
      </ScrollView>
    </Tela>
  );
}

const styles = StyleSheet.create({
  conteudo: { gap: 22, paddingBottom: 24 },
  topo: { alignItems: "center", gap: 6, paddingTop: 8 },
  rotulo: { fontFamily: fontes.destaque, fontSize: 13, color: cores.textoApoio },
  codigo: { fontFamily: fontes.titulo, fontSize: 44, letterSpacing: 8, color: cores.textoClaro },
  sub: { fontFamily: fontes.corpo, fontSize: 14, color: cores.textoApoio, textAlign: "center" },
  cartaTitulo: { fontFamily: fontes.titulo, fontSize: 20, color: cores.tinta },
  jogador: { fontFamily: fontes.corpo, fontSize: 16, color: cores.tinta },
  acoes: { gap: 10 },
  dica: { fontFamily: fontes.corpo, fontSize: 14, color: cores.textoApoio, textAlign: "center" },
});
