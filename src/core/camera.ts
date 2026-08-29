import type { Entity } from './entity.ts'
import type { Renderer } from './platform.ts'
import { Vec2 } from './vec2.ts'

export interface CameraFollowOptions {
  offset?: Vec2
  smooth?: number
}

export class Camera2D {
  position = Vec2.ZERO
  rotation = 0
  zoom = 1
  screenWidth: number
  screenHeight: number
  /** Offset extra de renderização (ex.: tremores). Não afeta o follow. */
  readonly shakeOffset = Vec2.ZERO

  private target: Entity | null = null
  private targetOffset = Vec2.ZERO
  private smooth = 0

  constructor(screenWidth = 640, screenHeight = 480) {
    this.screenWidth = screenWidth
    this.screenHeight = screenHeight
  }

  follow(entity: Entity, options: CameraFollowOptions = {}): this {
    this.target = entity
    this.targetOffset = options.offset ?? Vec2.ZERO
    this.smooth = options.smooth ?? 0
    return this
  }

  setViewport(width: number, height: number): this {
    this.screenWidth = width
    this.screenHeight = height
    return this
  }

  clearFollow(): void {
    this.target = null
  }

  update(dt: number): void {
    if (!this.target) return
    const desired = this.target.position.add(this.targetOffset)
    if (this.smooth > 0) {
      const t = Math.min(1, this.smooth * dt * 60)
      this.position = this.position.lerp(desired, t)
    } else {
      this.position.set(desired.x, desired.y)
    }
  }

  apply(renderer: Renderer): void {
    renderer.pushTransform(
      Math.round(
        this.screenWidth / 2 - this.position.x - this.shakeOffset.x
      ),
      Math.round(
        this.screenHeight / 2 - this.position.y - this.shakeOffset.y
      ),
      -this.rotation,
      this.zoom,
      this.zoom
    )
  }

  pop(renderer: Renderer): void {
    renderer.popTransform()
  }
}