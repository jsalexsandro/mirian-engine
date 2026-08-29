import type { Clock } from '../../src/core/platform.ts'

export class FakeClock implements Clock {
  total = 0
  step: number

  constructor(step = 16.6) {
    this.step = step
  }

  get now(): number {
    return this.total
  }

  tick(dt = this.step): number {
    this.total += dt
    return dt
  }
}