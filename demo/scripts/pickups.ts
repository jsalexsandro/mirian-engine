import { Component } from '../../src/core/component.ts'
import { AABBCollider } from '../../src/core/physics.ts'
import type { Scene } from '../../src/core/scene.ts'
import { GameState } from './game-state.ts'

const PLAYER_NAME = 'player'

function gameStateOf(scene: Scene): GameState | null {
  return scene.findByType(GameState)[0] ?? null
}

export class CoinPickup extends Component {
  override onUpdate(): void {
    const scene = this.entity.scene
    if (!scene) return
    const mine = this.entity.getComponent(AABBCollider)
    const theirs = scene.findByName(PLAYER_NAME)?.getComponent(AABBCollider) ?? null
    const state = gameStateOf(scene)
    if (!mine || !theirs || !state) return
    if (!mine.getAABB().overlaps(theirs.getAABB())) return
    state.addCoin()
    state.markForRemoval(this.entity)
  }
}

export class CheckpointMarker extends Component {
  readonly color: string
  readonly flagColorActive = '#2ecc71'

  private active = false

  constructor(color = '#95a5a6') {
    super()
    this.color = color
  }

  override onUpdate(): void {
    const scene = this.entity.scene
    if (!scene) return
    const mine = this.entity.getComponent(AABBCollider)
    const theirs = scene.findByName(PLAYER_NAME)?.getComponent(AABBCollider) ?? null
    const state = gameStateOf(scene)
    if (!mine || !theirs || !state) return
    if (!mine.getAABB().overlaps(theirs.getAABB())) return
    this.active = true
    state.spawn.set(this.entity.position.x, this.entity.position.y - 32)
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    const p = this.entity.position
    const poleColor = this.active ? this.flagColorActive : this.color
    renderer.fillRect(p.x, p.y - 34, 3, 34, poleColor)
    renderer.fillRect(p.x + 3, p.y - 34, 14, 10, poleColor)
    renderer.fillRect(p.x + 3, p.y - 22, 14, 3, poleColor)
  }
}

export class Goal extends Component {
  readonly color: string

  constructor(color = '#f39c12') {
    super()
    this.color = color
  }

  override onUpdate(): void {
    const scene = this.entity.scene
    if (!scene) return
    const mine = this.entity.getComponent(AABBCollider)
    const theirs = scene.findByName(PLAYER_NAME)?.getComponent(AABBCollider) ?? null
    const state = gameStateOf(scene)
    if (!mine || !theirs || !state) return
    if (!mine.getAABB().overlaps(theirs.getAABB())) return
    state.win()
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    const p = this.entity.position
    renderer.fillRect(p.x, p.y - 52, 4, 52, this.color)
    renderer.fillRect(p.x + 4, p.y - 52, 22, 16, this.color)
    renderer.fillRect(p.x + 4, p.y - 34, 22, 4, this.color)
    renderer.fillRect(p.x, p.y, 40, 6, this.color)
  }
}