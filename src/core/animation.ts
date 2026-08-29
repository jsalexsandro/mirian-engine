export interface AnimationOptions {
  fps?: number
  loop?: boolean
}

export class Animation {
  readonly frames: number
  readonly fps: number
  readonly loop: boolean
  readonly duration: number

  private elapsed = 0

  constructor(frames: number, options: AnimationOptions = {}) {
    if (frames <= 0) throw new Error('frames deve ser > 0')
    this.frames = frames
    this.fps = options.fps ?? 12
    this.loop = options.loop ?? true
    this.duration = frames / this.fps
  }

  get index(): number {
    const i = Math.floor(this.elapsed * this.fps)
    if (this.loop) return i % this.frames
    return Math.min(i, this.frames - 1)
  }

  get progress(): number {
    if (this.duration === 0) return 1
    return Math.min(1, this.elapsed / this.duration)
  }

  get finished(): boolean {
    return !this.loop && this.elapsed >= this.duration
  }

  update(dt: number): void {
    if (this.finished) return
    this.elapsed += dt
  }

  reset(): void {
    this.elapsed = 0
  }
}