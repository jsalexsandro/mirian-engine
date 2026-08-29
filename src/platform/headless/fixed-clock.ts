import type { Clock } from '../../core/platform.ts'

export class FixedClock implements Clock {
  now: number
  step: number

  constructor(stepMs = 16.6) {
    this.step = stepMs
    this.now = 0
  }

  tick(): number {
    this.now += this.step
    return this.step
  }
}