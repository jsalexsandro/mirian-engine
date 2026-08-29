import { Component } from './component.ts'
import { AABBCollider, RigidBody } from './physics.ts'
import { AABB } from './aabb.ts'
import type { Entity } from './entity.ts'

export interface TriggerZoneOptions {
  /** Área da zona (centralizada na entity). Default: 64x64. */
  width?: number
  height?: number
  /** Filtro de quem dispara. Default: corpos com `RigidBody`. */
  match?: (entity: Entity) => boolean
  /** Dispara apenas uma vez na vida da zona. */
  once?: boolean
  /** Segundos entre re-disparos (0 = toda entrada nova). */
  cooldown?: number
}

/**
 * Zona de trigger por overlap: chama `onEnter` quando um corpo entra e
 * `onExit` quando sai. Primitiva avulsa + Component (overlap = AABB).
 * A lógica de mundo (portas, armadilhas) é do dev via callbacks/flags.
 */
export class TriggerZone extends Component {
  readonly width: number
  readonly height: number
  readonly once: boolean
  readonly cooldown: number
  readonly match: (entity: Entity) => boolean

  onEnter: ((entity: Entity) => void) | null = null
  onExit: ((entity: Entity) => void) | null = null

  private inside = new Set<number>()
  private cooldownLeft = 0
  private fired = false

  constructor(options: TriggerZoneOptions = {}) {
    super()
    this.width = options.width ?? 64
    this.height = options.height ?? 64
    this.once = options.once ?? false
    this.cooldown = options.cooldown ?? 0
    this.match =
      options.match ?? ((entity) => entity.getComponent(RigidBody) !== null)
  }

  get zone(): AABB {
    const p = this.entity.position
    return new AABB(
      p.x - this.width / 2,
      p.y - this.height / 2,
      this.width,
      this.height
    )
  }

  isInside(entity: Entity): boolean {
    return this.inside.has(entity.id)
  }

  override onUpdate(dt: number): void {
    if (this.once && this.fired) return
    this.cooldownLeft = Math.max(0, this.cooldownLeft - dt)
    const scene = this.entity.scene
    if (!scene) return
    const zone = this.zone
    for (const entity of scene.entities) {
      if (entity === this.entity) continue
      if (!this.match(entity)) continue
      const collider = entity.getComponent(AABBCollider)
      if (!collider) continue
      const overlapping = zone.overlaps(collider.getAABB())
      if (overlapping && !this.inside.has(entity.id)) {
        this.inside.add(entity.id)
        if (this.cooldownLeft <= 0) {
          this.cooldownLeft = this.cooldown
          this.onEnter?.(entity)
          if (this.once) {
            this.fired = true
            return
          }
        }
      } else if (!overlapping && this.inside.has(entity.id)) {
        this.inside.delete(entity.id)
        this.onExit?.(entity)
      }
    }
  }
}