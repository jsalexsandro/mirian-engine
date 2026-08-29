import { Component } from '../component.ts'
import { AABBCollider } from '../physics.ts'
import type { Sprite } from '../platform.ts'
import type { ObjectData, ZoneData } from './map-data.ts'
import type { MapData } from './map-data.ts'

/**
 * Guarda o dado original (ObjectData/ZoneData) que originou a entidade.
 * O serializer percorre estes selos para reconstruir `MapData` (round-trip).
 */
export class MapStamp extends Component {
  readonly object?: ObjectData
  readonly zone?: ZoneData

  constructor(data: { object?: ObjectData; zone?: ZoneData }) {
    super()
    this.object = data.object
    this.zone = data.zone
  }
}

/**
 * Anexado à entidade `'map'` pelo loader. Guarda o `MapData` de origem
 * (layers/palette/spawns) e o `tileSize` em uso — fonte da verdade para o
 * serializer e para consultas de runtime (spawns, tamanho, background).
 */
export class MapRuntime extends Component {
  readonly data: MapData
  readonly tileSize: number

  constructor(data: MapData, tileSize: number) {
    super()
    this.data = data
    this.tileSize = tileSize
  }

  get sizeX(): number {
    return this.data.size.x
  }

  get sizeY(): number {
    return this.data.size.y
  }

  get background(): string {
    return this.data.background
  }

  getSpawn(name: string): [number, number] | null {
    return this.data.spawns?.[name] ?? null
  }
}

export interface TileRun {
  x: number
  y: number
  w: number
  h: number
  color: string
}

/** Desenha uma camada de tiles como retângulos fundidos (runs por linha). */
export class TileLayerDraw extends Component {
  readonly runs: readonly TileRun[]

  constructor(runs: TileRun[]) {
    super()
    this.runs = runs
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    for (const run of this.runs) {
      renderer.fillRect(run.x, run.y, run.w, run.h, run.color)
    }
  }
}

/** Uma célula com textura: posição, sheet (interface `Sprite`) e frame. */
export interface TileSpriteStamp {
  x: number
  y: number
  w: number
  h: number
  sheet: Sprite
  frame: number
}

/**
 * Imprime `PixelSpriteSheet`s célula a célula (texturas do `MapData.sprites`).
 * Núcleo agnóstico: usa a interface `Sprite`; sem sheets a camada fica vazia
 * e os retângulos do `TileLayerDraw` continuam valendo (headless).
 */
export class TileSpriteLayer extends Component {
  readonly stamps: readonly TileSpriteStamp[]

  constructor(stamps: TileSpriteStamp[]) {
    super()
    this.stamps = stamps
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    for (const s of this.stamps) {
      s.sheet.draw(renderer, s.x, s.y, s.w, s.h, s.frame)
    }
  }
}

export interface ZoneSensorOptions {
  playerName?: string
  onEnter?: () => void
  onLeave?: () => void
}

/** Rastreia entrada/saída do player numa zona (trigger nomeado). */
export class ZoneSensor extends Component {
  readonly name: string
  private readonly playerName: string
  private readonly onEnter?: () => void
  private readonly onLeave?: () => void
  private inside = false

  constructor(name: string, options: ZoneSensorOptions = {}) {
    super()
    this.name = name
    this.playerName = options.playerName ?? 'player'
    this.onEnter = options.onEnter
    this.onLeave = options.onLeave
  }

  get isInside(): boolean {
    return this.inside
  }

  override onUpdate(): void {
    const scene = this.entity.scene
    if (!scene) return
    const mine = this.entity.getComponent(AABBCollider)
    const theirs =
      scene.findByName(this.playerName)?.getComponent(AABBCollider) ?? null
    if (!mine || !theirs) return
    const overlapping = mine.getAABB().overlaps(theirs.getAABB())
    if (overlapping === this.inside) return
    this.inside = overlapping
    if (this.inside) this.onEnter?.()
    else this.onLeave?.()
  }
}