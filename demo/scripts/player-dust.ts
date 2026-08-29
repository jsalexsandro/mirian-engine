import { Component } from '../../src/core/component.ts'
import { ParticleEmitter } from '../../src/core/particle/emitter.ts'
import { AABBCollider, RigidBody } from '../../src/core/physics.ts'
import { GameState } from './game-state.ts'
import dustRun from '../particles/dust-run.mirian.ts'
import dustJump from '../particles/dust-jump.mirian.ts'
import dustLand from '../particles/dust-land.mirian.ts'

export interface PlayerDustOptions {
  /** Intervalo entre as volutas enquanto anda (segundos). */
  rate?: number
}

/**
 * Poeira dos pés: voluta enquanto anda, descarga ao saltar e ao aterrissar.
 * As partículas vêm de {@link ParticleDef} scripts (`demo/particles/*.mirian.ts`);
 * só a direção/posição da emissão é decidida aqui.
 */
export class PlayerDust extends Component {
  readonly emitter: ParticleEmitter
  readonly rate: number

  private body: RigidBody | null = null
  private collider: AABBCollider | null = null
  private state: GameState | null = null
  private wasGrounded = false
  private stepTimer = 0

  constructor(options: PlayerDustOptions = {}) {
    super()
    this.rate = options.rate ?? 0.12
    this.emitter = new ParticleEmitter(120)
  }

  override onAttach(): void {
    this.body = this.entity.getComponent(RigidBody)
    this.collider = this.entity.getComponent(AABBCollider)
    const scene = this.entity.scene
    if (scene) {
      const state = scene.findByType(GameState)[0]
      this.state = state ?? null
    }
    this.wasGrounded = this.body?.onGround ?? false
  }

  override onUpdate(dt: number): void {
    const state = this.state
    if (state && state.phase !== 'playing') return
    this.emitter.update(dt)
    this.stepTimer += dt
    const body = this.body
    if (body && this.collider) this.spawn(body)
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    this.emitter.draw(renderer)
  }

  private spawn(body: RigidBody): void {
    const collider = this.collider
    if (!collider) return

    const grounded = body.onGround
    const landed = grounded && !this.wasGrounded
    this.wasGrounded = grounded
    if (!grounded) return

    const box = collider.getAABB()
    const feetX = this.entity.position.x
    const feetY = box.bottom

    if (landed) {
      this.emitter.emitDef(feetX, feetY, dustLand)
      return
    }

    if (body.velocity.y < -120) {
      this.emitter.emitDef(feetX, feetY, dustJump)
      return
    }

    if (Math.abs(body.velocity.x) <= 24) return

    while (this.stepTimer >= this.rate) {
      this.stepTimer -= this.rate
      const back = body.velocity.x > 0 ? -1 : 1
      this.emitter.emitDef(feetX - back * 10, feetY, dustRun, {
        mirror: back > 0,
      })
    }
  }
}