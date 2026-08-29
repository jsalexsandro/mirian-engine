import { Component } from '../../src/core/component.ts'
import { SpriteAnimator } from '../../src/core/sprite/sprite-animator.ts'
import { AABBCollider, RigidBody } from '../../src/core/physics.ts'
import type { PixelSpriteSheet } from '../../src/platform/browser/pixel-sprite.ts'
import { GameState } from './game-state.ts'
import { PlayerController } from './player-controller.ts'

export class PlayerDraw extends Component {
  readonly color: string
  visible = true

  private gameState: GameState | null = null
  private readonly sheet: PixelSpriteSheet | null
  private readonly animator: SpriteAnimator | null

  constructor(color: string, sheet: PixelSpriteSheet | null = null) {
    super()
    this.color = color
    this.sheet = sheet
    this.animator = sheet ? new SpriteAnimator(sheet.sprite) : null
  }

  override onAttach(): void {
    const scene = this.entity.scene
    if (!scene) return
    this.gameState = scene.findByType(GameState)[0] ?? null
  }

  override onUpdate(dt: number): void {
    this.animator?.update(dt)
    this.driveAnimation()
    const state = this.gameState
    this.visible =
      !state ||
      state.invulnerable <= 0 ||
      Math.floor(state.invulnerable * 12) % 2 === 0
  }

  private driveAnimation(): void {
    const animator = this.animator
    if (!animator) return
    const body = this.entity.getComponent(RigidBody)
    if (!body) return
    if (!body.onGround) {
      animator.play(body.velocity.y < 0 ? 'jump' : 'fall')
      return
    }
    const input = this.game.input
    const moving =
      !!input &&
      (input.isDown('a') ||
        input.isDown('ArrowLeft') ||
        input.isDown('d') ||
        input.isDown('ArrowRight'))
    animator.play(moving ? 'run' : 'idle')
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    const box = this.entity.getComponent(AABBCollider)
    if (!renderer || !box || !this.visible) return
    const b = box.getAABB()
    if (this.sheet && this.animator) {
      const facing = this.entity.getComponent(PlayerController)?.facing ?? 1
      this.sheet.draw(
        renderer,
        b.x,
        b.y,
        b.width,
        b.height,
        this.animator.frame,
        facing < 0
      )
    } else {
      renderer.fillRect(b.x, b.y, b.width, b.height, this.color)
    }
  }
}