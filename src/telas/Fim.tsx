import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Estado } from "../sala/estado";
import { cores, fontes } from "../tema";
import { Botao, Carta, Tela } from "./componentes";

export default function Fim({ estado, onSair }: { estado: Estado; onSair: () => void }) {
  const ranking = estado.jogadores
    .map((j) => ({
      id: j.id,
      nome: j.nome,
      total: estado.pontos.filter((p) => p.jogador_id === j.id).reduce((s, p) => s + p.valor, 0),
    }))
    .sort((a, b) => b.total - a.total);
  const campeao = ranking[0];

  return (
    <Tela>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.topo}>
          <Text style={styles.rotulo}>Fim de jogo</Text>
          <Text style={styles.campeao}>{campeao ? `${campeao.nome} venceu` : "Partida encerrada"}</Text>
        </View>

        <Carta>
          {ranking.map((r, i) => (
            <View key={r.id} style={styles.linha}>
              <Text style={styles.nome}>
                {i + 1}. {r.nome}
              </Text>
              <Text style={styles.total}>{r.total}</Text>
            </View>
          ))}
        </Carta>

        <Botao texto="Voltar ao início" onPress={onSair} variante="ouro" />
      </ScrollView>
    </Tela>
  );
}

const styles = StyleSheet.create({
  conteudo: { gap: 22, paddingBottom: 24 },
  topo: { alignItems: "center", gap: 6, paddingTop: 16 },
  rotulo: { fontFamily: fontes.destaque, fontSize: 14, color: cores.textoApoio },
  campeao: { fontFamily: fontes.titulo, fontSize: 30, color: cores.textoClaro, textAlign: "center" },
  linha: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  nome: { fontFamily: fontes.corpo, fontSize: 17, color: cores.tinta },
  total: { fontFamily: fontes.titulo, fontSize: 20, color: cores.tinta },
});
