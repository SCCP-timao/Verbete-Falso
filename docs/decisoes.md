# Decisões

## Escopo
- Somente modo online (salas por código). Sem modo "passa o celular".

## Stack
- Expo (React Native) + TypeScript.
- Supabase (Postgres + Realtime + RLS) para salas, jogadores e rodadas.
- Verbetes locais em `data/verbetes.json`, embutidos no app. O servidor sorteia só o `id` da rodada, para a definição real não vazar ao cliente.

## Regras de integridade
- Pontuação e votação são validadas no servidor (Supabase RPC/Edge Function). O cliente nunca define o placar.
- Chave de administração do Supabase nunca entra no `.apk`; só a chave anônima, com RLS.

## Build
- GitHub Actions: `expo prebuild` + `./gradlew assembleRelease`, sem EAS e sem Android Studio.
- APK ainda não assinado. Assinatura com keystore entra depois, via secrets.

## Pendente
- Direção de design (a definir).

## Banco de dados (Supabase)
Arquivos em `supabase/migrations/`, aplicados em ordem:
- `0001_schema.sql`: tabelas `verbetes`, `salas`, `jogadores`, `rodadas`, `rodada_segredo`, `definicoes`, `votos`, `pontos`, com constraints e índices.
- `0002_rls.sql`: regras de acesso. Clientes autenticados só leem. Verbetes e `rodada_segredo` não têm nenhuma permissão para clientes.
- `0003_funcoes.sql`: todas as escritas, como funções `security definer`: criar/entrar em sala, iniciar partida, enviar definição, encerrar escrita, votar, encerrar votação (apura pontos), avançar rodada, e `palavra_da_rodada` para exibir a palavra.
- `supabase/seed.sql`: os dois verbetes de exemplo.

### Regras de visibilidade
- Durante a escrita, cada jogador só vê a própria definição.
- Na votação, vê as definições de todos, exceto os acertos diretos (que não entram na votação). A votação é secreta: cada um só vê o próprio voto.
- No placar, tudo fica visível.

### Pontuação
Feita dentro do banco, em `encerrar_votacao`: +5 no acerto (na hora, em `enviar_definicao`), +2 por votar na real, +1 por voto recebido. Os valores espelham `src/motor/pontuacao.ts`.

### Premissas a validar
- Acerto direto exige metade das palavras-chave do verbete, arredondada para cima, com mínimo de 2 (5 palavras-chave exigem 3). Está em `minimoPalavrasChave` (TS) e `minimo_palavras_chave` (SQL). Mantenha os dois iguais.
- Mínimo de 3 jogadores para começar.
- Prazo de escrita de 90 segundos, validado no servidor. A votação não tem prazo; o anfitrião pode encerrá-la para destravar.
- Anonymous sign-in precisa estar ativado no painel do Supabase.

### Testes
`npm run test:db` aplica as migrações reais num PostgreSQL (PGlite) e roda o fluxo completo de duas rodadas, incluindo verificações de RLS e de permissões. Ele não substitui testar num projeto Supabase real.
