import type { Component } from './component.ts'
import type { Game } from './game.ts'
import type { Scene } from './scene.ts'
import { Vec2 } from './vec2.ts'

let nextEntityId = 1

type AbstractComponentConstructor<T extends Component> =
  abstract new (...args: any[]) => T

export class Entity {
  readonly id: number
  name: string
  position: Vec2 = Vec2.ZERO
  rotation = 0
  scale: Vec2 = Vec2.ONE

  private components: Component[] = []
  private sceneRef: Scene | null = null
  private active = false

  constructor(name = 'entity') {
    this.id = nextEntityId++
    this.name = name
  }

  get scene(): Scene | null {
    return this.sceneRef
  }

  get game(): Game {
    if (!this.sceneRef) {
      throw new Error(`Entity "${this.name}" não pertence a uma cena`)
    }
    return this.sceneRef.game
  }

  get isActive(): boolean {
    return this.active
  }

  setPosition(x: number, y: number): this {
    this.position.set(x, y)
    return this
  }

  addComponent(component: Component): this {
    component.attachToEntity(this)
    this.components.push(component)
    if (this.active) component.activate()
    return this
  }

  getComponent<T extends Component>(type: AbstractComponentConstructor<T>): T | null {
    for (const c of this.components) {
      if (c instanceof type) return c as T
    }
    return null
  }

  getComponents<T extends Component>(type: AbstractComponentConstructor<T>): T[] {
    const result: T[] = []
    for (const c of this.components) {
      if (c instanceof type) result.push(c as T)
    }
    return result
  }

  removeComponent(component: Component): void {
    const idx = this.components.indexOf(component)
    if (idx === -1) return
    component.detachFromEntity()
    this.components.splice(idx, 1)
  }

  destroy(): void {
    this.sceneRef?.remove(this)
  }

  update(dt: number): void {
    for (const c of this.components) c.onUpdate(dt)
  }

  draw(dt: number): void {
    for (const c of this.components) c.onDraw(dt)
  }

  attachToScene(scene: Scene): void {
    this.sceneRef = scene
  }

  detachFromScene(): void {
    if (this.active) this.deactivate()
    this.sceneRef = null
  }

  activate(): void {
    if (this.active) return
    this.active = true
    for (const c of this.components) c.activate()
  }

  deactivate(): void {
    if (!this.active) return
    for (const c of this.components) c.deactivate()
    this.active = false
  }
}