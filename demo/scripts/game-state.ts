import { Component } from '../../src/core/component.ts'
import type { Entity } from '../../src/core/entity.ts'
import { Vec2 } from '../../src/core/vec2.ts'

export type GamePhase = 'playing' | 'win' | 'gameover'

export class GameState extends Component {
  coins = 0
  lives = 3
  phase: GamePhase = 'playing'
  spawn = Vec2.ZERO
  invulnerable = 0
  /** Hook de efeito (juice): chamado sempre que o player sofre dano real. */
  onDamage: ((state: GameState) => void) | null = null

  private pendingRemove: Entity[] = []
  private unsubscribeFrameEnd: (() => void) | null = null

  override onAttach(): void {
    this.spawn = this.entity.position.clone()
    this.unsubscribeFrameEnd = this.game.events.on('frameEnd', () =>
      this.flush()
    )
  }

  override onUpdate(dt: number): void {
    if (this.invulnerable > 0) this.invulnerable -= dt
  }

  override onDestroy(): void {
    this.unsubscribeFrameEnd?.()
    this.unsubscribeFrameEnd = null
  }

  addCoin(amount = 1): void {
    if (this.phase !== 'playing') return
    this.coins += amount
  }

  damage(): void {
    if (this.phase !== 'playing' || this.invulnerable > 0) return
    this.lives -= 1
    if (this.lives <= 0) {
      this.lives = 0
      this.phase = 'gameover'
    } else {
      this.invulnerable = 1.2
    }
    this.onDamage?.(this)
  }

  win(): void {
    if (this.phase === 'playing') this.phase = 'win'
  }

  markForRemoval(entity: Entity): void {
    if (this.pendingRemove.indexOf(entity) === -1) {
      this.pendingRemove.push(entity)
    }
  }

  private flush(): void {
    this.pendingRemove.forEach((entity) => entity.destroy())
    this.pendingRemove = []
  }
}