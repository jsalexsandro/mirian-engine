import type { PixelSpriteData } from './sprite-data.ts'
import { spriteSize } from './sprite-data.ts'

/**
 * Superfície RGBA rasterizada (4 bytes/pixel, 8-bit). Núcleo puro, sem DOM —
 * é o que o editor futuro edita e o browser reproduz.
 */
export interface RgbaSurface {
  readonly width: number
  readonly height: number
  readonly pixels: Uint8Array
}

export function hexToRgba(hex: string): [number, number, number, number] {
  const h = hex.slice(1)
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff, 255]
}

/** Rasteriza o frame `frameIndex` de um sprite validado. */
export function rasterizeSpriteFrame(
  sprite: PixelSpriteData,
  frameIndex = 0
): RgbaSurface {
  const frame = sprite.frames[frameIndex]
  if (!frame) throw new Error(`frame ${frameIndex} inexistente`)
  const size = spriteSize(sprite, frameIndex)
  if (size.width <= 0 || size.height <= 0) {
    throw new Error('frame sem tamanho válido')
  }
  const pixels = new Uint8Array(size.width * size.height * 4)
  frame.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const char = row[x]!
      if (char === '.') continue
      const color = sprite.palette[char]
      if (!color) throw new Error(`char "${char}" fora da palette`)
      const [r, g, b] = hexToRgba(color)
      const i = (y * size.width + x) * 4
      pixels[i] = r
      pixels[i + 1] = g
      pixels[i + 2] = b
      pixels[i + 3] = 255
    }
  })
  return { width: size.width, height: size.height, pixels }
}

/** Rasteriza todos os frames (conveniência p/ sheets). */
export function rasterizeSprite(sprite: PixelSpriteData): RgbaSurface[] {
  return sprite.frames.map((_, i) => rasterizeSpriteFrame(sprite, i))
}