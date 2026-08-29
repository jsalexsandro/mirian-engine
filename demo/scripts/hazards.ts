import { Component } from '../../src/core/component.ts'
import { AABBCollider } from '../../src/core/physics.ts'
import { GameState } from './game-state.ts'

const PLAYER_NAME = 'player'

export class Hazard extends Component {
  override onUpdate(): void {
    const scene = this.entity.scene
    if (!scene) return
    const player = scene.findByName(PLAYER_NAME)
    if (!player) return
    const mine = this.entity.getComponent(AABBCollider)
    const theirs = player.getComponent(AABBCollider)
    if (!mine || !theirs) return
    if (!mine.getAABB().overlaps(theirs.getAABB())) return
    const state = scene.findByType(GameState)[0] ?? null
    state?.damage()
  }
}

export class SpikeDraw extends Component {
  readonly color: string

  constructor(color = '#e74c3c') {
    super()
    this.color = color
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    const box = this.entity.getComponent(AABBCollider)
    if (!renderer || !box) return
    const b = box.getAABB()
    const cols = Math.max(2, Math.floor(b.width / 8))
    const step = b.width / cols
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < 3; j++) {
        const w = step - j * (step / 3)
        if (w <= 0) continue
        renderer.fillRect(
          b.x + i * step + (step - w) / 2,
          b.y + b.height - (b.height / 3) * (j + 1),
          w,
          b.height / 3,
          this.color
        )
      }
    }
  }
}