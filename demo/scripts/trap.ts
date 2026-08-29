import { Component } from '../../src/core/component.ts'
import { AABBCollider } from '../../src/core/physics.ts'
import { TriggerZone } from '../../src/core/trigger-zone.ts'
import { GameState } from './game-state.ts'

const PIT_COLOR = '#2c3e50'
const SPIKE_COLOR = '#c0392b'

export interface TrapPistonOptions {
  /** Quanto tempo os espinhos ficam ativos após disparar. */
  duration?: number
}

/**
 * Pistão de armadilha: ao pisar na zona (TriggerZone na mesma entity),
 * espinhos sobem por um tempo e causam dano por overlap. Exige flag de
 * re-arme — a zona com cooldown redipara sempre que se re-entra.
 */
export class TrapPiston extends Component {
  readonly duration: number
  active = false

  private t = 0
  private zone: TriggerZone | null = null
  private stateComp: GameState | null = null

  constructor(options: TrapPistonOptions = {}) {
    super()
    this.duration = options.duration ?? 0.8
  }

  override onAttach(): void {
    const scene = this.entity.scene
    if (!scene) return
    this.zone = this.entity.getComponent(TriggerZone)
    this.stateComp = scene.findByType(GameState)[0] ?? null
    if (!this.zone) return
    this.zone.onEnter = (): void => {
      this.active = true
      this.t = this.duration
    }
  }

  override onUpdate(dt: number): void {
    if (!this.active) return
    this.t -= dt
    const scene = this.entity.scene
    const player = scene?.findByName('player') ?? null
    const mine = this.entity.getComponent(AABBCollider)
    if (player && mine) {
      const theirs = player.getComponent(AABBCollider)
      if (theirs && mine.getAABB().overlaps(theirs.getAABB())) {
        this.stateComp?.damage()
      }
    }
    if (this.t <= 0) this.active = false
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    const collider = this.entity.getComponent(AABBCollider)
    if (!renderer || !collider) return
    const b = collider.getAABB()
    renderer.fillRect(b.x, b.y + 4, b.width, b.height - 4, PIT_COLOR)
    if (!this.active) return
    const cols = Math.max(2, Math.floor(b.width / 6))
    const step = b.width / cols
    for (let i = 0; i < cols; i++) {
      const cx = b.x + i * step + step / 2
      renderer.fillRect(cx - 2, b.y - 12, 4, 16, SPIKE_COLOR)
    }
  }
}