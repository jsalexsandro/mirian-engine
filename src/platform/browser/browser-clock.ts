import type { Clock } from '../../core/platform.ts'

export class BrowserClock implements Clock {
  private last = 0
  private elapsed = 0

  get now(): number {
    return this.elapsed
  }

  tick(): number {
    const now = performance.now()
    const dt = this.last === 0 ? 0 : now - this.last
    this.last = now
    if (Number.isFinite(dt) && dt > 0) this.elapsed += dt
    return dt
  }
}