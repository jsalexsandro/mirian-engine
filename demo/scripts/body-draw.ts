import { Component } from '../../src/core/component.ts'
import { AABBCollider } from '../../src/core/physics.ts'

export class BodyDraw extends Component {
  readonly color: string

  constructor(color: string) {
    super()
    this.color = color
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    const box = this.entity.getComponent(AABBCollider)
    if (!box) return
    const b = box.getAABB()
    renderer.fillRect(b.x, b.y, b.width, b.height, this.color)
  }
}