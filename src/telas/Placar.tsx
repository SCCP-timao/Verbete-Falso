import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { avancarRodada } from "../sala/api";
import { Estado } from "../sala/estado";
import { cores, fontes } from "../tema";
import { Botao, Carta, Mensagem, Tela, useAcao } from "./componentes";

export default function Placar({ estado }: { estado: Estado }) {
  const rodada = estado.rodada!;
  const { erro, ocupado, executar } = useAcao();
  const ultima = rodada.numero >= estado.sala.total_rodadas;
  const nomeDe = (id: string | null) => estado.jogadores.find((j) => j.id === id)?.nome ?? "";

  const rotuloDefinicao = (tipo: string, autorId: string | null, acerto: boolean) => {
    if (tipo === "real") return "Definição real";
    if (tipo === "sistema") return "Inventada pelo sistema";
    return `${nomeDe(autorId)}${acerto ? " · acertou direto" : ""}`;
  };

  const pontosDaRodada = estado.jogadores.map((j) => ({
    nome: j.nome,
    valor: estado.pontos
      .filter((p) => p.rodada_id === rodada.id && p.jogador_id === j.id)
      .reduce((soma, p) => soma + p.valor, 0),
  }));

  return (
    <Tela>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.rodada}>
          Rodada {rodada.numero} · {estado.palavra?.palavra}
        </Text>

        {estado.definicoes.map((d) => {
          const votos = estado.votos.filter((v) => v.definicao_id === d.id);
          const real = d.tipo === "real";
          return (
            <Carta key={d.id}>
              <Text style={[styles.origem, real && styles.origemReal]}>
                {rotuloDefinicao(d.tipo, d.autor_id, d.acerto_direto)}
              </Text>
              <Text style={styles.texto}>{d.texto}</Text>
              <Text style={styles.votos}>
                {votos.length === 0
                  ? "Ninguém votou"
                  : `Votos: ${votos.map((v) => nomeDe(v.votante_id)).join(", ")}`}
              </Text>
            </Carta>
          );
        })}

        <Carta>
          <Text style={styles.tituloPontos}>Pontos desta rodada</Text>
          {pontosDaRodada.map((p) => (
            <View key={p.nome} style={styles.linhaPonto}>
              <Text style={styles.nome}>{p.nome}</Text>
              <Text style={styles.valor}>+{p.valor}</Text>
            </View>
          ))}
        </Carta>

        {estado.souHost ? (
          <Botao
            texto={ultima ? "Ver resultado final" : "Próxima rodada"}
            onPress={() => executar(() => avancarRodada(estado.sala.id))}
            desabilitado={ocupado}
            variante="ouro"
          />
        ) : (
          <Text style={styles.espera}>Aguardando o anfitrião seguir.</Text>
        )}

        {erro && <Mensagem texto={erro} erro />}
      </ScrollView>
    </Tela>
  );
}

const styles = StyleSheet.create({
  conteudo: { gap: 16, paddingBottom: 24 },
  rodada: { fontFamily: fontes.titulo, fontSize: 26, color: cores.textoClaro, paddingTop: 4 },
  origem: { fontFamily: fontes.destaque, fontSize: 13, color: cores.vinho },
  origemReal: { color: cores.ouroSombra },
  texto: { fontFamily: fontes.corpo, fontSize: 16, color: cores.tinta },
  votos: { fontFamily: fontes.corpo, fontSize: 13, color: cores.tintaSuave },
  tituloPontos: { fontFamily: fontes.titulo, fontSize: 20, color: cores.tinta },
  linhaPonto: { flexDirection: "row", justifyContent: "space-between" },
  nome: { fontFamily: fontes.corpo, fontSize: 16, color: cores.tinta },
  valor: { fontFamily: fontes.destaque, fontSize: 16, color: cores.tinta },
  espera: { fontFamily: fontes.corpo, fontSize: 14, color: cores.textoApoio, textAlign: "center" },
});
