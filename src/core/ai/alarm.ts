/**
 * Despertador de um soco: conta ate o fim e dispara `true` uma unica vez
 * (borda de expiracao). Re-armar e responsabilidade do chamador (set/reset).
 */
export class Alarm {
  private total: number
  private left: number
  private fired: boolean

  constructor(duration = 0) {
    this.total = Math.max(0, duration)
    this.left = this.total
    this.fired = this.left <= 0
  }

  /** Arma o alarme com uma durpcao nova (reset implicito). */
  set(duration: number): this {
    this.total = Math.max(0, duration)
    this.left = this.total
    this.fired = this.left <= 0
    return this
  }

  /** Avanca o tempo; retorna true somente no frame em que expira. */
  tick(dt: number): boolean {
    if (this.fired) return false
    this.left -= dt
    if (this.left <= 0) {
      this.left = 0
      this.fired = true
      return true
    }
    return false
  }

  reset(): this {
    this.left = this.total
    this.fired = false
    return this
  }

  get remaining(): number {
    return Math.max(0, this.left)
  }

  get done(): boolean {
    return this.fired
  }
}