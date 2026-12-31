# Base inicial — Verbete Falso

- Registros: 211
- Palavras distintas após normalização de acentos: 211
- Campos: palavra, classe, definição real, definição falsa de sistema e palavras-chave.
- Formato JSON: compatível com `data/verbetes.json`.
- SQL: compatível com a tabela `public.verbetes` do schema atual.
- Importação SQL: idempotente por palavra normalizada.

## Observação editorial
As definições reais são descrições lexicográficas concisas preparadas para o jogo e precisam de revisão editorial antes de uma publicação definitiva. As definições falsas são reaproveitamentos cruzados de definições reais de outros verbetes, para funcionarem como alternativas plausíveis; não são definições corretas da palavra associada.

## Uso
1. Substitua `data/verbetes.json` pelo JSON fornecido.
2. Execute `importar_verbetes.sql` no SQL Editor do Supabase.
3. Confira a contagem com:
   `select count(*) from public.verbetes;`
4. Para 10 rodadas, o banco precisa ter pelo menos 10 palavras distintas ainda não utilizadas na mesma partida.
