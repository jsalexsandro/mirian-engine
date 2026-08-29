import type { Clock } from './platform.ts'

export type FrameCallback = (dt: number, time: number) => void

export interface GameLoopOptions {
  clock: Clock
  update: FrameCallback
  draw?: FrameCallback | null
  maxDeltaTime?: number
}

const DEFAULT_MAX_DELTA = 100

export class GameLoop {
  readonly maxDeltaTime: number
  /** Escala de tempo do mundo (1 = normal; 0.5 = meio-rápido). */
  timeScale = 1

  private clock: Clock
  private update: FrameCallback
  private draw: FrameCallback | null

  private frameCount = 0
  private elapsed = 0
  private lastDelta = 0
  private freezeLeft = 0

  private running = false
  private timer: number | null = null

  constructor(options: GameLoopOptions) {
    this.clock = options.clock
    this.update = options.update
    this.draw = options.draw ?? null
    this.maxDeltaTime = options.maxDeltaTime ?? DEFAULT_MAX_DELTA
  }

  get frame(): number {
    return this.frameCount
  }

  get time(): number {
    return this.elapsed
  }

  get dt(): number {
    return this.lastDelta
  }

  /** Congela o mundo (hitstop) por `seconds` de tempo real. O desenho
   *  continua rodando a cada frame com `dt = 0`. */
  freeze(seconds: number): void {
    if (seconds > 0) this.freezeLeft = Math.max(this.freezeLeft, seconds)
  }

  tick(): number {
    const raw = this.clock.tick()
    const rawDt = Math.min(raw, this.maxDeltaTime) / 1000
    let dt: number
    if (this.freezeLeft > 0) {
      this.freezeLeft = Math.max(0, this.freezeLeft - rawDt)
      dt = 0
    } else {
      dt = rawDt * this.timeScale
    }
    this.lastDelta = dt
    this.elapsed += dt
    this.frameCount++
    this.update(dt, this.elapsed)
    if (this.draw) this.draw(dt, this.elapsed)
    return dt
  }

  run(): void {
    if (this.running) return
    this.running = true
    const useRaf =
      typeof requestAnimationFrame === 'function'
    const loop = () => {
      if (!this.running) return
      this.tick()
      if (useRaf) this.timer = requestAnimationFrame(loop)
      else this.timer = setTimeout(loop, 0) as unknown as number
    }
    if (useRaf) this.timer = requestAnimationFrame(loop)
    else this.timer = setTimeout(loop, 0) as unknown as number
  }

  stop(): void {
    if (!this.running) return
    this.running = false
    if (typeof cancelAnimationFrame === 'function' && this.timer !== null) {
      cancelAnimationFrame(this.timer)
    } else if (this.timer !== null) {
      clearTimeout(this.timer)
    }
    this.timer = null
  }
}