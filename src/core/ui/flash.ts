import { Component } from '../component.ts'
import type { Color, Renderer } from '../platform.ts'
import { hexToRgba } from '../sprite/sprite-raster.ts'
import { Easings, Tween } from '../tween.ts'

export interface FlashOptions {
  /** Área coberta (espaço lógico). Default: 640x480. */
  width?: number
  height?: number
  /** Duração padrão do fade (s). */
  duration?: number
  /** Quem desenha é o `ScreenUI` (frameEnd, espaço da tela), não o `onDraw`. */
  screenSpace?: boolean
}

/** Flash de tela (dano, coleta...): um `Tween` desvanece o alpha da cobertura.
 *  Component avulso — plugue numa entity de UI (com o transform de tela). */
export class Flash extends Component {
  readonly width: number
  readonly height: number
  readonly duration: number
  readonly screenSpace: boolean

  private color: [number, number, number] = [255, 255, 255]
  private alpha = 0
  private tween: Tween | null = null

  constructor(options: FlashOptions = {}) {
    super()
    this.width = options.width ?? 640
    this.height = options.height ?? 480
    this.duration = options.duration ?? 0.25
    this.screenSpace = options.screenSpace ?? false
  }

  get active(): boolean {
    return this.alpha > 0
  }

  /** Acende o flash na cor (hex) com intensidade inicial e fade até 0. */
  flash(color: Color, intensity = 1, duration = this.duration): void {
    const [r, g, b] = hexToRgba(color)
    this.color = [r, g, b]
    this.alpha = Math.min(1, Math.max(0, intensity))
    this.tween = new Tween(this.alpha, 0, duration, {
      easing: Easings.easeOutCubic,
    })
  }

  override onUpdate(dt: number): void {
    const tween = this.tween
    if (!tween) return
    tween.update(dt)
    this.alpha = tween.value
    if (tween.done) {
      this.alpha = 0
      this.tween = null
    }
  }

  render(renderer: Renderer): void {
    if (this.alpha <= 0) return
    const [r, g, b] = this.color
    const a = Math.min(1, Math.max(0, this.alpha))
    renderer.fillRect(
      0,
      0,
      this.width,
      this.height,
      `rgba(${r},${g},${b},${a})`
    )
  }

  override onDraw(): void {
    if (this.screenSpace) return
    const renderer = this.game.renderer
    if (renderer) this.render(renderer)
  }
}