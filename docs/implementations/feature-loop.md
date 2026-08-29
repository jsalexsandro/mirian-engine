# feat-loop — Game loop agnóstico

> Referência: [`plan.md`](../plan.md) → `feat-loop`
> Foco: **medir e entregar `dt` correto** e ser acionável por qualquer driver (rAF no browser, relógio no Node, fake em testes).

## API

```ts
// src/core/loop.ts
export type FrameCallback = (dt: number, time: number) => void

export class GameLoop {
  constructor(clock: Clock, update: FrameCallback, draw?: FrameCallback | null)

  readonly frame: number        // contagem de frames executados
  readonly dt: number           // último delta (segundos)

  tick(): number                // 1 passo: clampa dt (ms), converte p/ segundos, chama update(+draw)
  run(): void                   // contínuo; escolhe driver no start
  stop(): void
}
```

## Driver de tempo (agnóstico)

`run()` usa `requestAnimationFrame` se existir (browser), senão `setTimeout(..., 0)` (Node/browser/idle). Nunca depende de APIs exclusivas de um ambiente. `Game.run()` delega aqui.

```ts
// snapshot do driver
const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null
const driver = raf ?? ((cb: (t: number) => void) => setTimeout(() => cb(performance.now()), 0))
```

## Anti-pânico: deltaTime clamp

| caso | dt entregue |
|---|---|
| frame nominal | dt real do clock **em segundos** (`dt_ms / 1000`) |
| tab/aba congelada voltou | clampado em `maxDeltaTime` (ms, default 100ms = 0.1s) |
| clock fake com `tick()` fixo | `step_ms / 1000` |

> **Unidade**: o `Clock` (contrato de baixo nível) reporta **ms**; o `GameLoop` entrega `dt`/`time` **em segundos** (`1.0 = 1s`). Scripts devem fazer `movimento = speed_px_por_segundo * dt`.

## Fluxo de um frame (`Game.step()`)

1. `dt_ms = clock.tick()` clampado em `maxDeltaTime` → `dt = dt_ms / 1000`
2. `events.emit('frameStart')`
3. `scene.update(dt)` → `Entity.onUpdate` de cada componente
4. `scene.draw(dt)` → `onDraw`, só se `renderer` presente
5. `events.emit('frameEnd')`

## Testes a cobrir (`feat-tests`)

- dt reflete o tick do clock fake
- clamp em dt gigante (primeiro frame / congelamento)
- `frame` incrementa a cada `tick`
- uupdate recebido antes do draw a cada frame
- `run()`/`stop()`: driver para de chamar após stop (com clock fake/contador)