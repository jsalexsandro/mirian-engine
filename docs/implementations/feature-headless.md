# feat-headless — Backend Node/headless formal

> Referência: [`plan.md`](../plan.md) → `feat-headless`
> Subpath export: **`mirian-engine/headless`**

## Objetivo

Formalizar o que antes "funcionava por tipagem": rodar um jogo **100% sem tela** (Node), com clock determinístico, input simulável e um renderer que **registra** as operações de desenho em um log.

Caminho: `src/platform/headless/`, compilado para `dist/platform/headless/`.

## API

```ts
// src/platform/headless/
class FixedClock implements Clock {        // passo fixo (ms); now acumula
  constructor(stepMs = 16.6)
}
class HeadlessRenderer implements Renderer {
  readonly ops: string[]                    // log de cada desenho/transform
}
class HeadlessInput implements InputSource {
  press(key) / release(key) / tap(key)      // tap = borda de 1 frame (sem manter down)
  moveMouse(x, y)
  flushFrame(): void                        // limpa pressed (contrato)
}
createHeadlessGame(opts: {
  stepMs?, width?, height?, maxDeltaTime?,
}): Game
```

## Exemplos de uso

**Automação sem tela:**

```ts
import { createHeadlessGame } from 'mirian-engine/headless'
const game = createHeadlessGame({ stepMs: 16.6 })
game.loadScene(myScene)
game.step()          // avance o quanto quiser, deterministicamente
```

**Simular input** (otimização de rota de teste de gameplay):

```ts
const input = game.input as HeadlessInput
input.press('ArrowRight')
for (let i = 0; i < 60; i++) game.step()
input.release('ArrowRight')
```

**Asserir desenho** (snapshot do que seria pintado):

```ts
const renderer = game.renderer as HeadlessRenderer
assert.ok(renderer.ops.includes('clear #151a25'))
assert.ok(renderer.ops.includes('drawSprite 5 6 7 8 2'))   // frame 2
```

## Testes a cobrir (`feat-tests`)

- [x] `createHeadlessGame` roda N frames com tempo acumulado correto
- [x] `FixedClock` avança `now` pelo passo
- [x] `HeadlessInput`: down/pressed persistência, tap, flush, mouse
- [x] `HeadlessRenderer` registra fill/drawSprite (com frame)/transform no log