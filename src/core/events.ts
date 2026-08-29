export type Listener<T> = (payload: T) => void

export class Emitter<Events extends Record<keyof Events, unknown>> {
  private listeners = new Map<keyof Events, Set<Listener<unknown>>>()

  on<K extends keyof Events>(name: K, fn: Listener<Events[K]>): () => void {
    this.add(name, fn)
    return () => this.remove(name, fn)
  }

  once<K extends keyof Events>(name: K, fn: Listener<Events[K]>): void {
    const wrapped: Listener<Events[K]> = (payload) => {
      this.remove(name, wrapped)
      fn(payload)
    }
    this.add(name, wrapped)
  }

  off<K extends keyof Events>(name: K, fn: Listener<Events[K]>): void {
    this.remove(name, fn)
  }

  emit<K extends keyof Events>(name: K, payload: Events[K]): void {
    const set = this.listeners.get(name)
    if (!set || set.size === 0) return
    const errors: unknown[] = []
    for (const fn of set) {
      try {
        ;(fn as Listener<Events[K]>)(payload)
      } catch (err) {
        errors.push(err)
      }
    }
    if (errors.length > 0) throw errors[0]
  }

  clear(): void {
    this.listeners.clear()
  }

  get listenerCount(): number {
    let total = 0
    for (const set of this.listeners.values()) total += set.size
    return total
  }

  private add<K extends keyof Events>(name: K, fn: Listener<Events[K]>): void {
    let set = this.listeners.get(name)
    if (!set) {
      set = new Set()
      this.listeners.set(name, set)
    }
    set.add(fn as Listener<unknown>)
  }

  private remove<K extends keyof Events>(name: K, fn: Listener<Events[K]>): void {
    const set = this.listeners.get(name)
    if (!set) return
    set.delete(fn as Listener<unknown>)
    if (set.size === 0) this.listeners.delete(name)
  }
}