# feat-platform — Contrato de plataforma

> Referência: [`plan.md`](../plan.md) → `feat-platform`
> Missão: **o núcleo depende só de interfaces**; backends (browser/node) são plugáveis. Nesta rodada **definimos, não implementamos**.

## Contratos

```ts
// src/core/platform.ts
export interface Clock {
  readonly now: number                 // ms desde o início do jogo
  tick(): number                       // avança o tempo e retorna dt (ms)
}

export interface Renderer {
  readonly width: number
  readonly height: number
  clear(color: Color): void
  fillRect(x: number, y: number, w: number, h: number, color: Color): void
  strokeRect(x: number, y: number, w: number, h: number, color: Color, lineWidth?: number): void
  fillCircle(cx: number, cy: number, radius: number, color: Color): void
  drawSprite(sprite: Sprite, x: number, y: number, w: number, h: number): void
  pushTransform(x: number, y: number, rotation: number, scaleX: number, scaleY: number): void
  popTransform(): void
}

export interface InputSource {
  isDown(key: string): boolean         // mantido pressionado
  isPressed(key: string): boolean      // borda: apertou neste frame
  flushFrame?(): void                  // opcional: fim de frame (borda expira)
  readonly mouse: Vec2
}

export interface AssetSource {
  loadSprite(path: string): Promise<Sprite>
}

export interface Sprite {
  readonly width: number
  readonly height: number
  draw(renderer: Renderer, x: number, y: number, w: number, h: number): void
}
```

## Decisões

- `Sprite` é agnóstico: quem sabe desenhar é o **backend** (Canvas: um `ImageBitmap`; headless: um placeholder).
- `InputSource.mouse` é um `Vec2` vivo (atualizado pelo backend).
- `Color` = `string` por ora (hex/nome CSS). Abstração `Color`/`Palette` vem com o renderer real.
- `Clock.tick()` é o único jeito de a engine avançar o tempo — força o **teste determinístico** (clock fake injetável).
- `InputSource.flushFrame?()` é chamado por `Game` no fim de cada frame; o backend que tiver "borda de evento" (`isPressed`) a zera aqui. (Implementado em `feat-input`.)

## Implementações concluídas

- `feat-renderer-canvas` → `Renderer` + `Clock` browser (`src/platform/browser/`)
- `feat-input` → `InputSource` browser (teclado/mouse)
- `feat-assets` → `AssetSource` browser (`CanvasAssets`, sprites e áudio com cache)
- `feat-headless` → `Clock`/`Renderer`/`InputSource` Node (`src/platform/headless/`)

## Implementações futuras

- Nenhuma pendente no contrato — todo o espectro `Clock`/`Renderer`/`InputSource`/`AssetSource` tem implementação browser **e** headless.

## Critério de aceite

- Interfaces exportadas publicamente e usadas como **tipo** em `GameOptions`
- Nenhum `core/*` importa DOM ou APIs Node — build/typecheck garante via compilação em ambos os ambientes