import { describe, expect, it } from "vitest";
import { categorize, cleanName, DEFAULT_RULES, type Rule } from "../src/index.js";

describe("categorize", () => {
  it.each([
    ["PAG BOLETO CPFL ENERGIA", -389.9, "Energia e água"],
    ["PAG DAS SIMPLES NACIONAL", -612.37, "Impostos"],
    ["PAGTO FUNC FOLHA", -4200, "Folha"],
    ["Pró-labore sócios", -5000, "Folha"],
    ["SALÁRIO OUTUBRO", -2000, "Folha"],
    ["TARIFA PACOTE SERVICOS", -29.9, "Taxas bancárias"],
    ["CRED VENDAS STONE", 1250, "Vendas"],
    ["REPASSE IFOOD", 800, "Vendas"],
    ["POSTO IPIRANGA", -300, "Transporte"],
    ["DEB AUT VIVO", -149.9, "Sistemas e telefone"],
    ["ALUGUEL SALA", -3500, "Aluguel"],
    ["FACEBOOK ADS", -200, "Marketing"],
  ])("%s -> %s", (raw, value, category) => {
    expect(categorize(raw, value).category).toBe(category);
  });

  it("ignora acentos e caixa", () => {
    expect(categorize("Condomínio do prédio", -500).category).toBe("Aluguel");
  });

  it("não confunde palavras parecidas", () => {
    // "oi" (operadora) não pode casar dentro de outras palavras
    expect(categorize("PADARIA DOIS IRMAOS", -40).category).toBeNull();
    // "tim" (operadora) não pode casar com "estimativa"
    expect(categorize("ESTIMATIVA OBRA", -40).category).toBeNull();
  });

  it("entrada desconhecida vira venda, Pix com nome próprio", () => {
    expect(categorize("PIX RECEB FULANO", 480)).toEqual({ name: "Recebimento via Pix", category: "Vendas" });
    expect(categorize("TED RECEB EMPRESA X", 100).category).toBe("Vendas");
  });

  it("saída desconhecida fica sem categoria, para alguém conferir", () => {
    const r = categorize("COMPRA CARTAO PADARIA EXEMPLO", -150);
    expect(r.category).toBeNull();
    expect(r.name).toBe("Padaria Exemplo");
  });

  it("aceita regras próprias, que podem vir antes das padrão", () => {
    const mine: Rule[] = [{ pattern: /padaria/, name: "Café da equipe", category: "Alimentação" }, ...DEFAULT_RULES];
    expect(categorize("COMPRA PADARIA", -20, mine)).toEqual({ name: "Café da equipe", category: "Alimentação" });
  });

  it("respeita o lado da regra (entrada ou saída)", () => {
    // pagar a maquininha (saída) não é venda
    expect(categorize("MENSALIDADE STONE", -90).category).not.toBe("Vendas");
  });
});

describe("cleanName", () => {
  it("tira siglas de banco e datas", () => {
    expect(cleanName("PIX ENV 12/10 MERCADINHO DA ESQUINA")).toBe("Mercadinho Da Esquina");
    expect(cleanName("PIX TED")).toBe("Movimentação");
  });
});
