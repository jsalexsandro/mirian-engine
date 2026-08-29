import type {
  Color,
  Renderer,
  Sprite,
} from '../../core/platform.ts'

export class CanvasRenderer implements Renderer {
  readonly width: number
  readonly height: number

  private canvas: HTMLCanvasElement
  private context: CanvasRenderingContext2D
  private dpr = 1
  private scale = 1

  constructor(canvas: HTMLCanvasElement) {
    this.width = canvas.width
    this.height = canvas.height
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D não suportado neste navegador')
    this.context = ctx
  }

  resize(cssWidth: number, cssHeight: number, dpr: number, scale = 1): void {
    this.canvas.width = Math.round(cssWidth * dpr)
    this.canvas.height = Math.round(cssHeight * dpr)
    this.canvas.style.width = `${cssWidth}px`
    this.canvas.style.height = `${cssHeight}px`
    this.dpr = dpr
    this.scale = scale
    this.context.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)
  }

  clear(color: Color): void {
    this.context.setTransform(1, 0, 0, 1, 0, 0)
    this.context.fillStyle = color
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height)
    this.context.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0)
  }

  fillRect(x: number, y: number, w: number, h: number, color: Color): void {
    this.context.fillStyle = color
    this.context.fillRect(x, y, w, h)
  }

  strokeRect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: Color,
    lineWidth = 1
  ): void {
    this.context.strokeStyle = color
    this.context.lineWidth = lineWidth
    this.context.strokeRect(x, y, w, h)
  }

  fillCircle(cx: number, cy: number, radius: number, color: Color): void {
    this.context.fillStyle = color
    this.context.beginPath()
    this.context.arc(cx, cy, radius, 0, Math.PI * 2)
    this.context.fill()
  }

  fillText(text: string, x: number, y: number, size: number, color: Color): void {
    this.context.fillStyle = color
    this.context.font = `${size}px monospace`
    this.context.textBaseline = 'top'
    this.context.textAlign = 'left'
    this.context.fillText(text, x, y)
  }

  drawSprite(
    sprite: Sprite,
    x: number,
    y: number,
    w: number,
    h: number,
    frame?: number
  ): void {
    sprite.draw(this, x, y, w, h, frame)
  }

  pushTransform(
    x: number,
    y: number,
    rotation: number,
    scaleX: number,
    scaleY: number
  ): void {
    this.context.save()
    this.context.translate(x, y)
    if (rotation !== 0) this.context.rotate(rotation)
    if (scaleX !== 1 || scaleY !== 1) this.context.scale(scaleX, scaleY)
  }

  popTransform(): void {
    this.context.restore()
  }
}