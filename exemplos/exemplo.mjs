// Rode com: npm run build && node exemplos/exemplo.mjs
import { readFileSync } from "node:fs";
import { decodeStatement, parseStatement } from "../dist/index.js";

for (const file of ["extrato-exemplo.ofx", "extrato-exemplo.csv"]) {
  const bytes = readFileSync(new URL(file, import.meta.url));
  const itens = parseStatement(decodeStatement(bytes), { filename: file });

  console.log(`\n${file}: ${itens.length} movimentações`);
  for (const t of itens) {
    console.log(`${t.date}  ${t.value.toFixed(2).padStart(10)}  ${t.name.padEnd(28)} ${t.category ?? "(conferir)"}`);
  }

  // Soma por categoria
  const porCategoria = {};
  for (const t of itens) porCategoria[t.category ?? "Sem categoria"] = (porCategoria[t.category ?? "Sem categoria"] ?? 0) + t.value;
  console.table(porCategoria);
}
