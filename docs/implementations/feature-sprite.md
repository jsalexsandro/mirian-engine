# feat-sprite — Sprites são scripts (pixel por pixel)

> Referência: [`plan.md`](../plan.md) → `feat-sprite`

## Objetivo

Na Mirian Engine, os **sprites também são scripts**: cada sprite é um `PixelSpriteData` declarado em `.mirian.ts` — um grid de caracteres, **um char por pixel**, com `palette` para as cores (`.`` = transparente). Resolução livre: 16px, 32px... o que o jogo precisar, o grid é a própria arte. O futuro **editor de sprites** edita esse mesmo dado e re-rasteriza — a paridade com o formato dos mapas (`feat-map`) é intencional.

Decisões-chave (aprovadas com o usuário):
- **Formato**: linhas de caracteres (ASCII) + `palette` — arte legível e editável de um olhar.
- **Palette por sprite** (frames compartilham os chars).
- **Prova na demo**: moeda + player + espinho viram scripts (antes eram canvas procedural / retângulos).

## Arquitetura — 3 camadas (espelha os mapas)

### 1. Dados + validação — `src/core/sprite/sprite-data.ts`

```ts
interface PixelSpriteData {
  version: 1
  name: string
  palette: Record<string, string>   // char → "#rrggbb" ou "#rgb"
  frames: SpriteFrame[]             // { rows: string[] } — grid de chars
}
```

- `validateSprite` → `{ valid, errors }` (zero-dep, com o caminho do erro): version, name, palette (≥1 cor, chaves de 1 char, hex), frames (≥1, rows não vazias), **linhas uniformes**, **frames com o mesmo tamanho** (sheet exige), e todo char fora da palette acusa.
- `assertValidSprite`, `spriteSize`, `isHexColor`.

### 2. Rasterização pura — `src/core/sprite/sprite-raster.ts`

```ts
rasterizeSpriteFrame(sprite, i): RgbaSurface   // { width, height, pixels: Uint8Array } RGBA
rasterizeSprite(sprite): RgbaSurface[]          // um por frame
hexToRgba('#f6c445')                            // parse de cor
```

**Núcleo = dobro do arquivo** (4 bytes/pixel, 8-bit, sem DOM) → testável no Node headless; é também o que o futuro editor manipula.

### 3. Browser — `src/platform/browser/pixel-sprite.ts`

`PixelSpriteSheet implements Sprite`:
- constrói um canvas offscreen por frame via `ImageData` (dos buffers do núcleo),
- imprime com **`imageSmoothingEnabled = false`** (nearest-neighbor) → pixel art **nítida** ao escalar (detalhe: `ImageSprite`/`SpriteSheet` clássicos não desativavam suavização),
- mesma forma do `SpriteSheet` (`frameCount/frameWidth/frameHeight/draw(..., frame)`) → **`AnimatedSprite` reutiliza sem mudanças**,
- construído só no browser (precisa de canvas) e **injetado via `extras`** — igual à moeda no `feat-map`.

## Demo — prova real

- **`demo/sprites/coin.mirian.ts`** — 12×12, **6 frames de giro** (abre-fecha-edge-fecha-abre), scale 2 → 24px (collider).
- **`demo/sprites/player.mirian.ts`** — 16×16, **2 frames** (idle/blink), scale 2 → 32px (collider).
- **`demo/sprites/spike.mirian.ts`** — 10×14, 1 frame, scale 2 → 20×28 (collider).
- **`demo/scripts/sprite-sheets.ts`** — `makeSpriteSheets(canvas)` monta as 3 sheets.
- **`demo/main.ts`** — `extras: { ...makeSpriteSheets(canvas) }` (spread em literal fresco, pois `extras` é `Record<string, unknown>`).
- **`level-registry.ts`** — prefab `spike`: usa `spikeSheet` se presente, senão **fallback** para o `SpikeDraw` procedural (mantém testes headless sem DOM); prefab `coin`: `scale` 2.
- **`player-draw.ts`** — `PlayerDraw` ganhou sheet opcional **mantendo o blink de invulnerabilidade**; anima o idle (`Animation(frames, 1.5fps)`); sem sheet, vira o retângulo antigo.
- **`demo/scripts/coins.ts` removido** — `makeCoinSheet` (círculos canvas) e `addCoin` (não usado) sumiram; a moeda agora é script.

Arte gerada (exemplo, `coin`):

```ts
// Mirian Sprite v1 — sprite por pixels da Mirian Engine (editável)
import type { PixelSpriteData } from '../../src/core/sprite/sprite-data.ts'

const coin: PixelSpriteData = {
  version: 1,
  name: "coin",
  palette: { B: "#7a4a12", D: "#d9a62e", O: "#f6c445", W: "#fff3c4" },
  frames: [
    {
      rows: [
        ".....BB.....",
        "....BOOB....",
        "..BWOOOOOB..",
        ...
      ]
    },
    ...
  ]
}

export default coin
```

## Critérios de aceite

- [x] `validateSprite` pegando todos os erros estruturais; `assertValidSprite` lançando
- [x] `rasterizeSpriteFrame` com RGBA **exato por coordenada** e `.` = alpha 0
- [x] `hexToRgba` para `#rgb` e `#rrggbb`
- [x] `spriteToScript` determinístico (palette ordenada), com `export default` e import tipado, **round-trip**: o script gerado é importado de volta e reproduz o dado
- [x] Sheets do browser com nearest-neighbor, film-shaped como `SpriteSheet` (reutiliza `AnimatedSprite`)
- [x] Demo com 3 sprites-script (moeda/player/espinho) mantendo colisões e fallback procedural quando não há canvas
- [x] `typecheck` (3 tsconfigs) limpo; suite **122 testes verdes**; build e smoke de serve OK

## Próximos passos naturais (fora desta rodada)

- `feat-sprite-editor` — edita `SpriteData` num `<canvas>`: grade inspirada no sprite, paleta por char, live re-raster via núcleo, salvar como `.mirian.ts` (via `spriteToScript`).
- Ampliar o vocabulário dos tiles/objetos da demo (molas, plataformas móveis, tiles de dano) e dar ao player um ciclo de corrida com mais frames.