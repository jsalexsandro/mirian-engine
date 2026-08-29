import { AABB } from './aabb.ts'
import { Component } from './component.ts'
import type { Scene } from './scene.ts'
import { Vec2 } from './vec2.ts'

export class AABBCollider extends Component {
  readonly width: number
  readonly height: number
  readonly offset: Vec2
  readonly oneWay: boolean
  readonly solid: boolean

  constructor(
    width = 32,
    height = 32,
    offset = Vec2.ZERO,
    oneWay = false,
    solid = true
  ) {
    super()
    this.width = width
    this.height = height
    this.offset = offset
    this.oneWay = oneWay
    this.solid = solid
  }

  getAABB(): AABB {
    const p = this.entity.position
    return new AABB(
      p.x + this.offset.x - this.width / 2,
      p.y + this.offset.y - this.height / 2,
      this.width,
      this.height
    )
  }
}

export interface RigidBodyOptions {
  gravityScale?: number
  maxFallSpeed?: number
  fixed?: boolean
}

export class RigidBody extends Component {
  velocity = Vec2.ZERO
  readonly gravityScale: number
  readonly maxFallSpeed: number
  readonly fixed: boolean
  onGround = false
  onCeiling = false
  onWallLeft = false
  onWallRight = false

  constructor(options: RigidBodyOptions = {}) {
    super()
    this.gravityScale = options.gravityScale ?? 1
    this.maxFallSpeed = options.maxFallSpeed ?? 900
    this.fixed = options.fixed ?? false
  }

  applyImpulse(x: number, y: number): this {
    this.velocity.x += x
    this.velocity.y += y
    return this
  }

  setVelocity(x: number, y: number): this {
    this.velocity.set(x, y)
    return this
  }
}

export interface PhysicsWorldOptions {
  gravity?: Vec2
}

export class PhysicsWorld extends Component {
  readonly gravity: Vec2

  constructor(options: PhysicsWorldOptions = {}) {
    super()
    this.gravity = options.gravity ?? new Vec2(0, 980)
  }

  override onUpdate(dt: number): void {
    const scene = this.entity.scene
    if (!scene) return
    const statics = PhysicsWorld.solidsOf(scene)
    const bodies = scene.findByType(RigidBody)
    for (const body of bodies) this.stepBody(body, dt, statics)
  }

  /** Coliders solidos que nao pertencem a corpos rigidos (obstaculos estaticos). */
  static solidsOf(scene: Scene): AABBCollider[] {
    return scene.findByType(AABBCollider).filter(
      (c) => c.solid && c.entity.getComponent(RigidBody) === null
    )
  }

  private stepBody(
    body: RigidBody,
    dt: number,
    statics: AABBCollider[]
  ): void {
    body.onGround = false
    body.onCeiling = false
    body.onWallLeft = false
    body.onWallRight = false
    if (body.fixed) return

    body.velocity.y += this.gravity.y * body.gravityScale * dt
    if (body.velocity.y > body.maxFallSpeed) {
      body.velocity.y = body.maxFallSpeed
    }

    const collider = body.entity.getComponent(AABBCollider)
    const pos = body.entity.position
    if (!collider) {
      pos.x += body.velocity.x * dt
      pos.y += body.velocity.y * dt
      return
    }

    pos.x += body.velocity.x * dt
    let box = collider.getAABB()
    for (const s of statics) {
      if (s.oneWay) continue
      const other = s.getAABB()
      if (!box.overlaps(other)) continue
      if (body.velocity.x > 0) {
        pos.x = other.x - collider.offset.x - collider.width / 2
        body.onWallRight = true
      } else if (body.velocity.x < 0) {
        pos.x = other.right - collider.offset.x + collider.width / 2
        body.onWallLeft = true
      } else {
        const push = other.penetration(box)
        if (Math.abs(push.x) <= Math.abs(push.y) && push.x !== 0) pos.x += push.x
        else pos.y += push.y
      }
      box = collider.getAABB()
    }

    const feetPrev = collider.getAABB().bottom
    pos.y += body.velocity.y * dt
    box = collider.getAABB()
    for (const s of statics) {
      const other = s.getAABB()
      if (!box.overlaps(other)) continue
      if (body.velocity.y > 0) {
        if (s.oneWay) {
          const margin = Math.max(4, Math.abs(body.velocity.y * dt)) + 1
          if (feetPrev > other.y + margin) continue
        }
        pos.y = other.y - collider.offset.y - collider.height / 2
        body.onGround = true
        body.velocity.y = 0
      } else if (body.velocity.y < 0) {
        if (s.oneWay) continue
        pos.y = other.bottom - collider.offset.y + collider.height / 2
        body.onCeiling = true
        body.velocity.y = 0
      } else {
        const push = other.penetration(box)
        if (Math.abs(push.y) <= Math.abs(push.x) && push.y !== 0) pos.y += push.y
        else pos.x += push.x
      }
      box = collider.getAABB()
    }
  }
}