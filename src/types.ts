/** Uma movimentação lida do extrato, antes de categorizar. */
export interface RawTransaction {
  /** Descrição como veio do banco, com espaços normalizados. */
  raw: string;
  /** Valor em reais. Positivo é entrada, negativo é saída. */
  value: number;
  /** Data no formato "AAAA-MM-DD", ou null se não deu para ler. */
  date: string | null;
  /** Identificador único da transação no OFX (FITID), quando existe. */
  fitid?: string;
}

/** Movimentação pronta: com nome legível e categoria. */
export interface Transaction extends RawTransaction {
  /** Nome curto e legível, por exemplo "Energia elétrica". */
  name: string;
  /** Categoria, ou null quando nenhuma regra teve certeza. */
  category: string | null;
}

/** Uma regra de categorização: se o padrão casar com a descrição, aplica nome e categoria. */
export interface Rule {
  pattern: RegExp;
  name: string;
  category: string;
  /** Restringe a regra a entradas ("in") ou saídas ("out"). Sem isso, vale para as duas. */
  side?: "in" | "out";
}

export interface ParseOptions {
  /** Nome do arquivo, usado para detectar o formato (".ofx" ou ".csv"). */
  filename?: string;
  /** Ano usado quando o extrato traz datas sem ano ("31/10"). */
  year?: number;
  /** Regras de categorização. Padrão: DEFAULT_RULES. */
  rules?: Rule[];
  /** Remove movimentações repetidas (mesmo FITID ou mesma data, descrição e valor). Padrão: true. */
  dedupe?: boolean;
}
