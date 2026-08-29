export const MAP_VERSION = 1 as const

import type { PixelSpriteData } from '../sprite/sprite-data.ts'
import { validateSprite } from '../sprite/sprite-data.ts'

export type PropValue =
  | string
  | number
  | boolean
  | null
  | PropValue[]
  | { [key: string]: PropValue }

export type Props = Record<string, PropValue>

export interface MapSize {
  x: number
  y: number
}

export interface TileDef {
  color: string
  solid?: boolean
  oneWay?: boolean
  /** Nome de um `PixelSpriteData` em `MapData.sprites` — textura por célula. */
  sprite?: string
  /**
   * Auto-tile: nome de um sprite em `MapData.sprites` com **exatamente 16
   * frames**, indexados pela máscara de vizinhos (bit: cima=1, direita=2,
   * baixo=4, esquerda=8). A runtime escolhe o frame por célula → quinas,
   * bordas e "meio" sem costura lateral.
   */
  auto?: string
}

export type TilePalette = Record<number, TileDef>

/**
 * Sprites declarados no próprio script do mapa (sprites-code dentro de
 * maps-code): `TileDef.sprite`/`TileDef.auto` referenciam um nome desta
 * coleção e o runtime imprime a textura a cada célula do tile.
 */
export type MapSprites = Record<string, PixelSpriteData>

/** célula `0` = vazio; valores > 0 indexam `palette` */
export interface LayerData {
  name: string
  z: number
  cols: number
  rows: number
  data: number[]
}

export interface ObjectData {
  id: string
  type: string
  x: number
  y: number
  w?: number
  h?: number
  props?: Props
}

export interface ZoneData {
  id: string
  name: string
  x: number
  y: number
  w: number
  h: number
  props?: Props
}

export type Spawns = Record<string, [number, number]>

export interface MapData {
  version: typeof MAP_VERSION
  name: string
  size: MapSize
  background: string
  tileSize?: number
  palette: TilePalette
  layers: LayerData[]
  objects: ObjectData[]
  zones: ZoneData[]
  spawns?: Spawns
  sprites?: MapSprites
}

export interface ValidateResult {
  valid: boolean
  errors: string[]
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

export function validateMap(data: unknown): ValidateResult {
  const errors: string[] = []
  if (!isRecord(data)) return { valid: false, errors: ['mapa deve ser um objeto'] }

  if (data.version !== MAP_VERSION) {
    errors.push(`version deve ser ${MAP_VERSION}`)
  }
  if (typeof data.name !== 'string') errors.push('name deve ser string')
  if (!isRecord(data.size) || !isFiniteNum(data.size.x) || !isFiniteNum(data.size.y)) {
    errors.push('size deve ser { x, y } numérico')
  } else {
    if (data.size.x <= 0) errors.push('size.x deve ser > 0')
    if (data.size.y <= 0) errors.push('size.y deve ser > 0')
  }
  if (typeof data.background !== 'string') errors.push('background deve ser string')
  if (data.tileSize !== undefined) {
    if (!isFiniteNum(data.tileSize) || data.tileSize <= 0) {
      errors.push('tileSize deve ser um número > 0')
    }
  }

  const sprites: MapSprites = {}
  if (data.sprites !== undefined) {
    if (!isRecord(data.sprites)) {
      errors.push('sprites deve ser um objeto nome → PixelSpriteData')
    } else {
      for (const [name, sprite] of Object.entries(data.sprites)) {
        if (name.length === 0) errors.push('sprites: nome de sprite vazio')
        const spriteErrors = validateSprite(sprite)
        for (const err of spriteErrors.errors) {
          errors.push(`sprites.${name}: ${err}`)
        }
        sprites[name] = sprite as PixelSpriteData
      }
    }
  }

  if (!isRecord(data.palette)) {
    errors.push('palette deve ser um objeto de TileDef')
  } else {
    for (const [key, def] of Object.entries(data.palette)) {
      if (!isRecord(def)) {
        errors.push(`palette[${key}] deve ser um TileDef`)
        continue
      }
      if ('sprite' in def) {
        const name = def.sprite
        if (typeof name !== 'string' || name.length === 0) {
          errors.push(`palette[${key}].sprite deve ser um nome não vazio`)
        } else if (!(name in sprites)) {
          errors.push(`palette[${key}].sprite "${name}" não existe em sprites`)
        }
      }
      if ('auto' in def) {
        const name = def.auto
        if (typeof name !== 'string' || name.length === 0) {
          errors.push(`palette[${key}].auto deve ser um nome não vazio`)
        } else if (!(name in sprites)) {
          errors.push(`palette[${key}].auto "${name}" não existe em sprites`)
        } else {
          const sprite = sprites[name] as PixelSpriteData
          if (sprite.frames.length !== 16) {
            errors.push(
              `palette[${key}].auto "${name}" precisa de 16 frames (máscara 0–15), tem ${sprite.frames.length}`
            )
          }
        }
        if ('sprite' in def) {
          errors.push(
            `palette[${key}] não pode ter sprite e auto ao mesmo tempo`
          )
        }
      }
    }
  }
  if (!Array.isArray(data.layers)) {
    errors.push('layers deve ser um array')
  } else {
    const palette = data.palette as Record<string, unknown> | undefined
    data.layers.forEach((layer, i) => {
      const tag = `layers[${i}]`
      if (!isRecord(layer)) {
        errors.push(`${tag} deve ser um objeto`)
        return
      }
      if (typeof layer.name !== 'string') errors.push(`${tag}.name deve ser string`)
      if (!isFiniteNum(layer.z)) errors.push(`${tag}.z deve ser numérico`)
      if (!isFiniteNum(layer.cols) || layer.cols <= 0) errors.push(`${tag}.cols deve ser > 0`)
      if (!isFiniteNum(layer.rows) || layer.rows <= 0) errors.push(`${tag}.rows deve ser > 0`)
      if (!Array.isArray(layer.data)) {
        errors.push(`${tag}.data deve ser um array`)
        return
      }
      const cols = layer.cols as number
      const rows = layer.rows as number
      if (layer.data.length !== cols * rows) {
        errors.push(`${tag}.data deve ter ${cols * rows} células (cols×rows)`)
      }
      layer.data.forEach((cell, j) => {
        if (typeof cell !== 'number' || !Number.isInteger(cell) || cell < 0) {
          errors.push(`${tag}.data[${j}] deve ser inteiro >= 0`)
          return
        }
        if (cell > 0 && (!palette || !isRecord(palette[String(cell)]))) {
          errors.push(`${tag}.data[${j}] indexa ${cell} ausente na palette`)
        }
      })
    })
  }

  if (!Array.isArray(data.objects)) {
    errors.push('objects deve ser um array')
  } else {
    const seen = new Set<string>()
    data.objects.forEach((obj, i) => {
      const tag = `objects[${i}]`
      if (!isRecord(obj)) {
        errors.push(`${tag} deve ser um objeto`)
        return
      }
      if (typeof obj.id !== 'string' || obj.id.length === 0) errors.push(`${tag}.id deve ser string vazia`)
      else if (seen.has(obj.id)) errors.push(`${tag}.id duplicado: ${obj.id}`)
      else seen.add(obj.id)
      if (typeof obj.type !== 'string' || obj.type.length === 0) {
        errors.push(`${tag}.type deve ser string não-vazia`)
      }
      if (!isFiniteNum(obj.x) || !isFiniteNum(obj.y)) {
        errors.push(`${tag}.x/.y devem ser numéricos`)
      }
      if (obj.w !== undefined && (!isFiniteNum(obj.w) || obj.w <= 0)) errors.push(`${tag}.w deve ser > 0`)
      if (obj.h !== undefined && (!isFiniteNum(obj.h) || obj.h <= 0)) errors.push(`${tag}.h deve ser > 0`)
    })
  }

  if (!Array.isArray(data.zones)) {
    errors.push('zones deve ser um array')
  } else {
    const seen = new Set<string>()
    data.zones.forEach((zone, i) => {
      const tag = `zones[${i}]`
      if (!isRecord(zone)) {
        errors.push(`${tag} deve ser um objeto`)
        return
      }
      if (typeof zone.id !== 'string' || zone.id.length === 0) errors.push(`${tag}.id deve ser string não-vazia`)
      else if (seen.has(zone.id)) errors.push(`${tag}.id duplicado: ${zone.id}`)
      else seen.add(zone.id)
      if (typeof zone.name !== 'string') errors.push(`${tag}.name deve ser string`)
      for (const k of ['x', 'y', 'w', 'h'] as const) {
        if (!isFiniteNum(zone[k]) || zone[k] <= 0) errors.push(`${tag}.${k} deve ser > 0`)
      }
    })
  }

  if (data.spawns !== undefined) {
    if (!isRecord(data.spawns)) {
      errors.push('spawns deve ser um objeto nome → [x, y]')
    } else {
      for (const [name, pos] of Object.entries(data.spawns)) {
        if (
          !Array.isArray(pos) ||
          pos.length !== 2 ||
          !isFiniteNum(pos[0]) ||
          !isFiniteNum(pos[1])
        ) {
          errors.push(`spawns.${name} deve ser [x, y] numérico`)
        }
      }
    }
  }

  return { valid: errors.length === 0, errors }
}

export function assertValidMap(data: MapData): void {
  const result = validateMap(data)
  if (!result.valid) {
    throw new Error(`MapData inválido: ${result.errors.join('; ')}`)
  }
}

export function propNumber(props: Props | undefined, key: string, fallback = 0): number {
  const value = props?.[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function propBoolean(props: Props | undefined, key: string): boolean {
  return props?.[key] === true
}

export function propString(props: Props | undefined, key: string, fallback = ''): string {
  const value = props?.[key]
  return typeof value === 'string' ? value : fallback
}