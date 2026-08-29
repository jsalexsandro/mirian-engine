# feat-assets — Carregador de sprites/áudio com cache

> Referência: [`plan.md`](../plan.md) → `feat-assets`
> Camada **browser** (`src/platform/browser/`), zero deps (usa `Image`/`Audio` nativos).

## API

```ts
// src/platform/browser/canvas-assets.ts
class CanvasAssets implements AssetSource {
  constructor(canvas: HTMLCanvasElement)
  loadSprite(path: string): Promise<ImageSprite>   // cache por path
  loadAudio(path: string): Promise<HTMLAudioElement>  // cache por path (extensão browser)
}
```

- `AssetSource.loadSprite` continua **contrato** (`Promise<Sprite>`); `CanvasAssets` é a implementação.
- `createBrowserGame(canvas)` **já injeta** um `CanvasAssets` por padrão → `game.assets` nunca é null no browser.
- Cache em `Map`: a mesma URL carregada de novo devolve o mesmo sprite, sem duplicar requisições.

## `ImageSprite`

```ts
class ImageSprite implements Sprite {
  readonly source: CanvasImageSource
  readonly width / height
}
```

É um `Sprite` que sabe rasterizar uma `CanvasImageSource` (HTMLImageElement **ou** canvas). A instância guarda o `CanvasRenderingContext2D` do mesmo canvas do renderer → desenha respeitando o transform ativo (câmera inclusa). Aceitar canvas também permite **spritesheets procedurais** (a demo gera a moeda num canvas em memória, sem arquivo).

## Uso

```ts
const sprite = await game.assets!.loadSprite('assets/player.png')
renderer.drawSprite(sprite, x, y, w, h)
```

## Critério de aceite

- [x] cache: segunda chamada reusa o objeto (não re-requisita)
- [x] `game.assets` presente por padrão no browser