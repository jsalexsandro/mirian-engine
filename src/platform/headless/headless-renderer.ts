import type { Color, Renderer, Sprite } from '../../core/platform.ts'

export class HeadlessRenderer implements Renderer {
  readonly width: number
  readonly height: number
  readonly ops: string[] = []

  constructor(width = 640, height = 480) {
    this.width = width
    this.height = height
  }

  clear(color: Color): void {
    this.ops.push(`clear ${color}`)
  }

  fillRect(x: number, y: number, w: number, h: number, color: Color): void {
    this.ops.push(`fillRect ${x} ${y} ${w} ${h} ${color}`)
  }

  strokeRect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: Color,
    lineWidth = 1
  ): void {
    this.ops.push(`strokeRect ${x} ${y} ${w} ${h} ${color} ${lineWidth}`)
  }

  fillCircle(cx: number, cy: number, radius: number, color: Color): void {
    this.ops.push(`fillCircle ${cx} ${cy} ${radius} ${color}`)
  }

  fillText(text: string, x: number, y: number, size: number, color: Color): void {
    this.ops.push(`text "${text}" ${x} ${y} ${size} ${color}`)
  }

  drawSprite(
    _sprite: Sprite,
    x: number,
    y: number,
    w: number,
    h: number,
    frame?: number
  ): void {
    const f = frame === undefined ? '' : ` ${frame}`
    this.ops.push(`drawSprite ${x} ${y} ${w} ${h}${f}`)
  }

  pushTransform(): void {
    this.ops.push('pushTransform')
  }

  popTransform(): void {
    this.ops.push('popTransform')
  }
}