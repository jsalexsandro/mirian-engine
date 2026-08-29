export interface AiState<Ctx = undefined> {
  enter?(ctx: Ctx): void
  update?(dt: number, ctx: Ctx): void
  exit?(ctx: Ctx): void
}

/**
 * Maquina de estados minimo para IA: estados tipados por `S extends string`,
 * cada um com hooks opcionais `enter`/`update`/`exit`. A troca e declarativa
 * no dev (`setState` dentro do `update`); o mesmo estado nao re-entra.
 */
export class StateMachine<S extends string, Ctx = undefined> {
  private readonly states: Record<S, AiState<Ctx>>
  private currentState: S
  private previousState: S | null = null
  private started = false

  constructor(states: Record<S, AiState<Ctx>>, initial: S) {
    this.states = states
    this.currentState = initial
  }

  get state(): S {
    return this.currentState
  }

  get previous(): S | null {
    return this.previousState
  }

  /** Entra no estado inicial (idempotente). Chame apos preparar o contexto. */
  start(ctx?: Ctx): this {
    if (this.started) return this
    this.enter(this.currentState, ctx as Ctx)
    this.started = true
    return this
  }

  /** Troca para `next`: exit do atual (se iniciada), enter do novo. */
  setState(next: S, ctx?: Ctx): this {
    if (next === this.currentState) return this
    const old = this.states[this.currentState]
    if (this.started) old.exit?.(ctx as Ctx)
    this.previousState = this.currentState
    this.currentState = next
    this.enter(next, ctx as Ctx)
    this.started = true
    return this
  }

  /** Avanca o estado atual; troque de estado chamando setState no update. */
  update(dt: number, ctx?: Ctx): this {
    this.states[this.currentState]?.update?.(dt, ctx as Ctx)
    return this
  }

  private enter(s: S, ctx: Ctx): void {
    this.states[s]?.enter?.(ctx)
  }
}