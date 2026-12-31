import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizarResposta, chaveDeComparacao } from "../motor/normalizacao";
import { acertoDireto, minimoPalavrasChave } from "../motor/acerto";
import { Verbete } from "../motor/tipos";

test("capitaliza e adiciona ponto final", () => {
  assert.equal(normalizarResposta("  vasilha de óleo  "), "Vasilha de óleo.");
});

test("não duplica ponto existente", () => {
  assert.equal(normalizarResposta("Vasilha de óleo!"), "Vasilha de óleo!");
});

test("colapsa espaços internos", () => {
  assert.equal(normalizarResposta("vasilha    de   óleo"), "Vasilha de óleo.");
});

test("resposta vazia continua vazia", () => {
  assert.equal(normalizarResposta("   "), "");
});

test("chave de comparação ignora acento e caixa", () => {
  assert.equal(chaveDeComparacao("Óleo"), chaveDeComparacao("oleo"));
});

const almotolia: Verbete = {
  id: 1,
  palavra: "Almotolia",
  classe: "substantivo feminino",
  definicao_real: "Vasilha de bico comprido usada para pôr óleo em peças e mecanismos.",
  definicao_falsa_sistema: "Instrumento de sopro antigo feito de madeira.",
  palavras_chave: ["vasilha", "recipiente", "óleo", "azeite", "bico"],
};

test("mínimo é metade das palavras-chave, arredondada para cima, com piso de 2", () => {
  assert.equal(minimoPalavrasChave(2), 2);
  assert.equal(minimoPalavrasChave(4), 2);
  assert.equal(minimoPalavrasChave(5), 3);
  assert.equal(minimoPalavrasChave(6), 3);
});

test("acerto direto com palavras-chave suficientes (3 de 5)", () => {
  assert.equal(acertoDireto("Uma vasilha com bico para óleo.", almotolia), true);
});

test("duas de cinco não bastam", () => {
  assert.equal(acertoDireto("Uma vasilha com bico.", almotolia), false);
});

test("uma única palavra-chave não basta", () => {
  assert.equal(acertoDireto("Uma vasilha qualquer.", almotolia), false);
});

test("acerto direto ignora acento e caixa", () => {
  assert.equal(acertoDireto("VASILHA com BICO e OLEO", almotolia), true);
});
