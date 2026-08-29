import type {
  LayerData,
  MapData,
  MapSize,
  ObjectData,
  Props,
  Spawns,
  TilePalette,
  ZoneData,
} from './map-data.ts'
import { MAP_VERSION } from './map-data.ts'

export interface MapBuilderOptions {
  name?: string
  background?: string
  tileSize?: number
}

export interface MapObjectOptions {
  id?: string
  w?: number
  h?: number
  props?: Props
}

export interface MapZoneOptions {
  id?: string
  props?: Props
}

/**
 * Autoria de mapas em código: produz `MapData` (os mesmos dados que um
 * editor salvaria), então a fonte da verdade continua sendo o dado serializável.
 */
export class MapBuilder {
  private readonly size: MapSize
  private mapName: string
  private bg: string
  private tile: number | undefined
  private pal: TilePalette = {}
  private layers: LayerData[] = []
  private objects: ObjectData[] = []
  private zones: ZoneData[] = []
  private spawns: Spawns = {}

  constructor(size: MapSize, options: MapBuilderOptions = {}) {
    this.size = { x: size.x, y: size.y }
    this.mapName = options.name ?? 'map'
    this.bg = options.background ?? '#000000'
    this.tile = options.tileSize
  }

  name(value: string): this {
    this.mapName = value
    return this
  }

  background(value: string): this {
    this.bg = value
    return this
  }

  tileSize(value: number): this {
    this.tile = value
    return this
  }

  palette(value: TilePalette): this {
    this.pal = value
    return this
  }

  layer(name: string, z: number, cols: number, rows: number): this {
    this.layers.push({
      name,
      z,
      cols,
      rows,
      data: new Array<number>(cols * rows).fill(0),
    })
    return this
  }

  /** Pinta um retângulo de tiles (clampado aos limites da camada). */
  fill(
    layer: string,
    col: number,
    row: number,
    w: number,
    h: number,
    tile: number
  ): this {
    const l = this.layers.find((x) => x.name === layer)
    if (!l) throw new Error(`Camada "${layer}" não existe`)
    for (let r = row; r < row + h; r++) {
      for (let c = col; c < col + w; c++) {
        if (r < 0 || c < 0 || r >= l.rows || c >= l.cols) continue
        l.data[r * l.cols + c] = tile
      }
    }
    return this
  }

  setTile(layer: string, col: number, row: number, tile: number): this {
    return this.fill(layer, col, row, 1, 1, tile)
  }

  object(
    type: string,
    x: number,
    y: number,
    options: MapObjectOptions = {}
  ): this {
    const obj: ObjectData = {
      id: options.id ?? `obj-${this.objects.length + 1}`,
      type,
      x,
      y,
    }
    if (options.w !== undefined) obj.w = options.w
    if (options.h !== undefined) obj.h = options.h
    if (options.props) obj.props = options.props
    this.objects.push(obj)
    return this
  }

  zone(
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
    options: MapZoneOptions = {}
  ): this {
    const zone: ZoneData = {
      id: options.id ?? `zone-${this.zones.length + 1}`,
      name,
      x,
      y,
      w,
      h,
    }
    if (options.props) zone.props = options.props
    this.zones.push(zone)
    return this
  }

  spawn(name: string, x: number, y: number): this {
    this.spawns[name] = [x, y]
    return this
  }

  build(): MapData {
    const data: MapData = {
      version: MAP_VERSION,
      name: this.mapName,
      size: { x: this.size.x, y: this.size.y },
      background: this.bg,
      palette: { ...this.pal },
      layers: this.layers.map((l) => ({
        name: l.name,
        z: l.z,
        cols: l.cols,
        rows: l.rows,
        data: [...l.data],
      })),
      objects: this.objects.map((o) => ({ ...o })),
      zones: this.zones.map((z) => ({ ...z })),
      spawns: { ...this.spawns },
    }
    if (this.tile !== undefined) data.tileSize = this.tile
    return data
  }
}