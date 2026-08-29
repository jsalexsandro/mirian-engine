import { Component } from '../../src/core/component.ts'
import { SceneFlags } from '../../src/core/flags.ts'
import { TriggerZone } from '../../src/core/trigger-zone.ts'
import type { Scene } from '../../src/core/scene.ts'

/**
 * Alavanca: alterna uma flag de cena ao ser acionada (disparada por um
 * TriggerZone plugado na mesma entity). Demo de triggers + flags.
 */
export class Lever extends Component {
  readonly flag: string
  on = false

  private zone: TriggerZone | null = null
  private flags: SceneFlags | null = null

  constructor(flag: string) {
    super()
    this.flag = flag
  }

  static flags(scene: Scene | null): SceneFlags | null {
    if (!scene) return null
    return scene.findByType(SceneFlags)[0] ?? null
  }

  override onAttach(): void {
    this.zone = this.entity.getComponent(TriggerZone)
    this.flags = Lever.flags(this.entity.scene ?? null)
    if (!this.zone) return
    this.zone.onEnter = (): void => {
      this.toggle()
    }
  }

  toggle(): void {
    this.on = !this.on
    this.flags?.set(this.flag, this.on)
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    const p = this.entity.position
    renderer.fillRect(p.x - 9, p.y + 6, 18, 6, '#2c3e50')
    renderer.fillRect(p.x - 6, p.y - 8, 12, 16, '#34495e')
    renderer.fillRect(p.x - 5, p.y - 18, 10, 10, this.on ? '#2ecc71' : '#95a5a6')
    renderer.fillRect(p.x - 2, p.y - 14, 4, 6, '#ecf0f1')
  }
}