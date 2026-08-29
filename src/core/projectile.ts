import { Component } from './component.ts'
import { AABBCollider, RigidBody } from './physics.ts'
import { Vec2 } from './vec2.ts'
import type { Entity } from './entity.ts'

export interface ProjectileOptions {
  /** Velocidade do projétil em px/s. */
  velocity?: Vec2
  /** Segundos até expirar sozinho. */
  lifetime?: number
  /** Quem disparou — nunca é atingido pelo próprio projétil. */
  owner?: Entity | null
  /** Filtro de alvo. Default: corpos com `RigidBody`. */
  hit?: (target: Entity) => boolean
  /** Chamado ao acertar um alvo aprovado pelo filtro. */
  onHit?: ((target: Entity) => void) | null
  /** Chamado quando expira sem acertar ninguém. */
  onExpire?: (() => void) | null
}

/**
 * Projétil avulso: anda pela própria `velocity` (não usa física), acerta o
 * primeiro alvo que passar no filtro `hit`, respeita o `owner` e expira em
 * `lifetime`. A remoção é agendada para o `frameEnd` (seguro durante update).
 */
export class Projectile extends Component {
  readonly velocity: Vec2
  readonly lifetime: number
  readonly owner: Entity | null
  readonly hit: (target: Entity) => boolean

  onHit: ((target: Entity) => void) | null
  onExpire: (() => void) | null

  private living: number
  private pendingDestroy = false
  private unsubscribe: (() => void) | null = null

  constructor(options: ProjectileOptions = {}) {
    super()
    this.velocity = options.velocity ?? new Vec2(0, 0)
    this.lifetime = options.lifetime ?? 2
    this.owner = options.owner ?? null
    this.hit = options.hit ?? ((target) => target.getComponent(RigidBody) !== null)
    this.onHit = options.onHit ?? null
    this.onExpire = options.onExpire ?? null
    this.living = this.lifetime
  }

  override onAttach(): void {
    this.unsubscribe = this.game.events.on('frameEnd', () => {
      if (this.pendingDestroy) this.entity.destroy()
    })
  }

  override onUpdate(dt: number): void {
    if (this.pendingDestroy) return
    const p = this.entity.position
    p.x += this.velocity.x * dt
    p.y += this.velocity.y * dt

    this.living -= dt
    if (this.living <= 0) {
      this.living = 0
      this.onExpire?.()
      this.pendingDestroy = true
      return
    }

    const scene = this.entity.scene
    if (!scene) return
    const mine = this.entity.getComponent(AABBCollider)
    if (!mine) return
    const box = mine.getAABB()
    for (const target of scene.entities) {
      if (target === this.entity || target === this.owner) continue
      if (!this.hit(target)) continue
      const theirs = target.getComponent(AABBCollider)
      if (!theirs) continue
      if (!box.overlaps(theirs.getAABB())) continue
      this.onHit?.(target)
      this.pendingDestroy = true
      return
    }
  }

  override onDestroy(): void {
    this.unsubscribe?.()
    this.unsubscribe = null
  }
}