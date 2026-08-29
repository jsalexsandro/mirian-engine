import { Component } from '../../src/core/component.ts'
import { SpriteAnimator } from '../../src/core/sprite/sprite-animator.ts'
import { AABBCollider, RigidBody } from '../../src/core/physics.ts'
import type { PixelSpriteSheet } from '../../src/platform/browser/pixel-sprite.ts'

/**
 * Desenha o slime: sprite-script quando disponivel, senao um bloco colorido
 * (headless). Aplica squash/stretch procedural: estica ao subir, espreme ao
 * aterrissar, e a animacao `idle` da a respiracao por baixo.
 */
export class SlimeDraw extends Component {
  readonly color: string

  private readonly sheet: PixelSpriteSheet | null
  private readonly animator: SpriteAnimator | null
  private squash = 1
  private landTimer = 0
  private wasGrounded = false

  constructor(color: string, sheet: PixelSpriteSheet | null = null) {
    super()
    this.color = color
    this.sheet = sheet
    this.animator = sheet ? new SpriteAnimator(sheet.sprite) : null
  }

  override onUpdate(dt: number): void {
    this.animator?.update(dt)
    this.animator?.play('idle')
    const body = this.entity.getComponent(RigidBody)
    if (!body) return
    if (this.landTimer > 0) this.landTimer -= dt

    const landed = body.onGround && !this.wasGrounded
    if (landed) this.landTimer = 0.14
    this.wasGrounded = body.onGround

    let target = 1
    if (!body.onGround) {
      target = body.velocity.y < 0 ? 1.12 : 0.96
    } else if (this.landTimer > 0) {
      target = 0.8
    }
    this.squash += (target - this.squash) * Math.min(1, dt * 10)
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    const box = this.entity.getComponent(AABBCollider)
    if (!renderer || !box) return
    const b = box.getAABB()
    const scaleY = this.squash
    const scaleX = 2 - scaleY
    const w = b.width * scaleX
    const h = b.height * scaleY
    const x = b.x + (b.width - w) / 2
    const y = b.y + (b.height - h)
    if (this.sheet && this.animator) {
      this.sheet.draw(renderer, x, y, w, h, this.animator.frame)
    } else {
      renderer.fillRect(x, y, w, h, this.color)
    }
  }
}