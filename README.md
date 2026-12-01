# extrato-br

Biblioteca TypeScript pequena, sem dependências, que lê extratos bancários brasileiros em **OFX** e **CSV** e devolve as movimentações limpas, com data, valor, um nome legível e uma categoria.

Roda no navegador e no Node 18+. O arquivo não precisa sair do computador de quem usa: dá para ler o extrato direto de um `<input type="file">`.

```
PAG BOLETO CPFL ENERGIA      -389,90   →  Energia elétrica   · Energia e água
PAG DAS SIMPLES NACIONAL     -612,37   →  Imposto            · Impostos
CRED VENDAS CARTAO STONE    1.250,00   →  Vendas no cartão   · Vendas
COMPRA CARTAO PADARIA X      -150,00   →  Padaria X          · (conferir)
```

## Por que existe

Quem tem uma empresa pequena no Brasil normalmente consegue baixar o extrato do banco, mas cada banco exporta de um jeito: OFX em SGML ou XML, CSV com `;` ou `,`, valor com vírgula, coluna única de valor ou crédito e débito separados, arquivo em Latin-1, linha de saldo misturada com lançamento. As bibliotecas de OFX que existem costumam ser pensadas para bancos de fora e não sabem o que é DAS, Pix ou maquininha.

Este código nasceu dentro de uma plataforma de controle financeiro para pequenas empresas e foi separado para que qualquer pessoa possa usar.

## Instalação

```bash
npm install github:cadarizando-del/extrato-br
```

## Uso

### Node

```ts
import { readFileSync } from "node:fs";
import { decodeStatement, parseStatement } from "extrato-br";

const texto = decodeStatement(readFileSync("extrato.ofx")); // UTF-8 ou Latin-1
const itens = parseStatement(texto, { filename: "extrato.ofx" });

console.log(itens[0]);
// {
//   raw: "PAG BOLETO CPFL ENERGIA",
//   value: -389.9,
//   date: "2024-10-05",
//   fitid: "EX0002",
//   name: "Energia elétrica",
//   category: "Energia e água"
// }
```

### Navegador

```ts
import { readStatementFile } from "extrato-br";

input.addEventListener("change", async () => {
  const itens = await readStatementFile(input.files[0]);
  const paraConferir = itens.filter((t) => t.category === null);
});
```

### Linha de comando

```bash
npx extrato-br extrato.csv --tabela
npx extrato-br extrato.ofx > movimentacoes.json
npx extrato-br extrato.csv --ano 2024   # para bancos que exportam só "dia/mês"
```

## O que ele entende

**OFX**
- OFX 1.x (SGML, sem tags de fechamento) e 2.x (XML)
- Datas como `20241031` ou `20241031120000[-3:BRT]`
- `TRNAMT` com ponto ou vírgula
- Remove transações repetidas pelo `FITID` (comum quando se importa dois períodos que se sobrepõem)

**CSV**
- Separador `;`, `,` ou tabulação, detectado sozinho
- Campos entre aspas, inclusive com separador dentro
- Cabeçalhos em português ou inglês: `Data`, `Histórico`, `Descrição`, `Lançamento`, `Valor`, `Crédito`, `Débito`, `Date`, `Amount`...
- Sem cabeçalho: adivinha as colunas pela forma dos dados
- Coluna única de valor ou colunas separadas de crédito e débito
- Pula linhas de saldo
- Arquivo com BOM

**Valores**: `1.234,56`, `R$ 1.234,56`, `(1.234,56)`, `150,00 D`, `1.234,56-`, `-1234.56`.

**Datas**: `31/10/2024`, `31/10/24`, `31.10.2024`, `2024-10-31` e `31/10` (com `year`). A saída é sempre `AAAA-MM-DD`.

## Categorização

As regras padrão (`DEFAULT_RULES`) cobrem o que mais aparece no extrato de uma empresa pequena brasileira:

| Categoria | Exemplos que reconhece |
|---|---|
| Folha | folha, salário, holerite, pró-labore |
| Impostos | DAS, Simples Nacional, DARF, GPS, INSS, FGTS, ISS, ICMS |
| Aluguel | aluguel, condomínio, imobiliária |
| Energia e água | CPFL, Enel, Cemig, Copel, Sabesp, Sanepar, Comgás |
| Sistemas e telefone | Vivo, Claro, TIM, Oi, internet, assinaturas de software |
| Taxas bancárias | tarifa, IOF, juros, anuidade |
| Vendas | maquininhas (Stone, Cielo, Rede, Getnet, PagBank, Mercado Pago), iFood, Pix recebido |
| Marketing | Google, Meta, anúncios |
| Serviços | contabilidade, honorários, advocacia |
| Transporte | combustível, postos |
| Fornecedores | distribuidora, atacado, Assaí, insumos |
| Equipamentos | Dell, Lenovo, KaBuM, máquinas |

As regras rodam sobre o texto sem acento e em minúsculas, então `SALÁRIO` e `salario` dão no mesmo. Saída que nenhuma regra reconhece volta com `category: null`, de propósito: é melhor pedir para alguém conferir do que chutar.

### Regras próprias

```ts
import { parseStatement, DEFAULT_RULES, type Rule } from "extrato-br";

const minhas: Rule[] = [
  { pattern: /padaria/, name: "Café da equipe", category: "Alimentação" },
  { pattern: /mensalidade stone/, name: "Aluguel da maquininha", category: "Taxas bancárias", side: "out" },
  ...DEFAULT_RULES,
];

parseStatement(texto, { rules: minhas });
```

`side: "in"` ou `"out"` limita a regra a entradas ou saídas. A primeira regra que casar vence.

## API

| Função | O que faz |
|---|---|
| `parseStatement(texto, opções?)` | Lê OFX ou CSV, remove repetidos e categoriza |
| `readStatementFile(file, opções?)` | Mesmo que acima, a partir de um `File` do navegador |
| `decodeStatement(bytes)` | Bytes para texto, tentando UTF-8 e caindo para Latin-1 |
| `parseOFX(texto)` / `parseCSV(texto)` | Só a leitura, sem categorizar |
| `categorize(descricao, valor, regras?)` | Nome e categoria de uma descrição solta |
| `parseMoney(texto)` / `parseDate(texto, ano?)` | Os conversores usados por dentro |

Opções de `parseStatement`: `filename`, `year`, `rules`, `dedupe` (padrão `true`).

## Desenvolvimento

```bash
npm install
npm test          # testes com vitest
npm run exemplo   # roda exemplos/exemplo.mjs com os extratos fictícios
```

Os extratos em `exemplos/` são inventados. Nunca suba extrato real em issue ou PR: troque nomes, valores e números de conta antes.

## Contribuindo

Banco que exporta num formato que a biblioteca não entende? Abra uma issue com um trecho **anonimizado** do arquivo. Regras de categorização novas são bem-vindas, junto com um teste em `test/categorize.test.ts`.

## Licença

MIT
