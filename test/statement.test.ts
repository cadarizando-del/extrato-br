import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeStatement, parseCSV, parseOFX, parseStatement, readStatementFile } from "../src/index.js";

const exemplo = (f: string) => readFileSync(new URL(`../exemplos/${f}`, import.meta.url), "utf8");

describe("OFX", () => {
  it("lê o extrato de exemplo, remove o FITID repetido e categoriza", () => {
    const itens = parseStatement(exemplo("extrato-exemplo.ofx"), { filename: "extrato.ofx" });
    expect(itens).toHaveLength(7);
    expect(itens[0]).toMatchObject({ date: "2024-10-01", value: 1250, category: "Vendas", fitid: "EX0001" });
    expect(itens[1]).toMatchObject({ value: -389.9, name: "Energia elétrica", category: "Energia e água" });
    expect(itens.at(-1)).toMatchObject({ name: "Padaria Exemplo", category: null });
  });

  it("aceita OFX 2.x em XML, com tags de fechamento e entidades", () => {
    const xml = `<?xml version="1.0"?><OFX><BANKTRANLIST>
      <STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20240105</DTPOSTED><TRNAMT>-10.50</TRNAMT><FITID>A1</FITID><NAME>LOJA A &amp; B</NAME></STMTTRN>
    </BANKTRANLIST></OFX>`;
    expect(parseOFX(xml)).toEqual([{ raw: "LOJA A & B", value: -10.5, date: "2024-01-05", fitid: "A1" }]);
  });

  it("aceita valor com vírgula no TRNAMT", () => {
    const ofx = "<OFX><STMTTRN><TRNAMT>-1.234,56<DTPOSTED>20240105<MEMO>X</STMTTRN></OFX>";
    expect(parseOFX(ofx)[0].value).toBeCloseTo(-1234.56);
  });

  it("ignora transações de valor zero", () => {
    expect(parseOFX("<OFX><STMTTRN><TRNAMT>0.00<MEMO>ESTORNO</STMTTRN></OFX>")).toEqual([]);
  });
});

describe("CSV", () => {
  it("lê o extrato de exemplo, pula a linha de saldo e respeita aspas", () => {
    const itens = parseStatement(exemplo("extrato-exemplo.csv"), { filename: "extrato.csv" });
    expect(itens).toHaveLength(8);
    expect(itens.some((t) => /saldo/i.test(t.raw))).toBe(false);
    expect(itens.find((t) => t.raw.includes("DISTRIBUIDORA"))).toMatchObject({ value: -1870, category: "Fornecedores" });
    expect(itens.find((t) => t.raw === "IOF")).toMatchObject({ value: -3.12, category: "Taxas bancárias" });
  });

  it("aceita colunas separadas de crédito e débito", () => {
    const csv = "Data,Descrição,Crédito,Débito\n05/03/2024,VENDA BALCAO,\"1.000,00\",\n06/03/2024,ENERGIA ENEL,,\"250,00\"";
    const itens = parseCSV(csv);
    expect(itens.map((t) => t.value)).toEqual([1000, -250]);
  });

  it("adivinha as colunas quando não há cabeçalho", () => {
    const csv = "05/03/2024;COMPRA MERCADO;-50,00\n06/03/2024;PIX RECEB;120,00";
    expect(parseCSV(csv)).toEqual([
      { raw: "COMPRA MERCADO", value: -50, date: "2024-03-05" },
      { raw: "PIX RECEB", value: 120, date: "2024-03-06" },
    ]);
  });

  it("usa o ano informado quando o banco exporta só dia e mês", () => {
    const csv = "data;historico;valor\n05/03;TARIFA;-10,00";
    expect(parseCSV(csv, { year: 2025 })[0].date).toBe("2025-03-05");
  });

  it("aceita cabeçalho em inglês e BOM", () => {
    const csv = "﻿Date,Description,Amount\n2024-03-05,Coffee,-4.50";
    expect(parseCSV(csv)).toEqual([{ raw: "Coffee", value: -4.5, date: "2024-03-05" }]);
  });

  it("devolve lista vazia para arquivo vazio", () => {
    expect(parseStatement("")).toEqual([]);
  });
});

describe("decodificação", () => {
  it("cai para Latin-1 quando o arquivo não é UTF-8", async () => {
    const latin1 = Uint8Array.from([...Buffer.from("Data;Hist"), 0xf3, ...Buffer.from("rico;Valor\n01/01/2024;ALUGUEL;-10,00")]);
    expect(decodeStatement(latin1)).toContain("Histórico");
    const file = { name: "x.csv", arrayBuffer: async () => latin1.buffer };
    expect((await readStatementFile(file))[0]).toMatchObject({ category: "Aluguel", value: -10 });
  });

  it("dedupe pode ser desligado", () => {
    const csv = "data;historico;valor\n01/01/2024;A;-1,00\n01/01/2024;A;-1,00";
    expect(parseStatement(csv)).toHaveLength(1);
    expect(parseStatement(csv, { dedupe: false })).toHaveLength(2);
  });
});
