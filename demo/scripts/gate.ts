import { Component } from '../../src/core/component.ts'
import { AABBCollider } from '../../src/core/physics.ts'
import { SceneFlags } from '../../src/core/flags.ts'

const CLOSED_COLOR = '#8b6f47'
const OPEN_COLOR = '#2ecc71'

/**
 * Portão: sólido enquanto a flag da cena estiver ausente/off; abre livre
 * quando on. A flag é tipicamente ligada por um Lever.
 */
export class Gate extends Component {
  readonly flag: string

  private flags: SceneFlags | null = null

  constructor(flag: string) {
    super()
    this.flag = flag
  }

  override onAttach(): void {
    const scene = this.entity.scene
    if (scene) this.flags = scene.findByType(SceneFlags)[0] ?? null
  }

  get open(): boolean {
    return this.flags?.get(this.flag) ?? false
  }

  override onUpdate(): void {
    const collider = this.entity.getComponent(AABBCollider)
    if (collider) collider.solid = !this.open
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    const collider = this.entity.getComponent(AABBCollider)
    if (!renderer || !collider) return
    const b = collider.getAABB()
    const color = this.open ? OPEN_COLOR : CLOSED_COLOR
    renderer.fillRect(b.x, b.y, b.width, b.height, color)
    renderer.fillRect(b.x + 3, b.y + 3, b.width - 6, b.height - 6, this.open ? '#27ae60' : '#6d5233')
    const bars = Math.max(1, Math.floor(b.height / 14))
    for (let i = 1; i < bars; i++) {
      const y = b.y + (b.height / bars) * i
      renderer.fillRect(b.x, y - 1, b.width, 2, color)
    }
  }
}