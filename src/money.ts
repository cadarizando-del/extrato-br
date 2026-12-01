/**
 * Converte um valor monetário escrito do jeito que os bancos brasileiros exportam.
 *
 * Aceita: "1.234,56", "-1234.56", "R$ 1.234,56", "(1.234,56)", "150,00 D", "1.234".
 * Devolve NaN quando não dá para ler um número.
 */
export function parseMoney(input: unknown): number {
  if (input == null) return NaN;
  let t = String(input).trim().replace(/R\$|\s/g, "");
  if (!t) return NaN;
  const negative = /^\(.*\)$/.test(t) || /D$/i.test(t) || /^-|-$/.test(t);
  t = t.replace(/[()CD+-]/gi, "");
  if (/,\d{1,2}$/.test(t)) {
    // padrão brasileiro: ponto separa milhar, vírgula separa centavos
    t = t.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    // "1.234" ou "12.345.678": ponto como milhar, sem centavos
    t = t.replace(/\./g, "");
  } else {
    t = t.replace(/,/g, "");
  }
  if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
  const n = parseFloat(t);
  return negative ? -n : n;
}

/** Arredonda para centavos, evitando lixo de ponto flutuante. */
export const toCents = (n: number): number => Math.round(n * 100) / 100;
