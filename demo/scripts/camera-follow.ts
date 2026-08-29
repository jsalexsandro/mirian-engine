import { Component } from '../../src/core/component.ts'
import type { Camera2D } from '../../src/core/camera.ts'
import { Vec2 } from '../../src/core/vec2.ts'

export class CameraFollow extends Component {
  readonly camera: Camera2D
  readonly offset: Vec2
  readonly smooth: number

  constructor(camera: Camera2D, offset = Vec2.ZERO, smooth = 0.12) {
    super()
    this.camera = camera
    this.offset = offset
    this.smooth = smooth
  }

  override onAttach(): void {
    this.camera.follow(this.entity, {
      offset: this.offset,
      smooth: this.smooth,
    })
  }

  override onUpdate(dt: number): void {
    this.camera.update(dt)
  }
}