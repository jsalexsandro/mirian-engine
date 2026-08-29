/**
 * Memoria simples compartilhada entre componentes da IA: um "Brain" escreve
 * fatos (ex.: posicao do ultimo avistamento), outros componentes executam.
 */
export class Blackboard {
  private data = new Map<string, unknown>()

  set(key: string, value: unknown): this {
    this.data.set(key, value)
    return this
  }

  get<T>(key: string, fallback: T): T {
    return this.data.has(key) ? (this.data.get(key) as T) : fallback
  }

  getOrUndefined<T>(key: string): T | undefined {
    return this.data.has(key) ? (this.data.get(key) as T) : undefined
  }

  has(key: string): boolean {
    return this.data.has(key)
  }

  delete(key: string): boolean {
    return this.data.delete(key)
  }

  clear(): void {
    this.data.clear()
  }

  get size(): number {
    return this.data.size
  }
}