import { Component } from '../component.ts'
import type { Color, Renderer } from '../platform.ts'
import type { Vec2 } from '../vec2.ts'

export interface ButtonOptions {
  x?: number
  y?: number
  width?: number
  height?: number
  label?: string
  size?: number
  fill?: Color
  hover?: Color
  textColor?: Color
  border?: Color | null
  onPress?: () => void
  /** Seleção de ponto do mouse/cursor. Default: `this.game.input.mouse`. */
  pointer?: () => Vec2 | null
  /** Tecla (além do clique esquerdo) que também dispara o botão. */
  keyHeld?: string
  visible?: boolean
  enabled?: boolean
  /** Desenha fora do `onDraw` (espaço de mundo): quem renderiza é o
   *  `ScreenUI`, no `frameEnd`, no espaço da tela. */
  screenSpace?: boolean
}

/** Botão clicável: hover, clique esquerdo (`mouse0`) e tecla opcional.
 * Pressiona uma vez por frame de borda (sem repetir ao segurar). */
export class Button extends Component {
  x: number
  y: number
  readonly width: number
  readonly height: number
  label: string
  size: number
  fill: Color
  hover: Color
  textColor: Color
  border: Color | null
  onPress: (() => void) | null
  pointer: () => Vec2 | null
  keyHeld: string
  visible: boolean
  enabled: boolean
  screenSpace: boolean

  constructor(options: ButtonOptions = {}) {
    super()
    this.x = options.x ?? 0
    this.y = options.y ?? 0
    this.width = options.width ?? 120
    this.height = options.height ?? 32
    this.label = options.label ?? ''
    this.size = options.size ?? 14
    this.fill = options.fill ?? '#2b3345'
    this.hover = options.hover ?? '#3d4b63'
    this.textColor = options.textColor ?? '#ffffff'
    this.border = options.border ?? '#0d1018'
    this.onPress = options.onPress ?? null
    this.pointer = options.pointer ?? (() => this.game.input?.mouse ?? null)
    this.keyHeld = options.keyHeld ?? ''
    this.visible = options.visible ?? true
    this.enabled = options.enabled ?? true
    this.screenSpace = options.screenSpace ?? false
  }

  get hovering(): boolean {
    const pos = this.pointer()
    if (!pos) return false
    return (
      pos.x >= this.x &&
      pos.x <= this.x + this.width &&
      pos.y >= this.y &&
      pos.y <= this.y + this.height
    )
  }

  override onUpdate(): void {
    if (!this.visible || !this.enabled) return
    const input = this.game.input
    if (!input) return
    if (!this.hovering) return
    const clicked =
      input.isPressed('mouse0') ||
      (this.keyHeld.length > 0 && input.isPressed(this.keyHeld))
    if (clicked) this.onPress?.()
  }

  render(renderer: Renderer): void {
    if (!this.visible) return
    const bg = this.hovering && this.enabled ? this.hover : this.fill
    renderer.fillRect(this.x, this.y, this.width, this.height, bg)
    if (this.border) {
      renderer.strokeRect(this.x, this.y, this.width, this.height, this.border)
    }
    if (this.label.length > 0) {
      renderer.fillText(
        this.label,
        this.x + this.width / 2 - (this.label.length * this.size * 0.6) / 2,
        this.y + (this.height - this.size) / 2,
        this.size,
        this.textColor
      )
    }
  }

  override onDraw(): void {
    if (this.screenSpace) return
    const renderer = this.game.renderer
    if (renderer) this.render(renderer)
  }
}