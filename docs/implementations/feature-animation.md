# feat-animation — Spritesheets e animações

> Referência: [`plan.md`](../plan.md) → `feat-animation`

## Objetivo

Animar sprites a partir de **spritesheets** (grade de frames). Divisão de papéis:

- **`Animation`** (núcleo): matemática de tempo (fps, loop, duração, fim). Pura.
- **`SpriteGrid`** (núcleo): matemática de grade (índice → região [sx, sy, sw, sh]). Pura.
- **`SpriteSheet`** (browser): rasteriza uma região do frame no canvas.
- **`AnimatedSprite`** (demo): componente que junta sheet + animation + `renderer.drawSprite(..., frame)`.

## Contrato (mudança no núcleo)

`Sprite.draw` e `Renderer.drawSprite` ganharam o parâmetro **opcional** `frame?: number`:

```ts
draw(renderer, x, y, w, h, frame?: number): void
```

Backward-compatível (quem desenha sprite único ignora `frame`). O `HeadlessRenderer` o registra no log.

## Núcleo

```ts
// src/core/animation.ts
class Animation {
  readonly frames / fps / loop / duration   // duration = frames / fps (segundos)
  get index(): number        // frame atual (inteiro)
  get finished(): boolean    // !loop e chegou ao fim
  get progress(): number
  update(dt): void; reset(): void
}

// src/core/sprite-grid.ts
class SpriteGrid {
  readonly cols / rows / frameCount
  region(index): { sx, sy, sw, sh }   // índices negativos/maiores dão a volta
}
```

## Browser

```ts
// src/platform/browser/sprite-sheet.ts
class SpriteSheet implements Sprite {
  readonly frameWidth / frameHeight / frameCount
  draw(renderer, x, y, w, h, frame = 0)   // recorta a região e escala para w×h
}
```

## Demo

A `SpriteSheet` da moeda é **procedural** (`coins.ts`): desenha 8 quadros de giro num canvas em memória e constrói `SpriteSheet` a partir dele (zero arquivos de asset). O componente `AnimatedSprite` avança `animation.update(dt)` e desenha `sheet` com `frame = animation.index`.

## Testes a cobrir (`feat-tests`)

- [x] `Animation`: avanço por fps, loop, `finished` trava, `reset`, duração/progress
- [x] `SpriteGrid`: grade 2×2, regiões por índice, índices fora do range, grid inválido