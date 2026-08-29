import type { AssetSource, Renderer } from '../platform.ts'
import type { Entity } from '../entity.ts'
import type { Scene } from '../scene.ts'
import type { ObjectData, Props } from './map-data.ts'

export type PrefabCategory =
  | 'enemy'
  | 'item'
  | 'trigger'
  | 'world'
  | 'fx'
  | 'misc'

export interface PrefabPropDef {
  key: string
  type: 'string' | 'number' | 'boolean' | 'vec2'
  label?: string
  min?: number
  max?: number
  step?: number
  default?: unknown
}

export interface PrefabContext {
  registry: PrefabRegistry
  scene: Scene
  assets: AssetSource | null
  renderer: Renderer | null
  tileSize: number
  extras: Record<string, unknown>
  props: Props
}

/**
 * Um "prefab" conecta o mapa (dados) ao jogo (código). Os campos
 * `label`/`icon`/`category`/`props` são consumidos pelo editor de mapas
 * sem conhecer o código do jogo; `create` materializa a entidade em runtime.
 */
export interface PrefabDef {
  type: string
  category: PrefabCategory
  label?: string
  icon?: string
  props?: PrefabPropDef[]
  create(ctx: PrefabContext, data: ObjectData): Entity
}

export type PrefabContextBase = Omit<PrefabContext, 'props'>

export class PrefabRegistry {
  private defs = new Map<string, PrefabDef>()

  register(def: PrefabDef): this {
    if (this.defs.has(def.type)) {
      throw new Error(`Prefab "${def.type}" já registrado`)
    }
    this.defs.set(def.type, def)
    return this
  }

  has(type: string): boolean {
    return this.defs.has(type)
  }

  get(type: string): PrefabDef | null {
    return this.defs.get(type) ?? null
  }

  all(): PrefabDef[] {
    return [...this.defs.values()]
  }

  create(ctx: PrefabContextBase, data: ObjectData): Entity {
    const def = this.defs.get(data.type)
    if (!def) {
      throw new Error(
        `Prefab desconhecido "${data.type}" (objeto "${data.id}")`
      )
    }
    return def.create({ ...ctx, props: data.props ?? {} }, data)
  }
}