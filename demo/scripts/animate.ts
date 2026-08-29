import { Animation } from '../../src/core/animation.ts'
import { Component } from '../../src/core/component.ts'
import type { SpriteSheet } from '../../src/platform/browser/sprite-sheet.ts'

export interface AnimatedSpriteOptions {
  fps?: number
  loop?: boolean
  scale?: number
}

export class AnimatedSprite extends Component {
  readonly sheet: SpriteSheet
  readonly animation: Animation
  readonly width: number
  readonly height: number

  constructor(sheet: SpriteSheet, options: AnimatedSpriteOptions = {}) {
    super()
    this.sheet = sheet
    this.animation = new Animation(sheet.frameCount, {
      fps: options.fps,
      loop: options.loop,
    })
    const scale = options.scale ?? 1
    this.width = sheet.frameWidth * scale
    this.height = sheet.frameHeight * scale
  }

  override onUpdate(dt: number): void {
    this.animation.update(dt)
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    const p = this.entity.position
    renderer.drawSprite(
      this.sheet,
      p.x - this.width / 2,
      p.y - this.height / 2,
      this.width,
      this.height,
      this.animation.index
    )
  }
}