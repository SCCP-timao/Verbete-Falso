import { useEffect, useState } from "react";
import { useSala } from "../sala/estado";
import { enviarDefinicao, encerrarEscrita } from "../sala/api";

export function Escrita() {
  const { estado } = useSala();
  const [definicao, setDefinicao] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const meuJogador = estado.jogadores.find(
    (jogador) => jogador.id === estado.meuJogadorId
  );

  const minhaDefinicao = estado.definicoes.find(
    (item) => item.jogador_id === estado.meuJogadorId
  );

  const jaEnviei = Boolean(minhaDefinicao);
  const prazoEncerrado =
    estado.rodada?.prazo &&
    new Date(estado.rodada.prazo).getTime() <= Date.now();

  useEffect(() => {
    if (prazoEncerrado && estado.rodada?.fase === "escrita") {
      encerrarEscrita().catch(console.error);
    }
  }, [prazoEncerrado, estado.rodada?.fase]);

  async function enviar() {
    if (!definicao.trim() || enviando) return;

    setEnviando(true);
    setErro("");

    try {
      await enviarDefinicao(definicao.trim());
      setDefinicao("");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar a definição."
      );
    } finally {
      setEnviando(false);
    }
  }

  if (!estado.rodada) return null;

  return (
    <main className="tela">
      <h1>Escreva uma definição</h1>

      <p>
        Escreva uma definição para a palavra secreta. Os outros jogadores
        tentarão descobrir qual é a verdadeira.
      </p>

      {jaEnviei ? (
        <section>
          <h2>Definição enviada</h2>
          <p>Aguarde os outros jogadores terminarem.</p>
        </section>
      ) : (
        <section>
          <textarea
            value={definicao}
            onChange={(event) => setDefinicao(event.target.value)}
            placeholder="Digite sua definição..."
            disabled={enviando || prazoEncerrado}
          />

          <button
            onClick={enviar}
            disabled={!definicao.trim() || enviando || Boolean(prazoEncerrado)}
          >
            {enviando ? "Enviando..." : "Enviar definição"}
          </button>

          {erro && <p role="alert">{erro}</p>}
        </section>
      )}
    </main>
  );
}
