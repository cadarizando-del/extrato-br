import { parseDate } from "./date.js";
import { parseMoney } from "./money.js";
import type { RawTransaction } from "./types.js";

const squash = (s: string) => s.replace(/\s+/g, " ").trim();

/** Desfaz as entidades XML mais comuns que aparecem em OFX 2.x. */
const unescape = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/**
 * Lê as transações de um OFX. Funciona com OFX 1.x (SGML, sem tags de fechamento)
 * e 2.x (XML), que são os dois formatos exportados pelos bancos brasileiros.
 */
export function parseOFX(text: string, opts: { year?: number } = {}): RawTransaction[] {
  const out: RawTransaction[] = [];
  const blocks = text.split(/<STMTTRN>/i).slice(1);
  const tag = (b: string, name: string) => {
    const m = b.match(new RegExp(`<${name}>([^<\\r\\n]*)`, "i"));
    return m ? unescape(m[1].trim()) : "";
  };
  for (const b of blocks) {
    const value = parseMoney(tag(b, "TRNAMT"));
    if (!Number.isFinite(value) || value === 0) continue;
    const raw = squash([tag(b, "NAME"), tag(b, "MEMO")].filter(Boolean).join(" ")) || tag(b, "TRNTYPE") || "Movimentação";
    const fitid = tag(b, "FITID");
    out.push({ raw, value, date: parseDate(tag(b, "DTPOSTED"), opts.year), ...(fitid ? { fitid } : {}) });
  }
  return out;
}
