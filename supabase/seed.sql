-- Verbetes de exemplo (da especificação). A base completa vem do pipeline em data/scripts/.
insert into verbetes (palavra, classe, definicao_real, definicao_falsa_sistema, palavras_chave) values
  ('Almotolia', 'substantivo feminino',
   'Vasilha de bico comprido usada para pôr óleo em peças e mecanismos.',
   'Instrumento de sopro antigo feito de madeira usado em festas rurais.',
   array['vasilha', 'recipiente', 'óleo', 'azeite', 'bico']),
  ('Barafustar', 'verbo intransitivo',
   'Entrar de repente e com ímpeto em algum lugar; agitar-se ou debater-se.',
   'Ato de amarrar fardos de feno com cordas trançadas.',
   array['entrar', 'ímpeto', 'agitar', 'debater', 'invadir']);
