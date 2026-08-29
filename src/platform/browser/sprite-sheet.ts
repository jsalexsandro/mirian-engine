import type { Renderer, Sprite } from '../../core/platform.ts'
import { SpriteGrid } from '../../core/sprite-grid.ts'
import { ImageSprite } from './sprite.ts'

export class SpriteSheet implements Sprite {
  readonly width: number
  readonly height: number
  readonly frameWidth: number
  readonly frameHeight: number
  readonly frameCount: number

  private image: CanvasImageSource
  private context: CanvasRenderingContext2D
  private grid: SpriteGrid

  constructor(source: ImageSprite, frameWidth: number, frameHeight: number) {
    this.width = source.width
    this.height = source.height
    this.image = source.source
    this.context = source.context
    this.grid = new SpriteGrid(source.width, source.height, frameWidth, frameHeight)
    this.frameWidth = frameWidth
    this.frameHeight = frameHeight
    this.frameCount = this.grid.frameCount
  }

  draw(
    _renderer: Renderer,
    x: number,
    y: number,
    w: number,
    h: number,
    frame = 0
  ): void {
    const r = this.grid.region(frame)
    this.context.drawImage(this.image, r.sx, r.sy, r.sw, r.sh, x, y, w, h)
  }
}