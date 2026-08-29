import { Vec2 } from './vec2.ts'

export type EasingFn = (t: number) => number

export const Easings = {
  linear: (t: number): number => t,
  easeInQuad: (t: number): number => t * t,
  easeOutQuad: (t: number): number => 1 - (1 - t) * (1 - t),
  easeInOutQuad: (t: number): number =>
    t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  easeInCubic: (t: number): number => t * t * t,
  easeOutCubic: (t: number): number => 1 - Math.pow(1 - t, 3),
  easeOutBack: (t: number): number => {
    const c1 = 1.70158
    const c3 = c1 + 1
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
  },
  easeOutBounce: (t: number): number => {
    const n1 = 7.5625
    const d1 = 2.75
    if (t < 1 / d1) return n1 * t * t
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375
    return n1 * (t -= 2.625 / d1) * t + 0.984375
  },
} as const

export interface TweenOptions {
  easing?: EasingFn
  /** Recomeça do valor inicial ao terminar. */
  loop?: boolean
  /** Vai e volta (ida e volta por ciclo). */
  yoyo?: boolean
}

/** Tween avulso de número (primitiva): use `update(dt)` por frame e leia `value`. */
export class Tween {
  readonly from: number
  readonly to: number
  readonly duration: number
  easing: EasingFn
  loop: boolean
  yoyo: boolean

  private elapsed = 0
  private forward = 1

  constructor(
    from: number,
    to: number,
    duration: number,
    options: TweenOptions = {}
  ) {
    if (duration <= 0) {
      throw new Error('Tween: duration deve ser > 0')
    }
    this.from = from
    this.to = to
    this.duration = duration
    this.easing = options.easing ?? Easings.linear
    this.loop = options.loop ?? false
    this.yoyo = options.yoyo ?? false
  }

  /** Progresso bruto (0..1, sem easing); com yoyo inverte na volta. */
  get progress(): number {
    const p = Math.min(1, this.elapsed / this.duration)
    return this.yoyo && this.forward < 0 ? 1 - p : p
  }

  /** Progresso com easing aplicado. */
  get t(): number {
    return this.easing(this.progress)
  }

  get value(): number {
    return this.from + (this.to - this.from) * this.t
  }

  get done(): boolean {
    return this.elapsed >= this.duration && !(this.loop || this.yoyo)
  }

  update(dt: number): this {
    this.elapsed += Math.max(0, dt)
    if (this.elapsed < this.duration) return this
    if (this.loop || this.yoyo) {
      this.elapsed = 0
      if (this.yoyo) this.forward *= -1
      return this
    }
    return this
  }

  reset(): this {
    this.elapsed = 0
    this.forward = 1
    return this
  }
}

/** Tween de `Vec2`: `value` devolve um `Vec2` reutilizável atualizado. */
export class TweenVec {
  readonly from: Vec2
  readonly to: Vec2
  readonly duration: number
  easing: EasingFn
  loop: boolean
  yoyo: boolean

  private elapsed = 0
  private forward = 1
  private out = Vec2.ZERO

  constructor(
    from: Vec2,
    to: Vec2,
    duration: number,
    options: TweenOptions = {}
  ) {
    if (duration <= 0) {
      throw new Error('TweenVec: duration deve ser > 0')
    }
    this.from = from.clone()
    this.to = to.clone()
    this.duration = duration
    this.easing = options.easing ?? Easings.linear
    this.loop = options.loop ?? false
    this.yoyo = options.yoyo ?? false
  }

  get progress(): number {
    const p = Math.min(1, this.elapsed / this.duration)
    return this.yoyo && this.forward < 0 ? 1 - p : p
  }

  get value(): Vec2 {
    const t = this.easing(this.progress)
    return this.out.set(
      this.from.x + (this.to.x - this.from.x) * t,
      this.from.y + (this.to.y - this.from.y) * t
    )
  }

  get done(): boolean {
    return this.elapsed >= this.duration && !(this.loop || this.yoyo)
  }

  update(dt: number): this {
    this.elapsed += Math.max(0, dt)
    if (this.elapsed < this.duration) return this
    if (this.loop || this.yoyo) {
      this.elapsed = 0
      if (this.yoyo) this.forward *= -1
      return this
    }
    return this
  }

  reset(): this {
    this.elapsed = 0
    this.forward = 1
    return this
  }
}