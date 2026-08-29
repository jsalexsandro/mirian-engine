import { Component } from '../component.ts'
import type { Color, Renderer } from '../platform.ts'

export interface BarOptions {
  x?: number
  y?: number
  width?: number
  height?: number
  value?: number
  max?: number
  fill?: Color
  background?: Color
  border?: Color | null
  /** Segmenta visualmente a barra (ex.: vidas). 0 = contínua. */
  segments?: number
  label?: string
  labelSize?: number
  labelColor?: Color
}

/** Barra de preenchimento (vida, energia...). Primitiva + Component. */
export class Bar extends Component {
  x: number
  y: number
  readonly width: number
  readonly height: number
  value: number
  max: number
  fill: Color
  background: Color
  border: Color | null
  segments: number
  label: string
  labelSize: number
  labelColor: Color

  constructor(options: BarOptions = {}) {
    super()
    this.x = options.x ?? 0
    this.y = options.y ?? 0
    this.width = options.width ?? 100
    this.height = options.height ?? 12
    this.value = options.value ?? 0
    this.max = options.max ?? 1
    this.fill = options.fill ?? '#2ecc71'
    this.background = options.background ?? '#151a25'
    this.border = options.border ?? null
    this.segments = options.segments ?? 0
    this.label = options.label ?? ''
    this.labelSize = options.labelSize ?? 10
    this.labelColor = options.labelColor ?? '#ffffff'
  }

  get ratio(): number {
    if (this.max <= 0) return 0
    return Math.min(1, Math.max(0, this.value / this.max))
  }

  render(renderer: Renderer): void {
    renderer.fillRect(this.x, this.y, this.width, this.height, this.background)
    const ratio = this.ratio
    if (ratio > 0) {
      if (this.segments > 0) {
        const filled = Math.round(ratio * this.segments)
        const sw = this.width / this.segments
        for (let i = 0; i < filled; i++) {
          renderer.fillRect(this.x + i * sw, this.y, sw, this.height, this.fill)
        }
      } else {
        renderer.fillRect(
          this.x,
          this.y,
          this.width * ratio,
          this.height,
          this.fill
        )
      }
    }
    if (this.border) {
      renderer.strokeRect(this.x, this.y, this.width, this.height, this.border)
    }
    if (this.label.length > 0) {
      renderer.fillText(
        `${this.label} ${Math.round(this.value)}/${Math.round(this.max)}`,
        this.x + 4,
        this.y + 1,
        this.labelSize,
        this.labelColor
      )
    }
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (renderer) this.render(renderer)
  }
}