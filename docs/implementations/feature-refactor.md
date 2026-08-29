# Feature: Higiene e arquitetura (`feat-refactor`)

## Objetivo

Rodada de limpeza: fechar dívidas de código morto, consolidar estrutura de diretórios e **documentar a filosofia** que define o que é `Component` e o que é classe avulsa (a regra de ouro da engine).

## O que mudou

- **`noUnusedLocals` + `noUnusedParameters`** ligados em `tsconfig.json` (herdado por `tsconfig.tests.json` e `tsconfig.demo.json`). Erros futuros de código morto viram erro de typecheck.
- **Código morto removido**:
  - `src/core/component.ts`: hooks base `onUpdate`/`onDraw` usam `_dt` (parâmetro nunca lido).
  - `src/core/sprite/sprite-serializer.ts`: `emitPalette` calculava `pad` e o jogava fora; parâmetro `indent` ficou órfão -> removidos (chamada ajustada).
  - `demo/scripts/hazards.ts`: `const half = step / 2` sem uso.
  - `demo/scripts/level-registry.ts`: parâmetro `data` do `coinPrefab.create` sem uso -> `_data`.
  - `tests/gameplay.test.ts`: import órfão de `PlayerController`.
- **`ParticleEmitter` migrado** de `src/core/particles.ts` para `src/core/particle/emitter.ts` — o diretório `particle/` agora contém data, serializer e emissor (espelha o layout de `sprite/` e `map/`). Imports atualizados em `src/index.ts` (e `ParticleRange` passa a vir de `particle-data.ts`), `tests/particles.test.ts`, `demo/scripts/slime-dust.ts` e `demo/scripts/player-dust.ts`.
- **Wrapper morto removido**: `PhysicsWorld.private staticColliders` era só um delega para `PhysicsWorld.solidsOf`; `onUpdate` chama o público direto.
- **Label do prefab** do slime: `Slime (salta)` -> `Slime (salta e caça)` (reflete a perseguição da Rodada 13).
- **Filosofia documentada** em `docs/architecture.md`: primitiva avulsa + wrapper fino de `Component`; por que matemática/emitters/timers ficam fora do ciclo de vida; colisão é toda componente porque precisa de estado por frame e de mover a entity.

## Regra de ouro (resumo)

- Precisa de `this.entity` ou roda todo frame? -> **Component**
- É puro, opcional ou embutível dentro de outro componente? -> **classe avulsa**

## Validação

- `npm run typecheck` (3 configs, agora com flags de unused) limpo
- `npm test`: **174 pass / 0 fail** (inalterado)
- `npm run build`, `npm run build:demo` limpos
- Smoke HTTP: 200 em `scripts/enemy.js`, `scripts/player-dust.js`, `scripts/slime-dust.js`, `index.html`