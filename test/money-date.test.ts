import { describe, expect, it } from "vitest";
import { parseDate, parseMoney } from "../src/index.js";

describe("parseMoney", () => {
  it.each([
    ["1.234,56", 1234.56],
    ["-1.234,56", -1234.56],
    ["R$ 1.234,56", 1234.56],
    ["(1.234,56)", -1234.56],
    ["150,00 D", -150],
    ["150,00 C", 150],
    ["1.234,56-", -1234.56],
    ["-1234.56", -1234.56],
    ["1,234.56", 1234.56],
    ["1.234", 1234],
    ["0,5", 0.5],
    ["12", 12],
  ])("%s -> %d", (input, expected) => {
    expect(parseMoney(input)).toBeCloseTo(expected, 2);
  });

  it("devolve NaN para texto que não é número", () => {
    expect(parseMoney("abc")).toBeNaN();
    expect(parseMoney("")).toBeNaN();
    expect(parseMoney(null)).toBeNaN();
  });
});

describe("parseDate", () => {
  it.each([
    ["20241031", "2024-10-31"],
    ["20241031120000[-3:BRT]", "2024-10-31"],
    ["2024-10-31", "2024-10-31"],
    ["31/10/2024", "2024-10-31"],
    ["31/10/24", "2024-10-31"],
    ["31.10.2024", "2024-10-31"],
    ["1/2/2024", "2024-02-01"],
  ])("%s -> %s", (input, expected) => {
    expect(parseDate(input)).toBe(expected);
  });

  it("usa o ano de reserva quando a data não tem ano", () => {
    expect(parseDate("31/10", 2024)).toBe("2024-10-31");
    expect(parseDate("31/10")).toBeNull();
  });

  it("recusa datas impossíveis", () => {
    expect(parseDate("31/02/2024")).toBeNull();
    expect(parseDate("10/13/2024")).toBeNull();
    expect(parseDate("ontem")).toBeNull();
  });
});
