import type { Entity } from './entity.ts'
import type { Game } from './game.ts'

export abstract class Component {
  private _entity: Entity | null = null
  private _active = false

  get entity(): Entity {
    if (!this._entity) {
      throw new Error(
        `Component ${this.constructor.name} não está anexado a uma entity`
      )
    }
    return this._entity
  }

  get game(): Game {
    return this.entity.game
  }

  get isAttached(): boolean {
    return this._entity !== null
  }

  get isActive(): boolean {
    return this._active
  }

  attachToEntity(entity: Entity): void {
    if (this._entity && this._entity !== entity) {
      throw new Error(
        `Component ${this.constructor.name} já está anexado a outra entity`
      )
    }
    this._entity = entity
  }

  detachFromEntity(): void {
    if (this._active) this.deactivate()
    this._entity = null
  }

  activate(): void {
    if (this._active) return
    this._active = true
    this.onAttach()
  }

  deactivate(): void {
    if (!this._active) return
    this.onDestroy()
    this._active = false
  }

  onAttach(): void {}
  onDestroy(): void {}
  onUpdate(_dt: number): void {}
  onDraw(_dt: number): void {}
}