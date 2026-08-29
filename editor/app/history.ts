/**
 * Undo/redo genérico por snapshots. O documento editado é tratado como
 * imutável pelo editor: cada operação entrega um novo valor e chama `push`.
 * `undo`/`redo` devolvem o valor restaurado (ou `null` quando a pilha está
 * vazia). Snapshots iguais por referência não são duplicados.
 */
export class History<T> {
  private past: T[] = []
  private present: T
  private future: T[] = []
  private readonly limit: number

  constructor(present: T, limit = 100) {
    this.present = present
    this.limit = limit
  }

  get current(): T {
    return this.present
  }

  get canUndo(): boolean {
    return this.past.length > 0
  }

  get canRedo(): boolean {
    return this.future.length > 0
  }

  get undoCount(): number {
    return this.past.length
  }

  get redoCount(): number {
    return this.future.length
  }

  /** Registra um novo snapshot; descarta o futuro e corta o passado no limite. */
  push(next: T): T {
    if (next === this.present) return this.present
    this.past.push(this.present)
    if (this.past.length > this.limit) this.past.shift()
    this.future = []
    this.present = next
    return this.present
  }

  /** Desfaz a última operação; devolve o snapshot anterior ou `null`. */
  undo(): T | null {
    const prev = this.past.pop()
    if (prev === undefined) return null
    this.future.push(this.present)
    this.present = prev
    return prev
  }

  /** Refaz a última operação desfeita; devolve o snapshot ou `null`. */
  redo(): T | null {
    const next = this.future.pop()
    if (next === undefined) return null
    this.past.push(this.present)
    this.present = next
    return next
  }

  /** Recarrega o documento (ex.: abriu outro arquivo) zerando as pilhas. */
  reset(present: T): void {
    this.past = []
    this.future = []
    this.present = present
  }
}