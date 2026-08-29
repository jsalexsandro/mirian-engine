import { Vec2 } from '../vec2.ts'
import { Entity } from '../entity.ts'
import { AABBCollider } from '../physics.ts'
import type { Scene } from '../scene.ts'
import type { AssetSource, Renderer, Sprite } from '../platform.ts'
import type { MapData, TileDef } from './map-data.ts'
import type { PixelSpriteData } from '../sprite/sprite-data.ts'
import { assertValidMap } from './map-data.ts'
import type { PrefabRegistry } from './map-registry.ts'
import {
  MapRuntime,
  MapStamp,
  TileLayerDraw,
  TileSpriteLayer,
} from './map-components.ts'
import type { TileRun, TileSpriteStamp } from './map-components.ts'
import { ZoneSensor } from './map-components.ts'

export interface LoadMapContext {
  assets?: AssetSource | null
  renderer?: Renderer | null
  extras?: Record<string, unknown>
  /**
   * Injeta as sheets dos sprites declarados no mapa (`MapData.sprites`).
   * Plataforma (browser monta `PixelSpriteSheet`; headless devolve `null`).
   */
  spriteSheet?: ((sprite: PixelSpriteData) => Sprite | null) | null
}

export interface LoadMapOptions {
  tileSize?: number
  loose?: boolean
  context?: LoadMapContext
}

export interface LoadMapResult {
  objects: number
  zones: number
  colliders: number
  layers: number
  /** Células com textura (`TileDef.sprite`) já com sheet — zero no headless. */
  sprites: number
}

interface LayerGeometry {
  runs: TileRun[]
  colliders: Array<{ tile: TileDef; run: TileRun; oneWay: boolean }>
  stamps: TileSpriteStamp[]
}

/**
 * Materializa um `MapData` numa `Scene`: tiles `solid`/`oneWay` viram
 * colliders (runs fundidos por linha → poucos retângulos), objetos viram
 * entidades via `PrefabRegistry`, zonas viram triggers nomeados.
 */
export class MapLoader {
  private readonly registry: PrefabRegistry

  constructor(registry: PrefabRegistry) {
    this.registry = registry
  }

  load(
    scene: Scene,
    data: MapData,
    options: LoadMapOptions = {}
  ): LoadMapResult {
    assertValidMap(data)
    const tileSize = data.tileSize ?? options.tileSize ?? 32

    scene.add(
      new Entity('map').addComponent(new MapRuntime(data, tileSize))
    )

    let colliders = 0
    let spriteStamps = 0
    const spriteCache = new Map<string, Sprite | null>()
    const spriteSheet = options.context?.spriteSheet ?? null
    for (const layer of data.layers) {
      const geo = this.buildLayer(
        layer,
        data,
        tileSize,
        spriteSheet,
        spriteCache
      )
      scene.add(
        new Entity(`tile:${layer.name}`)
          .addComponent(new TileLayerDraw(geo.runs))
      )
      if (geo.stamps.length > 0) {
        scene.add(
          new Entity(`tile:${layer.name}:sprites`)
            .addComponent(new TileSpriteLayer(geo.stamps))
        )
        spriteStamps += geo.stamps.length
      }
      for (const c of geo.colliders) {
        scene.add(
          new Entity(
            `tile:${layer.name}:${Math.round(c.run.y / tileSize)}:${Math.round(c.run.x / tileSize)}`
          )
            .addComponent(
              new AABBCollider(
                c.run.w,
                tileSize,
                Vec2.ZERO,
                c.oneWay,
                true
              )
            )
            .setPosition(c.run.x + c.run.w / 2, c.run.y + tileSize / 2)
        )
        colliders++
      }
    }

    const ctxBase = {
      registry: this.registry,
      scene,
      assets: options.context?.assets ?? null,
      renderer: options.context?.renderer ?? null,
      tileSize,
      extras: options.context?.extras ?? {},
    }

    let objects = 0
    for (const obj of data.objects) {
      let entity: Entity
      try {
        entity = this.registry.create(ctxBase, obj)
      } catch (err) {
        if (options.loose) continue
        throw err
      }
      entity.setPosition(obj.x, obj.y)
      entity.addComponent(new MapStamp({ object: obj }))
      scene.add(entity)
      objects++
    }

    let zones = 0
    for (const zone of data.zones) {
      const entity = new Entity(`zone:${zone.id}`)
        .addComponent(new AABBCollider(zone.w, zone.h, Vec2.ZERO, false, false))
        .addComponent(new ZoneSensor(zone.name))
        .addComponent(new MapStamp({ zone }))
        .setPosition(zone.x, zone.y)
      scene.add(entity)
      zones++
    }

    return { objects, zones, colliders, layers: data.layers.length, sprites: spriteStamps }
  }

  private buildLayer(
    layer: { name: string; z: number; cols: number; rows: number; data: number[] },
    map: MapData,
    tileSize: number,
    spriteSheet: ((sprite: PixelSpriteData) => Sprite | null) | null,
    spriteCache: Map<string, Sprite | null>
  ): LayerGeometry {
    const runs: TileRun[] = []
    const colliders: LayerGeometry['colliders'] = []
    const stamps: TileSpriteStamp[] = []
    const { cols, rows, data } = layer

    for (let row = 0; row < rows; row++) {
      let col = 0
      while (col < cols) {
        const index = data[row * cols + col] ?? 0
        const tile = index > 0 ? map.palette[index] : undefined
        const y = row * tileSize
        if (index === 0 || !tile) {
          col++
          continue
        }
        let end = col + 1
        while (
          end < cols &&
          (data[row * cols + end] ?? 0) === index
        ) {
          end++
        }
        const run: TileRun = {
          x: col * tileSize,
          y,
          w: (end - col) * tileSize,
          h: tileSize,
          color: tile.color,
        }
        runs.push(run)
        if (tile.solid || tile.oneWay) {
          colliders.push({ tile, run, oneWay: tile.oneWay === true })
        }
        if (tile.sprite || tile.auto) {
          const textureName = tile.auto ?? tile.sprite
          if (!textureName) continue
          if (!spriteCache.has(textureName)) {
            const sprite = map.sprites?.[textureName] ?? null
            spriteCache.set(
              textureName,
              spriteSheet && sprite ? spriteSheet(sprite) : null
            )
          }
          const sheet = spriteCache.get(textureName) ?? null
          if (sheet) {
            for (let c = col; c < end; c++) {
              let frame: number
              if (tile.auto) {
                const up = row > 0 && (data[(row - 1) * cols + c] ?? 0) === index
                const right =
                  c + 1 < cols && (data[row * cols + c + 1] ?? 0) === index
                const down =
                  row + 1 < rows && (data[(row + 1) * cols + c] ?? 0) === index
                const left = c > 0 && (data[row * cols + c - 1] ?? 0) === index
                frame =
                  (up ? 1 : 0) |
                  (right ? 2 : 0) |
                  (down ? 4 : 0) |
                  (left ? 8 : 0)
              } else {
                frame = row + c
              }
              stamps.push({
                x: c * tileSize,
                y,
                w: tileSize,
                h: tileSize,
                sheet,
                frame,
              })
            }
          }
        }
        col = end
      }
    }

    return { runs, colliders, stamps }
  }
}