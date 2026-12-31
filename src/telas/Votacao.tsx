import React, { useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { encerrarVotacao, votar } from "../sala/api";
import { Definicao, Estado } from "../sala/estado";
import { cores, fontes } from "../tema";
import { Carta, Mensagem, Tela, useAcao } from "./componentes";

export default function Votacao({ estado }: { estado: Estado }) {
  const rodada = estado.rodada!;
  const { erro, executar } = useAcao();
  const meuVoto = estado.votos.find((v) => v.votante_id === estado.meuId) ?? null;
  const todosVotaram = estado.votos.length >= estado.jogadores.length;

  // Quando todos votaram, qualquer celular pede o encerramento. O servidor aceita uma vez.
  const pediu = useRef(false);
  useEffect(() => {
    if (!todosVotaram || pediu.current) return;
    pediu.current = true;
    encerrarVotacao(rodada.id).catch(() => {});
  }, [todosVotaram, rodada.id]);

  // Só entram na votação as definições que não são suas e não são acertos diretos.
  const opcoes = estado.definicoes
    .filter((d) => !d.acerto_direto)
    .sort((a, b) => a.id.localeCompare(b.id));

  const votarEm = (d: Definicao) => {
    if (meuVoto || d.autor_id === estado.meuId) return;
    executar(() => votar(d.id));
  };

  return (
    <Tela>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.rodada}>
          Rodada {rodada.numero} · {estado.palavra?.palavra}
        </Text>
        <Text style={styles.instrucao}>
          {meuVoto
            ? "Voto registrado. Aguardando os outros."
            : "Qual dessas definições é a verdadeira?"}
        </Text>

        {opcoes.map((d) => {
          const minha = d.autor_id === estado.meuId;
          const escolhida = meuVoto?.definicao_id === d.id;
          const desabilitada = !!meuVoto || minha;
          return (
            <Pressable
              key={d.id}
              onPress={() => votarEm(d)}
              disabled={desabilitada}
              accessibilityRole="button"
              style={[styles.opcao, escolhida && styles.opcaoEscolhida, desabilitada && !escolhida && styles.opcaoInativa]}
            >
              <Text style={styles.texto}>{d.texto}</Text>
              {minha && <Text style={styles.marca}>Sua definição</Text>}
              {escolhida && <Text style={styles.marca}>Seu voto</Text>}
            </Pressable>
          );
        })}

        {erro && <Mensagem texto={erro} erro />}
      </ScrollView>
    </Tela>
  );
}

const styles = StyleSheet.create({
  conteudo: { gap: 14, paddingBottom: 24 },
  rodada: { fontFamily: fontes.destaque, fontSize: 14, color: cores.textoApoio, paddingTop: 4 },
  instrucao: { fontFamily: fontes.titulo, fontSize: 24, color: cores.textoClaro },
  opcao: {
    backgroundColor: cores.papel,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: cores.papelBorda,
    padding: 16,
    minHeight: 56,
    gap: 6,
  },
  opcaoEscolhida: { borderColor: cores.ouro, borderWidth: 3 },
  opcaoInativa: { opacity: 0.55 },
  texto: { fontFamily: fontes.corpo, fontSize: 16, color: cores.tinta },
  marca: { fontFamily: fontes.destaque, fontSize: 13, color: cores.vinho },
});
