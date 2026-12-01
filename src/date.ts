/**
 * Lê uma data de extrato e devolve "AAAA-MM-DD".
 *
 * Aceita o formato do OFX ("20241031", "20241031120000[-3:BRT]"), ISO ("2024-10-31")
 * e o brasileiro ("31/10/2024", "31/10/24", "31.10.2024", "31/10").
 * Quando a data não traz ano, usa `fallbackYear`. Sem ano nenhum, devolve null.
 */
export function parseDate(input: unknown, fallbackYear?: number): string | null {
  const t = String(input ?? "").trim();
  let m = t.match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  if (m) return build(+m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?(?!\d)/);
  if (m) {
    let year = m[3] ? +m[3] : fallbackYear;
    if (year == null) return null;
    if (year < 100) year += 2000;
    return build(year, +m[2], +m[1]);
  }
  return null;
}

function build(y: number, mo: number, d: number): string | null {
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCMonth() !== mo - 1) return null; // 31/02 e afins
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
