import { Component } from '../../src/core/component.ts'
import type { Renderer } from '../../src/core/platform.ts'

export interface ScreenWidget {
  render(renderer: Renderer): void
}

/**
 * Desenha widgets de UI no espaço da tela: no `frameEnd` (após o
 * `camera.pop`), mesma convenção do HUD/DialogBox. Widgets com o
 * `screenSpace: true` não desenham no `onDraw` (mundo) — só aqui.
 * Plugue um único `ScreenUI` na entity `ui` e registre os widgets.
 */
export class ScreenUI extends Component {
  private readonly widgets: ScreenWidget[] = []
  private unsubscribe: (() => void) | null = null

  add<T extends ScreenWidget>(widget: T): this {
    this.widgets.push(widget)
    return this
  }

  override onAttach(): void {
    this.unsubscribe = this.game.events.on('frameEnd', () => {
      const renderer = this.game.renderer
      if (!renderer) return
      for (const widget of this.widgets) widget.render(renderer)
    })
  }

  override onDestroy(): void {
    this.unsubscribe?.()
    this.unsubscribe = null
  }
}