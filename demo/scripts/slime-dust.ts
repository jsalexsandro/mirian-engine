import { Component } from '../../src/core/component.ts'
import { ParticleEmitter } from '../../src/core/particle/emitter.ts'
import { AABBCollider, RigidBody } from '../../src/core/physics.ts'
import { GameState } from './game-state.ts'
import slimeJump from '../particles/slime-jump.mirian.ts'
import slimeLand from '../particles/slime-land.mirian.ts'

/**
 * Respingos do slime: salpicos ao decolar (jump) e pocca ao aterrissar (land).
 * As particulas vem de {@link ParticleDef} scripts (`demo/particles/*.mirian.ts`);
 * so a direcao/posicao da emissao e decidida aqui (acompanha a fisica do corpo).
 */
export class SlimeDust extends Component {
  readonly emitter: ParticleEmitter

  private body: RigidBody | null = null
  private collider: AABBCollider | null = null
  private state: GameState | null = null
  private wasGrounded = false

  constructor() {
    super()
    this.emitter = new ParticleEmitter(80)
  }

  override onAttach(): void {
    this.body = this.entity.getComponent(RigidBody)
    this.collider = this.entity.getComponent(AABBCollider)
    const scene = this.entity.scene
    if (scene) this.state = scene.findByType(GameState)[0] ?? null
    this.wasGrounded = this.body?.onGround ?? false
  }

  override onUpdate(dt: number): void {
    const state = this.state
    if (state && state.phase !== 'playing') return
    this.emitter.update(dt)
    const body = this.body
    const collider = this.collider
    if (!body || !collider) return
    const grounded = body.onGround
    const box = collider.getAABB()
    const feetX = this.entity.position.x
    const feetY = box.bottom
    if (grounded && !this.wasGrounded) {
      this.emitter.emitDef(feetX, feetY, slimeLand)
    } else if (!grounded && this.wasGrounded) {
      this.emitter.emitDef(feetX, feetY, slimeJump)
    }
    this.wasGrounded = grounded
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    this.emitter.draw(renderer)
  }
}