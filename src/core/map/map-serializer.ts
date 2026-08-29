import type { Scene } from '../scene.ts'
import type { PixelSpriteData, SpriteAnimation } from '../sprite/sprite-data.ts'
import type { MapSprites } from './map-data.ts'
import type {
  LayerData,
  MapData,
  MapSize,
  ObjectData,
  Props,
  Spawns,
  TileDef,
  TilePalette,
  ZoneData,
} from './map-data.ts'
import { MAP_VERSION } from './map-data.ts'
import { MapRuntime, MapStamp } from './map-components.ts'

export interface MapToObjectOptions {
  /**
   * Ao reconstruir `objects`, sincroniza x/y a partir da posição corrente
   * da entidade (útil p/ um editor que moveu coisas por cima). Padrão true.
   */
  syncPositions?: boolean
}

export interface MapToScriptOptions {
  /**
   * Import usado no arquivo gerado (default `'mirian-engine'`; durante a
   * demo usasse o caminho relativo ao `src`).
   */
  importSpecifier?: string
}

export class MapSerializer {
  /**
   * Reconstroi `MapData` a partir de uma cena: tiles/palette/spawns vêm do
   * `MapRuntime` (fonte canônica); objects/zones vêm dos `MapStamp`.
   * Retorna `null` se a cena não foi carregada via `MapLoader`.
   */
  toObject(scene: Scene, options: MapToObjectOptions = {}): MapData | null {
    const runtime = scene.findByType(MapRuntime)[0] ?? null
    if (!runtime) return null
    const sync = options.syncPositions ?? true
    const base = runtime.data

    const objects: ObjectData[] = []
    const zones: ZoneData[] = []
    for (const entity of scene.entities) {
      const stamp = entity.getComponent(MapStamp)
      if (!stamp) continue
      if (stamp.object) {
        if (sync) {
          objects.push({
            ...stamp.object,
            x: entity.position.x,
            y: entity.position.y,
          })
        } else {
          objects.push(stamp.object)
        }
      }
      if (stamp.zone) zones.push(stamp.zone)
    }

    return { ...base, objects, zones }
  }

  /** Emite um `.mirian.ts` determinístico (editável à mão). */
  toScript(
    map: MapData,
    options: MapToScriptOptions = {}
  ): string {
    const specifier = options.importSpecifier ?? 'mirian-engine'
    const lines: string[] = []
    lines.push(`// Mirian Map v${MAP_VERSION} — mapa por dados da Mirian Engine (editável)`)
    lines.push(`import type { MapData } from '${specifier}'`)
    lines.push('')
    lines.push(`const level: MapData = ${emitValue(canonical(map), 0)}`)
    lines.push('')
    lines.push('export default level')
    lines.push('')
    return lines.join('\n')
  }
}

/** Reordenar chaves num ordem canônica p/ saída determinística. */
function canonical(map: MapData): MapData {
  const size: MapSize = { x: map.size.x, y: map.size.y }
  const palette: TilePalette = {}
  for (const key of Object.keys(map.palette)
    .map(Number)
    .sort((a, b) => a - b)) {
    const def = map.palette[key]
    if (!def) continue
    const c: TileDef = { color: def.color }
    if (def.solid) c.solid = true
    if (def.oneWay) c.oneWay = true
    if (def.sprite) c.sprite = def.sprite
    palette[key] = c
  }
  const layers: LayerData[] = map.layers.map((l) => ({
    name: l.name,
    z: l.z,
    cols: l.cols,
    rows: l.rows,
    data: [...l.data],
  }))
  const objects: ObjectData[] = map.objects.map((o) => {
    const c: ObjectData = { id: o.id, type: o.type, x: o.x, y: o.y }
    if (o.w !== undefined) c.w = o.w
    if (o.h !== undefined) c.h = o.h
    if (o.props) c.props = canonicalProps(o.props)
    return c
  })
  const zones: ZoneData[] = map.zones.map((z) => {
    const c: ZoneData = { id: z.id, name: z.name, x: z.x, y: z.y, w: z.w, h: z.h }
    if (z.props) c.props = canonicalProps(z.props)
    return c
  })
  const result: MapData = {
    version: MAP_VERSION,
    name: map.name,
    size,
    background: map.background,
    palette,
    layers,
    objects,
    zones,
  }
  if (map.tileSize !== undefined) result.tileSize = map.tileSize
  if (map.spawns) result.spawns = canonicalSpawns(map.spawns)
  if (map.sprites) result.sprites = canonicalSprites(map.sprites)
  return result
}

/** Sprites com chaves ordenadas e dados canônicos (stável p/ o emitter). */
function canonicalSprites(sprites: MapSprites): MapSprites {
  const out: MapSprites = {}
  for (const name of Object.keys(sprites).sort()) {
    const s = sprites[name]
    if (!s) continue
    const palette: PixelSpriteData['palette'] = {}
    for (const key of Object.keys(s.palette).sort()) {
      const color = s.palette[key]
      if (color) palette[key] = color
    }
    const cp: PixelSpriteData = {
      version: s.version,
      name: s.name,
      palette,
      frames: s.frames.map((f) => ({ rows: [...f.rows] })),
    }
    if (s.animations) {
      const anims: PixelSpriteData['animations'] = {}
      for (const n of Object.keys(s.animations).sort()) {
        const a = s.animations[n]
        if (!a) continue
        const c: SpriteAnimation = { frames: [...a.frames] }
        if (a.fps !== undefined) c.fps = a.fps
        if (a.loop !== undefined) c.loop = a.loop
        anims[n] = c
      }
      cp.animations = anims
    }
    out[name] = cp
  }
  return out
}

function canonicalProps(props: Props): Props {
  const out: Props = {}
  for (const key of Object.keys(props).sort()) {
    const value = props[key]
    if (value === undefined) continue
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      out[key] = canonicalProps(value as Props)
    } else {
      out[key] = value
    }
  }
  return out
}

function canonicalSpawns(spawns: Spawns): Spawns {
  const out: Spawns = {}
  for (const key of Object.keys(spawns).sort()) {
    const pos = spawns[key]
    if (pos) out[key] = [pos[0] ?? 0, pos[1] ?? 0]
  }
  return out
}

function emitValue(value: unknown, indent: number): string {
  const pad = '  '.repeat(indent)
  if (value === null) return 'null'
  switch (typeof value) {
    case 'number':
      return String(value)
    case 'boolean':
      return String(value)
    case 'string':
      return JSON.stringify(value)
    case 'object':
      break
    default:
      return `${value as string}`
  }
  if (Array.isArray(value)) {
    return `[${(value as unknown[]).map((v) => emitCompact(v)).join(', ')}]`
  }
  const entries = Object.entries(value as Record<string, unknown>)
  if (entries.length === 0) return '{}'
  const inner = entries
    .map(([k, v]) => {
      const safeK = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k)
      return `${safeK}: ${emitValue(v, indent + 1)}`
    })
    .join(',\n' + pad + '  ')
  return `{\n${pad}  ${inner}\n${pad}}`
}

function emitCompact(value: unknown): string {
  if (value === null) return 'null'
  switch (typeof value) {
    case 'number':
      return String(value)
    case 'boolean':
      return String(value)
    case 'string':
      return JSON.stringify(value)
    case 'object': {
      if (Array.isArray(value)) {
        return `[${(value as unknown[]).map((v) => emitCompact(v)).join(', ')}]`
      }
      const entries = Object.entries(value as Record<string, unknown>)
      if (entries.length === 0) return '{}'
      const inner = entries
        .map(([k, v]) => {
          const safeK = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k)
          return `${safeK}: ${emitCompact(v)}`
        })
        .join(', ')
      return `{ ${inner} }`
    }
    default:
      return `${value as string}`
  }
}