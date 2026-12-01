import { parseDate } from "./date.js";
import { parseMoney } from "./money.js";
import type { RawTransaction } from "./types.js";

/** Divide uma linha de CSV respeitando aspas (inclusive aspas escapadas como ""). */
export function splitRow(line: string, sep: string): string[] {
  const cells: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === sep && !quoted) { cells.push(cur); cur = ""; }
    else cur += ch;
  }
  cells.push(cur);
  return cells.map((c) => c.trim());
}

/** Escolhe o separador que mais aparece fora de aspas na primeira linha: ";", "," ou tabulação. */
export function detectSeparator(line: string): string {
  return [";", ",", "\t"].sort((a, b) => splitRow(line, b).length - splitRow(line, a).length)[0];
}

/**
 * Lê as transações de um CSV de banco. Reconhece cabeçalhos comuns em português e inglês
 * (data, histórico, descrição, valor, crédito, débito...) e, se não houver cabeçalho,
 * tenta adivinhar as colunas pela forma dos dados. Linhas de saldo são ignoradas.
 */
export function parseCSV(text: string, opts: { year?: number } = {}): RawTransaction[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length === 0) return [];
  const sep = detectSeparator(lines[0]);
  const rows = lines.map((l) => splitRow(l, sep));
  const head = rows[0].map((h) => h.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""));
  const find = (re: RegExp) => head.findIndex((h) => re.test(h));

  let iDate = find(/data|date/);
  let iDesc = find(/hist|descri|lancamento|memo|detalhe|estabelecimento|title/);
  let iVal = find(/^valor|amount|quantia|montante/);
  const iIn = find(/credito|entrada/);
  const iOut = find(/debito|saida/);
  const hasHeader = [iDate, iDesc, iVal, iIn, iOut].some((i) => i >= 0);
  const body = hasHeader ? rows.slice(1) : rows;
  if (body.length === 0) return [];

  // Sem cabeçalho reconhecível: adivinha pela forma das colunas da primeira linha.
  const first = body[0];
  if (iDate < 0) iDate = first.findIndex((c) => parseDate(c, 2000) !== null);
  if (iVal < 0 && iIn < 0 && iOut < 0) {
    const nums = first.map((c, k) => (k !== iDate && Number.isFinite(parseMoney(c)) ? k : -1)).filter((k) => k >= 0);
    iVal = nums.length ? nums[nums.length - 1] : -1;
  }
  if (iDesc < 0) iDesc = first.findIndex((c, k) => k !== iDate && k !== iVal && /[a-z]/i.test(c));

  const out: RawTransaction[] = [];
  for (const r of body) {
    let value = iVal >= 0 ? parseMoney(r[iVal]) : NaN;
    if (!Number.isFinite(value) && (iIn >= 0 || iOut >= 0)) {
      const a = iIn >= 0 ? parseMoney(r[iIn]) : NaN;
      const b = iOut >= 0 ? parseMoney(r[iOut]) : NaN;
      value = (Number.isFinite(a) ? Math.abs(a) : 0) - (Number.isFinite(b) ? Math.abs(b) : 0);
    }
    if (!Number.isFinite(value) || value === 0) continue;
    const raw = (iDesc >= 0 ? r[iDesc] ?? "" : "").replace(/\s+/g, " ").trim();
    if (/\bsaldo\b/i.test(raw)) continue; // linha de saldo do dia não é movimentação
    out.push({ raw: raw || "Movimentação", value, date: iDate >= 0 ? parseDate(r[iDate], opts.year) : null });
  }
  return out;
}
