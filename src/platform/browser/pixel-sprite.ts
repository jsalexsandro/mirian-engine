import type { Renderer, Sprite } from '../../core/platform.ts'
import type { PixelSpriteData } from '../../core/sprite/sprite-data.ts'
import { assertValidSprite, spriteSize } from '../../core/sprite/sprite-data.ts'
import { rasterizeSprite } from '../../core/sprite/sprite-raster.ts'

/**
 * Um `PixelSpriteData` (script) virado em sheet de pixels para o canvas:
 * rasteriza cada frame num canvas offscreen e imprime com nearest-neighbor
 * (`imageSmoothingEnabled = false`), mantendo a pixel art nítida ao escalar.
 * Mesma forma do `SpriteSheet` — funciona onde ele funciona.
 */
export class PixelSpriteSheet implements Sprite {
  readonly sprite: PixelSpriteData
  readonly width: number
  readonly height: number
  readonly frameWidth: number
  readonly frameHeight: number
  readonly frameCount: number

  private canvases: HTMLCanvasElement[]
  private context: CanvasRenderingContext2D

  constructor(sprite: PixelSpriteData, canvas: HTMLCanvasElement) {
    assertValidSprite(sprite)
    this.sprite = sprite
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D não suportado neste navegador')
    this.context = ctx

    const size = spriteSize(sprite)
    this.frameWidth = size.width
    this.frameHeight = size.height
    this.width = size.width
    this.height = size.height
    this.frameCount = sprite.frames.length

    this.canvases = rasterizeSprite(sprite).map((surface) => {
      const c = document.createElement('canvas')
      c.width = surface.width
      c.height = surface.height
      const cctx = c.getContext('2d')
      if (!cctx) throw new Error('Canvas 2D não suportado neste navegador')
      cctx.putImageData(
        new ImageData(
          new Uint8ClampedArray(surface.pixels),
          surface.width,
          surface.height
        ),
        0,
        0
      )
      return c
    })
  }

  draw(
    _renderer: Renderer,
    x: number,
    y: number,
    w: number,
    h: number,
    frame = 0,
    flip = false
  ): void {
    const n = ((frame % this.frameCount) + this.frameCount) % this.frameCount
    const source = this.canvases[n]
    if (!source) return
    this.context.imageSmoothingEnabled = false
    if (flip) {
      this.context.save()
      this.context.translate(x + w / 2, 0)
      this.context.scale(-1, 1)
      this.context.drawImage(source, -w / 2, y, w, h)
      this.context.restore()
    } else {
      this.context.drawImage(source, x, y, w, h)
    }
  }
}