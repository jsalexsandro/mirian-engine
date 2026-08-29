import { Component } from './component.ts'

/**
 * Flags de estado de cena (portas abertas, alavancas puxadas, segredos...).
 * Primitiva avulsa — plugue como Component em qualquer entity da cena.
 */
export class SceneFlags extends Component {
  private values = new Map<string, boolean>()

  set(name: string, value = true): this {
    this.values.set(name, value)
    return this
  }

  get(name: string, defaultValue = false): boolean {
    return this.values.get(name) ?? defaultValue
  }

  /** Inverte o valor e devolve o novo. */
  toggle(name: string): boolean {
    const next = !this.get(name)
    this.values.set(name, next)
    return next
  }

  has(name: string): boolean {
    return this.values.has(name)
  }

  clear(): this {
    this.values.clear()
    return this
  }
}