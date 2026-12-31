import { useState } from "react";
import { votar } from "../sala/api";
import { useSala } from "../sala/estado";

export function Votacao() {
  const { estado } = useSala();
  const [votoSelecionado, setVotoSelecionado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const meuVoto = estado.votos.find(
    (item) => item.jogador_id === estado.meuJogadorId
  );

  const opcoes = estado.definicoes.filter(
    (item) => !item.acerto_direto
  );

  async function confirmarVoto() {
    if (!votoSelecionado || enviando || meuVoto) return;

    setEnviando(true);
    setErro("");

    try {
      await votar(votoSelecionado);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível registrar seu voto."
      );
    } finally {
      setEnviando(false);
    }
  }

  if (!estado.rodada) return null;

  return (
    <main className="tela">
      <h1>Hora de votar</h1>

      <p>Escolha a definição que acredita ser a verdadeira.</p>

      {meuVoto ? (
        <section>
          <h2>Voto registrado</h2>
          <p>Aguarde os outros jogadores.</p>
        </section>
      ) : (
        <section>
          {opcoes.map((opcao) => {
            const autor = estado.jogadores.find(
              (jogador) => jogador.id === opcao.jogador_id
            );

            return (
              <label
                key={opcao.id}
                className="opcao-voto"
              >
                <input
                  type="radio"
                  name="voto"
                  value={opcao.id}
                  checked={votoSelecionado === opcao.id}
                  onChange={() => setVotoSelecionado(opcao.id)}
                  disabled={enviando}
                />

                <span>{opcao.texto}</span>

                {autor && <small> — {autor.nome}</small>}
              </label>
            );
          })}

          <button
            onClick={confirmarVoto}
            disabled={!votoSelecionado || enviando}
          >
            {enviando ? "Registrando..." : "Confirmar voto"}
          </button>

          {erro && <p role="alert">{erro}</p>}
        </section>
      )}
    </main>
  );
}
