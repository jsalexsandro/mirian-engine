import type { Component } from './component.ts'
import type { Game } from './game.ts'
import { Entity } from './entity.ts'

export class Scene {
  private gameRef: Game | null = null
  private entityList: Entity[] = []
  private active = false

  get game(): Game {
    if (!this.gameRef) {
      throw new Error('Scene não está carregada em um Game')
    }
    return this.gameRef
  }

  get isActive(): boolean {
    return this.active
  }

  get entities(): readonly Entity[] {
    return this.entityList
  }

  add(entity: Entity): this {
    if (entity.scene === this) return this
    if (entity.scene) {
      throw new Error(
        `Entity "${entity.name}" já pertence a outra cena`
      )
    }
    entity.attachToScene(this)
    this.entityList.push(entity)
    if (this.active) entity.activate()
    return this
  }

  remove(entity: Entity): void {
    const idx = this.entityList.indexOf(entity)
    if (idx === -1) return
    entity.detachFromScene()
    this.entityList.splice(idx, 1)
  }

  findByName(name: string): Entity | null {
    for (const e of this.entityList) {
      if (e.name === name) return e
    }
    return null
  }

  findByType<T extends Component>(
    type: abstract new (...args: any[]) => T
  ): T[] {
    const result: T[] = []
    for (const e of this.entityList) {
      const found = e.getComponent(type)
      if (found) result.push(found)
    }
    return result
  }

  update(dt: number): void {
    for (const e of this.entityList) e.update(dt)
  }

  draw(dt: number): void {
    for (const e of this.entityList) e.draw(dt)
  }

  activate(): void {
    if (this.active) return
    this.active = true
    for (const e of this.entityList) e.activate()
    this.onEnter()
  }

  deactivate(): void {
    if (!this.active) return
    this.onExit()
    for (const e of this.entityList) e.deactivate()
    this.active = false
  }

  setGame(game: Game | null): void {
    this.gameRef = game
  }

  onEnter(): void {}
  onExit(): void {}
}