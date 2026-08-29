import type { RgbaSurface } from '../../src/index.ts'
import { hexToRgba, rasterizeSpriteFrame } from '../../src/index.ts'
import type { PixelSpriteData } from '../../src/index.ts'

/** Rasteriza o frame `frameIndex` num surface RGBA (via core). */
export function frameSurface(sprite: PixelSpriteData, frameIndex: number): RgbaSurface {
  return rasterizeSpriteFrame(sprite, frameIndex)
}

/** Canvas 1:1 da superfície RGBA (para preview/filme de frames). */
export function surfaceCanvas(surface: RgbaSurface): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = surface.width
  canvas.height = surface.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D indisponível.')
  const img = ctx.createImageData(surface.width, surface.height)
  img.data.set(surface.pixels)
  ctx.putImageData(img, 0, 0)
  return canvas
}

/** Desenha o surface escalado em `dstW x dstH` com nearest-neighbor. */
export function drawScaled(
  ctx: CanvasRenderingContext2D,
  surface: RgbaSurface,
  dstW: number,
  dstH: number
): void {
  const src = surfaceCanvas(surface)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(src, 0, 0, dstW, dstH)
}

/** Grade de pixels sobre o canvas (linha 1px, alinhada ao crisp edge). */
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  cols: number,
  rows: number,
  cell: number
): void {
  if (cell < 6) return
  ctx.strokeStyle = 'rgba(127, 127, 140, 0.45)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 0; x <= cols; x++) {
    const px = Math.round(x * cell) + 0.5
    ctx.moveTo(px, 0)
    ctx.lineTo(px, rows * cell)
  }
  for (let y = 0; y <= rows; y++) {
    const py = Math.round(y * cell) + 0.5
    ctx.moveTo(0, py)
    ctx.lineTo(cols * cell, py)
  }
  ctx.stroke()
}

/** Cor hex RRGGBB para o campo color (entrada `#rgb` vira `#rrggbb`). */
export function colorInputValue(hex: string): string {
  const h = hex.slice(1)
  if (h.length === 3) {
    return `#${h.split('').map((c) => c + c).join('')}`
  }
  return `#${h.toLowerCase()}`
}

/** Normaliza `#rgb`/`#rrggbb` → rgba string para consumo do canvas. */
export function hexToRgbaCss(hex: string): string {
  const [r, g, b] = hexToRgba(hex)
  return `rgba(${r},${g},${b},1)`
}

export function fitCell(
  availW: number,
  availH: number,
  cols: number,
  rows: number,
  maxCell = 32
): number {
  if (cols <= 0 || rows <= 0 || availW <= 0 || availH <= 0) return 1
  return Math.max(1, Math.min(maxCell, Math.floor(Math.min(availW / cols, availH / rows))))
}