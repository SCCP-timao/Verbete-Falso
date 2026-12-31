
CREATE OR REPLACE FUNCTION entrar_sala(
  p_codigo text,
  p_nome text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sala salas;
  v_jogador uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'não autenticado';
  END IF;

  SELECT *
  INTO v_sala
  FROM salas
  WHERE codigo = upper(btrim(p_codigo));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'sala não encontrada';
  END IF;

  -- Reentrada de jogador já cadastrado.
  SELECT id
  INTO v_jogador
  FROM jogadores
  WHERE sala_id = v_sala.id
    AND auth_uid = auth.uid();

  IF FOUND THEN
    RETURN v_sala.id;
  END IF;

  IF v_sala.status <> 'lobby' THEN
    RAISE EXCEPTION 'a partida já começou';
  END IF;

  INSERT INTO jogadores (sala_id, auth_uid, nome)
  VALUES (v_sala.id, auth.uid(), p_nome)
  RETURNING id INTO v_jogador;

  -- Retorna o ID da sala, não o ID do jogador.
  RETURN v_sala.id;
END;
$$;
