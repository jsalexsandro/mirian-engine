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

  private clock: Clock
  private update: FrameCallback
  private draw: FrameCallback | null

  private frameCount = 0
  private elapsed = 0
  private lastDelta = 0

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

  tick(): number {
    const raw = this.clock.tick()
    const dt = Math.min(raw, this.maxDeltaTime) / 1000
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