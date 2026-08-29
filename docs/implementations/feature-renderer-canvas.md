# feat-renderer-canvas — Backend Canvas 2D + clock real

> Referência: [`plan.md`](../plan.md) → `feat-renderer-canvas`

## Objetivo

Primeiro backend concreto: desenhar via `CanvasRenderingContext2D` e medir tempo com `performance.now()`. Nada aqui pertence ao núcleo agnóstico — é o primeiro `src/platform/browser/`.

## Arquivos

| arquivo | função |
|---|---|
| `canvas-renderer.ts` | `CanvasRenderer implements Renderer` |
| `browser-clock.ts` | `BrowserClock implements Clock` |
| `index.ts` | fachada do backend browser (subpath export `mirian-engine/browser`) |

## `CanvasRenderer`

- `clear` pinta a tela inteira; `fillRect`/`strokeRect`/`fillCircle` delegam ao `ctx` com `fillStyle`/`strokeStyle`.
- `pushTransform(x, y, rotation, sx, sy)` → `ctx.save() + translate + rotate + scale`; `popTransform` → `restore`.
- `drawSprite` delega ao próprio `Sprite.draw(this, ...)` — quem sabe desenhar é o sprite.
- Lança erro se `getContext('2d')` vier null.

## `BrowserClock`

- `tick()` retorna o `dt` real entre chamadas (`performance.now()`); 0 no primeiro tick (sem histórico).
- `now` acumula o tempo de jogo.

## Critério de aceite

- [x] `createBrowserGame(canvas)` devolve `Game` com renderer/clock/input montados
- [x] `npm run serve` entrega a demo e a tela desenha (verificado por requisições 200 / grafo de módulos)