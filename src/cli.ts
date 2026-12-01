#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { decodeStatement, parseStatement } from "./index.js";

const [file, ...flags] = process.argv.slice(2);
if (!file || file === "-h" || file === "--help") {
  console.log("Uso: extrato-br <arquivo.ofx|arquivo.csv> [--ano 2024] [--tabela]");
  process.exit(file ? 0 : 1);
}
const yearFlag = flags.indexOf("--ano");
const year = yearFlag >= 0 ? Number(flags[yearFlag + 1]) : undefined;
const items = parseStatement(decodeStatement(readFileSync(file)), { filename: basename(file), year });

if (flags.includes("--tabela")) {
  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  console.table(items.map((t) => ({ data: t.date, valor: brl.format(t.value), nome: t.name, categoria: t.category ?? "(conferir)" })));
} else {
  console.log(JSON.stringify(items, null, 2));
}
