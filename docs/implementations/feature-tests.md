# feat-tests — Cobertura do núcleo

> Referência: [`plan.md`](../plan.md) → `feat-tests`
> Ferramenta: **`node:test`** + `node:assert/strict` (Node 24 roda `.ts` nativo — sem transpilar).

## Suítes

| arquivo | cobre |
|---|---|
| `tests/vec2.test.ts` | `feat-math` |
| `tests/emitter.test.ts` | `feat-events` |
| `tests/entity.test.ts` | ciclo de vida e queries de `Entity`/`Component` |
| `tests/scene.test.ts` | enter/exit, attach em cena ativa, `add`/`remove` |
| `tests/game.test.ts` | `loadScene`, eventos `sceneChange`, `step()` com clock fake |
| `tests/loop.test.ts` | `dt`, clamp, ordem update→draw, `run`/`stop` |
| `tests/aabb.test.ts` | `feat-collision`: overlaps, containsPoint, penetration (menor eixo) |
| `tests/camera.test.ts` | `feat-camera`: follow, offset, smooth, apply/pop |
| `tests/physics.test.ts` | `feat-physics`: gravidade, pulo, teto, parede, `fixed`, swept, `getAABB` |
| `tests/animation.test.ts` | `feat-animation`: avanço fps, loop, finished, reset, duration |
| `tests/sprite-grid.test.ts` | `feat-animation`: grade de frames e regiões |
| `tests/headless.test.ts` | `feat-headless`: clock fixo, renderer de log, input simulado |
| `tests/demo-integration.test.ts` | scripts da demo rodando **headless** (300 frames dentro das paredes) |

## Fakes compartilhados

```ts
// tests/helpers/fake-clock.ts
export class FakeClock implements Clock {
  t = 0
  now = 0
  tick(dt = 16.6): number { this.t += dt; this.now = this.t; return dt }
}
```

```ts
// tests/helpers/fake-renderer.ts — Renderer que só conta chamadas
export class CountingRenderer implements Renderer {
  fillCalls = 0
  clear() { } fillRect() { this.fillCalls++ } /* ... */
}
```

## Rodar

```bash
npm test          # node --test tests/**/*.test.ts
npm run typecheck # tsc --noEmit
```

## Critério de aceite

- Todos os casos listados em `feat-math/events/object-model/loop` cobertos
- `npm test` verde **sem** nenhuma dependência além de `typescript` (dev)