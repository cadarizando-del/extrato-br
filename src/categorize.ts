import type { Rule } from "./types.js";

/** Tira acentos e deixa em minúsculas, para as regras não dependerem de grafia. */
export const normalize = (s: string): string =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Regras padrão para extratos de pequenas empresas no Brasil.
 * A ordem importa: a primeira que casar vence. Os padrões rodam sobre o texto sem acento.
 */
export const DEFAULT_RULES: Rule[] = [
  { pattern: /folha|salario|\bsal\.|pagto func|holerite|pro.?labore/, name: "Salários", category: "Folha" },
  { pattern: /\bdas\b|simples nac|\bdarf\b|\bgps\b|\binss\b|\bfgts\b|receita fed|\biss\b|\bicms\b|tributo|imposto/, name: "Imposto", category: "Impostos" },
  { pattern: /aluguel|\bimob|condominio|locacao/, name: "Aluguel", category: "Aluguel" },
  { pattern: /\bcpfl\b|\benel\b|\blight\b|\bcemig\b|\bcopel\b|\bcelesc\b|\bcoelba\b|energia|eletric/, name: "Energia elétrica", category: "Energia e água" },
  { pattern: /\bsabesp\b|\bsanepar\b|\bcopasa\b|\bagua\b|saneamento/, name: "Água", category: "Energia e água" },
  { pattern: /\bcomgas\b|\bgas\b|ultragaz|liquigas/, name: "Gás", category: "Energia e água" },
  { pattern: /\bvivo\b|\bclaro\b|\btim\b|\boi\b|internet|telefon|net serv/, name: "Internet e telefone", category: "Sistemas e telefone" },
  { pattern: /tarifa|\btar\b|pacote serv|\biof\b|juros|anuidade|manut conta/, name: "Tarifa do banco", category: "Taxas bancárias" },
  { pattern: /ifood|rappi|uber ?eats|99food/, name: "Repasse de app", category: "Vendas", side: "in" },
  { pattern: /\bstone\b|\bcielo\b|\brede\b|getnet|pagseguro|pagbank|sumup|mercado ?pago|cred vendas|antecip/, name: "Vendas no cartão", category: "Vendas", side: "in" },
  { pattern: /google|\bmeta\b|facebook|instagram|\bads\b|anuncio/, name: "Anúncios", category: "Marketing" },
  { pattern: /contab|honorario|advoc|consultoria/, name: "Serviços profissionais", category: "Serviços" },
  { pattern: /\bdell\b|lenovo|kabum|equipament|maquina/, name: "Equipamento", category: "Equipamentos" },
  { pattern: /combust|\bposto\b|\bshell\b|ipiranga|petrobras|br mania/, name: "Combustível", category: "Transporte" },
  { pattern: /distrib|atacad|fornec|\bassai\b|\bmakro\b|insumo/, name: "Fornecedor", category: "Fornecedores" },
  { pattern: /software|assinatura|\bsaas\b|microsoft|adobe|notion|totvs|\bomie\b|conta azul/, name: "Sistema", category: "Sistemas e telefone" },
];

const NOISE = /\b(PIX|TED|DOC|ENV|RECEB|REC|PAG|PGTO|BOLETO|DEB|CRED|AUT|TRANSF|COMPRA|CARTAO|CARTÃO|\d{2}\/\d{2}(\/\d{2,4})?)\b/gi;

/** Limpa siglas de banco e datas da descrição e devolve um nome curto em "Title Case". */
export function cleanName(raw: string, max = 34): string {
  const t = raw.replace(NOISE, " ").replace(/\s+/g, " ").trim().toLowerCase();
  const titled = t.replace(/(^|\s)\S/g, (m) => m.toUpperCase());
  return titled.slice(0, max).trim() || "Movimentação";
}

/**
 * Dá nome legível e categoria a uma descrição crua de extrato.
 * `category: null` significa que nenhuma regra teve certeza: vale pedir para alguém conferir.
 */
export function categorize(
  raw: string,
  value: number,
  rules: Rule[] = DEFAULT_RULES,
): { name: string; category: string | null } {
  const text = normalize(raw);
  const side = value >= 0 ? "in" : "out";
  for (const r of rules) {
    if (r.side && r.side !== side) continue;
    if (r.pattern.test(text)) return { name: r.name, category: r.category };
  }
  if (value > 0) {
    return { name: /\bpix\b/.test(text) ? "Recebimento via Pix" : `Entrada: ${cleanName(raw)}`, category: "Vendas" };
  }
  return { name: cleanName(raw), category: null };
}
