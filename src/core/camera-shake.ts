import { Component } from './component.ts'
import type { Camera2D } from './camera.ts'
import { Vec2 } from './vec2.ts'

export interface CameraShakeOptions {
  /** Intensidade máxima do deslocamento (px). */
  power?: number
  /** Duração padrão do tremor (s). */
  duration?: number
  /** Fonte de aleatoriedade (injetável nos testes). */
  random?: () => number
}

/** Tremor de câmera: injeta um offset de renderização decadente no `Camera2D`.
 *  Component avulso — plugue na mesma entity que seguirá a câmera. */
export class CameraShake extends Component {
  readonly camera: Camera2D
  readonly power: number
  readonly duration: number

  private readonly random: () => number
  private remaining = 0
  private intensity = 0
  private readonly offset = new Vec2()

  constructor(camera: Camera2D, options: CameraShakeOptions = {}) {
    super()
    this.camera = camera
    this.power = options.power ?? 10
    this.duration = options.duration ?? 0.3
    this.random = options.random ?? Math.random
  }

  get trauma(): number {
    return this.remaining
  }

  poke(power = this.power, duration = this.duration): void {
    this.intensity = Math.max(0, power)
    this.remaining = Math.max(this.remaining, duration)
  }

  override onUpdate(dt: number): void {
    const camera = this.camera
    if (this.remaining <= 0) {
      this.offset.set(0, 0)
      camera.shakeOffset.set(0, 0)
      return
    }
    this.remaining -= dt
    if (this.remaining <= 0) {
      this.remaining = 0
      this.offset.set(0, 0)
      camera.shakeOffset.set(0, 0)
      return
    }
    const amp =
      this.intensity * Math.max(0, this.remaining / this.duration)
    this.offset.set(
      (this.random() * 2 - 1) * amp,
      (this.random() * 2 - 1) * amp
    )
    camera.shakeOffset.set(this.offset.x, this.offset.y)
  }
}