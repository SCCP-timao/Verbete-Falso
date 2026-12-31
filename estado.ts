import { useEffect, useState } from "react";
import { garantirSessao, supabase } from "./cliente";
import { palavraDaRodada } from "./api";

export type Sala = {
  id: string;
  codigo: string;
  host_uid: string;
  status: "lobby" | "jogando" | "fim";
  total_rodadas: number;
  rodada_atual: number;
};
export type Jogador = { id: string; nome: string; auth_uid: string };
export type Rodada = {
  id: string;
  numero: number;
  fase: "pendente" | "escrita" | "votacao" | "placar";
  prazo_escrita: string | null;
};
export type Definicao = {
  id: string;
  rodada_id: string;
  tipo: "real" | "jogador" | "sistema";
  autor_id: string | null;
  texto: string;
  acerto_direto: boolean;
};
export type Voto = { rodada_id: string; votante_id: string; definicao_id: string };
export type Ponto = { jogador_id: string; rodada_id: string; valor: number };

export type Estado = {
  sala: Sala;
  jogadores: Jogador[];
  rodadas: Rodada[];
  rodada: Rodada | null;
  definicoes: Definicao[];
  votos: Voto[];
  pontos: Ponto[];
  palavra: { palavra: string; classe: string } | null;
  meuId: string | null;
  souHost: boolean;
};

type Resultado<T> = { data: T | null; error: { message: string } | null };

function checar<T>(resultado: Resultado<T>): T {
  if (resultado.error) throw new Error(resultado.error.message);
  return resultado.data as T;
}

export async function carregarEstado(salaId: string): Promise<Estado> {
  await garantirSessao();
  const { data: sessao } = await supabase.auth.getSession();
  const meuUid = sessao.session?.user.id ?? null;

  const sala = checar<Sala>(await supabase.from("salas").select("*").eq("id", salaId).single());
  const jogadores = checar<Jogador[]>(
    await supabase.from("jogadores").select("id,nome,auth_uid").eq("sala_id", salaId).order("entrou_em")
  );
  const rodadas = checar<Rodada[]>(
    await supabase.from("rodadas").select("id,numero,fase,prazo_escrita").eq("sala_id", salaId).order("numero")
  );
  const pontos = checar<Ponto[]>(
    await supabase.from("pontos").select("jogador_id,rodada_id,valor").eq("sala_id", salaId)
  );

  const rodada = rodadas.find((r) => r.numero === sala.rodada_atual) ?? null;
  let definicoes: Definicao[] = [];
  let votos: Voto[] = [];
  let palavra: Estado["palavra"] = null;
  if (rodada) {
    definicoes = checar<Definicao[]>(
      await supabase.from("definicoes").select("id,rodada_id,tipo,autor_id,texto,acerto_direto").eq("rodada_id", rodada.id)
    );
    votos = checar<Voto[]>(
      await supabase.from("votos").select("rodada_id,votante_id,definicao_id").eq("rodada_id", rodada.id)
    );
    if (sala.status === "jogando") palavra = await palavraDaRodada(rodada.id);
  }

  const meuId = jogadores.find((j) => j.auth_uid === meuUid)?.id ?? null;
  return {
    sala, jogadores, rodadas, rodada, definicoes, votos, pontos, palavra, meuId,
    souHost: sala.host_uid === meuUid,
  };
}

// Realtime é complementado por polling: mudanças de fase e palavra chegam mesmo
// quando a publicação Realtime/RLS não entrega um evento ao cliente.
export function useEstado(salaId: string) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    let carregando = false;
    let atualizarNovamente = false;

    const atualizar = async () => {
      if (carregando) {
        atualizarNovamente = true;
        return;
      }
      carregando = true;
      try {
        const novoEstado = await carregarEstado(salaId);
        if (ativo) {
          setEstado(novoEstado);
          setErro(null);
        }
      } catch (e) {
        if (ativo) setErro(e instanceof Error ? e.message : "Falha ao atualizar a sala.");
      } finally {
        carregando = false;
        if (ativo && atualizarNovamente) {
          atualizarNovamente = false;
          void atualizar();
        }
      }
    };

    void atualizar();
    const intervalo = setInterval(() => void atualizar(), 2000);
    const canal = supabase
      .channel(`sala-${salaId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "salas", filter: `id=eq.${salaId}` }, () => void atualizar())
      .on("postgres_changes", { event: "*", schema: "public", table: "jogadores", filter: `sala_id=eq.${salaId}` }, () => void atualizar())
      .on("postgres_changes", { event: "*", schema: "public", table: "rodadas", filter: `sala_id=eq.${salaId}` }, () => void atualizar())
      .on("postgres_changes", { event: "*", schema: "public", table: "definicoes" }, () => void atualizar())
      .on("postgres_changes", { event: "*", schema: "public", table: "votos" }, () => void atualizar())
      .subscribe();

    return () => {
      ativo = false;
      clearInterval(intervalo);
      void supabase.removeChannel(canal);
    };
  }, [salaId]);

  return { estado, erro };
}
