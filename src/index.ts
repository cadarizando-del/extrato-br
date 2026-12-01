import { categorize, DEFAULT_RULES } from "./categorize.js";
import { parseCSV } from "./csv.js";
import { toCents } from "./money.js";
import { parseOFX } from "./ofx.js";
import type { ParseOptions, RawTransaction, Transaction } from "./types.js";

export { categorize, cleanName, normalize, DEFAULT_RULES } from "./categorize.js";
export { parseCSV, splitRow, detectSeparator } from "./csv.js";
export { parseDate } from "./date.js";
export { parseMoney, toCents } from "./money.js";
export { parseOFX } from "./ofx.js";
export type { ParseOptions, RawTransaction, Rule, Transaction } from "./types.js";

/** Diz se o texto parece um OFX (pelo nome do arquivo ou pelo conteúdo). */
export function isOFX(text: string, filename = ""): boolean {
  return /\.ofx$/i.test(filename) || /<OFX>|<STMTTRN>/i.test(text);
}

/**
 * Lê um extrato (OFX ou CSV) e devolve as movimentações com nome e categoria.
 *
 * @example
 * const itens = parseStatement(texto, { filename: "extrato.ofx" });
 * // [{ date: "2024-10-05", value: -389.9, raw: "PAG BOLETO CPFL...", name: "Energia elétrica", category: "Energia e água" }]
 */
export function parseStatement(text: string, opts: ParseOptions = {}): Transaction[] {
  const { filename = "", year, rules = DEFAULT_RULES, dedupe = true } = opts;
  const rows: RawTransaction[] = isOFX(text, filename) ? parseOFX(text, { year }) : parseCSV(text, { year });
  const seen = new Set<string>();
  return rows
    .filter((r) => {
      if (!dedupe) return true;
      const key = r.fitid ?? `${r.date}|${r.raw}|${r.value}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((r) => {
      const value = toCents(r.value);
      return { ...r, value, ...categorize(r.raw, value, rules) };
    });
}

/**
 * Decodifica os bytes de um arquivo de extrato. Tenta UTF-8 e, se aparecerem
 * caracteres inválidos, cai para Latin-1 (Windows-1252), comum nos bancos brasileiros.
 * Funciona no navegador e no Node 18+.
 */
export function decodeStatement(bytes: ArrayBuffer | Uint8Array): string {
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  if (!utf8.includes("�")) return utf8;
  return new TextDecoder("windows-1252").decode(bytes);
}

/** Atalho para navegador: recebe um File (de um <input type="file">) e devolve as movimentações. */
export async function readStatementFile(
  file: { name: string; arrayBuffer(): Promise<ArrayBuffer> },
  opts: Omit<ParseOptions, "filename"> = {},
): Promise<Transaction[]> {
  return parseStatement(decodeStatement(await file.arrayBuffer()), { ...opts, filename: file.name });
}
