import { describe, expect, it } from "vitest";
import { validarSubmissao } from "./call4papers/validacao";
import { validarPedido } from "./parceria/validacao";
import { validarProposta } from "./spotlight/validacao";

// Cada formulário com todos os outros campos válidos, para só o e-mail decidir o resultado
const formularios = {
  "Call4Papers": (email: string) =>
    validarSubmissao(
      dados({
        nome: "Pessoa de Teste",
        email,
        titulo: "Um título",
        forma: "resumo",
        resumo: "Um resumo",
        maiorDeIdade: "on",
        autorizaDados: "on",
        autorizaTexto: "on",
      }),
    ),
  "Parcerias": (email: string) =>
    validarPedido(
      dados({
        organizacao: "Empresa Exemplo",
        tipo: "empresa",
        contato: "Pessoa de Teste",
        email,
        mensagem: "Queremos apoiar.",
        autoriza: "on",
      }),
    ),
  "Spotlight": (email: string) =>
    validarProposta(
      dados({
        tipo: "palestrar",
        nome: "Pessoa de Teste",
        email,
        nivel: "pleno",
        area: "ia",
        formato: "palestra",
        titulo: "Um título",
        resumo: "Um resumo",
        maiorDeIdade: "on",
        consentimento: "on",
      }),
    ),
};

function dados(campos: Record<string, string>) {
  const formulario = new FormData();
  for (const [campo, valor] of Object.entries(campos)) formulario.set(campo, valor);
  return formulario;
}

const invalidos = [
  "",
  "   ",
  "semarroba",
  "@exemplo.com",
  "pessoa@",
  "pessoa@exemplo",
  "pessoa@@exemplo.com",
  "pessoa @exemplo.com",
  "pessoa@exemplo .com",
  "pessoa@exemplo..com",
  "pessoa@.exemplo.com",
  "pessoa@exemplo.c",
  "pessoa@exemplo.com.",
  "pessoa..teste@exemplo.com",
  "pessoa,teste@exemplo.com",
  "pessoa@exemplo.com;outra@exemplo.com",
  "pessoa@exemplo.com outra@exemplo.com",
  "<pessoa@exemplo.com>",
  "javascript:alert(1)",
  "pessoa@exemplo.com\nBcc: outra@exemplo.com", // tentativa de forjar cabeçalho de e-mail
  `${"a".repeat(250)}@exemplo.com`, // acima do limite de 254 caracteres
];

const validos = [
  "pessoa@exemplo.com",
  "pessoa+teste@sub.exemplo.com.br",
  "nome.sobrenome@exemplo.org",
  "  Pessoa@Exemplo.COM  ", // espaços e maiúsculas são normalizados
];

describe.each(Object.entries(formularios))("e-mail no formulário %s", (_nome, validar) => {
  it.each(invalidos)("recusa %j", (email) => {
    const resultado = validar(email);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(Object.keys(resultado.erros)).toEqual(["email"]);
  });

  it.each(validos)("aceita %j", (email) => {
    expect(validar(email).ok).toBe(true);
  });
});
