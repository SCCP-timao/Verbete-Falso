import React from "react";
import { Text } from "react-native";
import { useEstado } from "../sala/estado";
import { Mensagem, Tela } from "./componentes";
import Escrita from "./Escrita";
import Fim from "./Fim";
import Lobby from "./Lobby";
import Placar from "./Placar";
import Votacao from "./Votacao";
import { cores, fontes } from "../tema";

// Escolhe a tela pelo status da sala e pela fase da rodada.
export default function Sala({ salaId, onSair }: { salaId: string; onSair: () => void }) {
  const { estado, erro } = useEstado(salaId);

  if (!estado) {
    return (
      <Tela>
        {erro ? <Mensagem texto={erro} erro /> : <Text style={{ fontFamily: fontes.corpo, color: cores.textoClaro }}>Carregando sala…</Text>}
      </Tela>
    );
  }

  if (estado.sala.status === "lobby") return <Lobby estado={estado} onSair={onSair} />;
  if (estado.sala.status === "fim") return <Fim estado={estado} onSair={onSair} />;
  if (estado.rodada?.fase === "escrita") return <Escrita estado={estado} />;
  if (estado.rodada?.fase === "votacao") return <Votacao estado={estado} />;
  return <Placar estado={estado} />;
}
