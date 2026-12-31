import { test } from "node:test";
import assert from "node:assert/strict";
import { pontosDaRodada, podeVotar } from "../motor/pontuacao";

test("sem nenhuma ação, zero pontos", () => {
  assert.equal(
    pontosDaRodada({ acertouNaEscrita: false, votouNaVerdadeira: false, votosRecebidos: 0 }),
    0
  );
});

test("acerto na escrita vale 5", () => {
  assert.equal(
    pontosDaRodada({ acertouNaEscrita: true, votouNaVerdadeira: false, votosRecebidos: 0 }),
    5
  );
});

test("votar na verdadeira vale 2", () => {
  assert.equal(
    pontosDaRodada({ acertouNaEscrita: false, votouNaVerdadeira: true, votosRecebidos: 0 }),
    2
  );
});

test("cada voto recebido na definição inventada vale 1", () => {
  assert.equal(
    pontosDaRodada({ acertouNaEscrita: false, votouNaVerdadeira: false, votosRecebidos: 3 }),
    3
  );
});

test("pontos se somam", () => {
  assert.equal(
    pontosDaRodada({ acertouNaEscrita: true, votouNaVerdadeira: true, votosRecebidos: 2 }),
    9
  );
});

test("votos recebidos negativos são rejeitados", () => {
  assert.throws(() =>
    pontosDaRodada({ acertouNaEscrita: false, votouNaVerdadeira: false, votosRecebidos: -1 })
  );
});

test("não pode votar na própria definição", () => {
  assert.equal(podeVotar("ana", "ana"), false);
  assert.equal(podeVotar("ana", "bruno"), true);
});
