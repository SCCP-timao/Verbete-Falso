# Verbete Falso

Jogo de blefe com verbetes raros, online, por salas com código. Android (.apk), gerado pelo GitHub Actions.

Detalhes de stack, banco de dados e decisões estão em `docs/decisoes.md`.

## Estrutura

- `src/motor/`: regras puras (rodada, normalização, pontuação). Sem dependência de UI.
- `src/sala/`: criação e entrada em salas, sincronização com o Supabase.
- `src/telas/`: entrar, lobby, escrita, votação, placar.
- `src/testes/`: testes das regras.
- `data/verbetes.json`: base de verbetes (embutida no app).
- `data/scripts/`: pipeline de geração da base (Wikcionário, filtro NILC, LLM).
