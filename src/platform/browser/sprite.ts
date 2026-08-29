import type { Renderer, Sprite } from '../../core/platform.ts'

export class ImageSprite implements Sprite {
  readonly width: number
  readonly height: number
  readonly source: CanvasImageSource
  readonly context: CanvasRenderingContext2D

  constructor(
    source: CanvasImageSource,
    width: number,
    height: number,
    canvas: HTMLCanvasElement
  ) {
    this.source = source
    this.width = width
    this.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D não suportado neste navegador')
    this.context = ctx
  }

  draw(_renderer: Renderer, x: number, y: number, w: number, h: number): void {
    this.context.drawImage(this.source, x, y, w, h)
  }
}