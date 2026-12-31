import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { votar } from "../sala/api";
import { Estado } from "../sala/estado";
import { cores, fontes } from "../tema";
import {
  Botao,
  Carta,
  Mensagem,
  Tela,
  useAcao,
} from "./componentes";

export default function Votacao({ estado }: { estado: Estado }) {
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const { ocupado, erro, executar } = useAcao();

  const rodada = estado.rodada;

  const jaVotei = estado.votos.some(
    (v) => v.votante_id === estado.meuId
  );

  const opcoes = estado.definicoes.filter(
    (d) =>
      !d.acerto_direto &&
      d.autor_id !== estado.meuId
  );

  if (!rodada) return null;

  async function confirmarVoto() {
    if (!selecionada || ocupado || jaVotei) return;

    await executar(() => votar(selecionada));
  }

  return (
    <Tela>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.rotulo}>RODADA {rodada.numero}</Text>

        <Text style={styles.titulo}>Qual definição é verdadeira?</Text>

        <Text style={styles.instrucao}>
          Escolha a definição que corresponde ao significado real da palavra.
        </Text>

        {jaVotei ? (
          <Carta>
            <Text style={styles.confirmacao}>Voto registrado.</Text>
            <Text style={styles.instrucao}>
              Aguarde os outros jogadores.
            </Text>
          </Carta>
        ) : (
          <>
            {opcoes.map((opcao, indice) => {
              const ativa = selecionada === opcao.id;

              return (
                <Pressable
                  key={opcao.id}
                  onPress={() => setSelecionada(opcao.id)}
                  disabled={ocupado}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: ativa }}
                >
                  <View
                    style={[
                      styles.opcao,
                      ativa && styles.opcaoSelecionada,
                    ]}
                  >
                    <View style={styles.cabecalhoOpcao}>
                      <View
                        style={[
                          styles.indicador,
                          ativa && styles.indicadorAtivo,
                        ]}
                      />
                      <Text style={styles.numero}>
                        DEFINIÇÃO {indice + 1}
                      </Text>
                    </View>

                    <Text style={styles.textoOpcao}>
                      {opcao.texto}
                    </Text>
                  </View>
                </Pressable>
              );
            })}

            {opcoes.length === 0 && (
              <Mensagem texto="Não há definições disponíveis para votação." erro />
            )}

            <Botao
              texto={ocupado ? "Registrando voto..." : "Confirmar voto"}
              onPress={confirmarVoto}
              desabilitado={!selecionada || ocupado || opcoes.length === 0}
              variante="ouro"
            />
          </>
        )}

        {erro && <Mensagem texto={erro} erro />}
      </ScrollView>
    </Tela>
  );
}

const styles = StyleSheet.create({
  conteudo: { gap: 16, paddingBottom: 24 },
  rotulo: {
    fontFamily: fontes.destaque,
    fontSize: 13,
    color: cores.ouro,
  },
  titulo: {
    fontFamily: fontes.titulo,
    fontSize: 29,
    color: cores.textoClaro,
  },
  instrucao: {
    fontFamily: fontes.corpo,
    fontSize: 15,
    color: cores.textoApoio,
  },
  opcao: {
    backgroundColor: cores.papel,
    borderWidth: 2,
    borderColor: cores.papelBorda,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  opcaoSelecionada: {
    borderColor: cores.ouro,
    backgroundColor: "#FFF5D9",
  },
  cabecalhoOpcao: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  indicador: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: cores.tintaSuave,
  },
  indicadorAtivo: {
    backgroundColor: cores.ouro,
    borderColor: cores.ouroSombra,
  },
  numero: {
    fontFamily: fontes.destaque,
    fontSize: 12,
    color: cores.tintaSuave,
  },
  textoOpcao: {
    fontFamily: fontes.corpo,
    fontSize: 16,
    color: cores.tinta,
  },
  confirmacao: {
    fontFamily: fontes.titulo,
    fontSize: 21,
    color: cores.tinta,
  },
});