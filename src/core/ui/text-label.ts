import { Component } from '../component.ts'
import type { Color, Renderer } from '../platform.ts'

export type TextAlign = 'left' | 'center' | 'right'

export interface TextLabelOptions {
  x?: number
  y?: number
  size?: number
  color?: Color
  align?: TextAlign
  /** Quem desenha é o `ScreenUI` (frameEnd, espaço da tela), não o `onDraw`. */
  screenSpace?: boolean
}

/** Largura estimada de texto monoespaçado (mesma fonte do renderer). */
function estimateWidth(text: string, size: number): number {
  return text.length * size * 0.6
}

/** Texto na tela. Classe avulsa + Component: use `render` diretamente ou
 * `onDraw` quando plugado numa entity. As coordenadas são do espaço lógico. */
export class TextLabel extends Component {
  text: string
  x: number
  y: number
  size: number
  color: Color
  align: TextAlign
  screenSpace: boolean

  constructor(text: string, options: TextLabelOptions = {}) {
    super()
    this.text = text
    this.x = options.x ?? 0
    this.y = options.y ?? 0
    this.size = options.size ?? 16
    this.color = options.color ?? '#ffffff'
    this.align = options.align ?? 'left'
    this.screenSpace = options.screenSpace ?? false
  }

  render(renderer: Renderer): void {
    renderer.fillText(this.text, this.anchorX(), this.y, this.size, this.color)
  }

  private anchorX(): number {
    if (this.align === 'left') return this.x
    const w = estimateWidth(this.text, this.size)
    return this.align === 'center' ? this.x - w / 2 : this.x - w
  }

  override onDraw(): void {
    if (this.screenSpace) return
    const renderer = this.game.renderer
    if (renderer) this.render(renderer)
  }
}