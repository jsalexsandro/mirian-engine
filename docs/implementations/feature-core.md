# feat-core — Setup do projeto

> Referência: [`plan.md`](../plan.md) → `feat-core`
> Princípio: **vanilla** = TypeScript puro, zero dependências de runtime **e de dev**.

## Objetivo

Projeto pronto para desenvolver o núcleo: build, testes e tipagem estritos funcionando com o **mínimo de tooling**.

## Decisões técnicas

- **Gerenciador**: `npm` (vem com Node). `package.json` com `"type": "module"`.
- **Build**: somente `tsc` (`typescript` é a única dep). Output em `dist/`.
- **Testes**: `node:test` nativo (Node ≥ 22.6; estilizamos para **Node 24**). Rodar `.ts` direto — sem transpilar antes de testar, sem tsx/vitest.
- **Imports**: `NodeNext` + extensões `.js` nos imports de módulos TS (padrão ESM).

## Arquivos

| arquivo | função |
|---|---|
| `package.json` | scripts `build`, `test`, `typecheck`; `exports` público da lib |
| `tsconfig.json` | `strict: true`, `target ES2022`, `module NodeNext`, `declaration`, `outDir dist`, `rootDir src` |
| `tsconfig.tests.json` | estende o base com `noEmit` e inclui `tests/` (typecheck da suíte) |
| `src/index.ts` | fachada pública da biblioteca (re-exporta a camada `core`) |
| `.gitignore` | `node_modules/`, `dist/` |

## Scripts

```json
{
  "build": "tsc -p tsconfig.json",
  "typecheck": "tsc -p tsconfig.json --noEmit && tsc -p tsconfig.tests.json",
  "test": "node --test tests/**/*.test.ts"
}
```

> Imports usam extensão `.ts` no fonte (roda direto no Node 24), e o build reescreve para `.js` via `rewriteRelativeImportExtensions`.

## Critério de aceite

- [x] `npm run build` gera `dist/index.js` + `.d.ts` sem erros
- [x] `npm test` roda suítes em TS sem transpilar
- [x] `npm ls` mostra apenas `typescript` e `@types/node` (deps dev — zero runtime)