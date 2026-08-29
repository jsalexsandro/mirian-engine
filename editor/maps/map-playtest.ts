import { Component } from '../../src/core/component.ts'
import { Scene } from '../../src/core/scene.ts'
import { Entity } from '../../src/core/entity.ts'
import { AABBCollider, RigidBody, PhysicsWorld } from '../../src/core/physics.ts'
import { Vec2 } from '../../src/core/vec2.ts'
import { Camera2D } from '../../src/core/camera.ts'
import type { MapData } from '../../src/core/map/map-data.ts'
import type { PixelSpriteData } from '../../src/core/sprite/sprite-data.ts'
import type { Sprite } from '../../src/core/platform.ts'
import { MapLoader } from '../../src/core/map/map-loader.ts'
import type { LoadMapContext } from '../../src/core/map/map-loader.ts'
import { PlaytestPlayer, PlaytestState, makeEditorPrefabRegistry } from './prefabs.ts'

export interface PlaytestOptions {
  /** Sheet injection (browser). Headless deixa `null` (tiles sem textura). */
  spriteSheet?: ((sprite: PixelSpriteData) => Sprite | null) | null
  extras?: Record<string, unknown>
  /** Câmera opcional: se dada, o playtest a segue quando há player. */
  camera?: Camera2D | null
}

/** Segue o player pela câmera (browser). */
class PlaytestCamera extends Component {
  private readonly camera: Camera2D

  constructor(camera: Camera2D) {
    super()
    this.camera = camera
  }

  override onAttach(): void {
    const player = this.entity.scene?.findByName('player')
    if (player) this.camera.follow(player, { offset: Vec2.ZERO, smooth: 0.12 })
  }

  override onUpdate(dt: number): void {
    this.camera.update(dt)
  }
}

/**
 * Monta a cena de playtest de um `MapData` (todo asset = scripts): o loader
 * materializa tiles/objetos/zonas via o registry padrão do editor; o player
 * é controlável pelo teclado por cima do PhysicsWorld. Retorna a cena pronta
 * para `game.loadScene` — roda igual no browser e no headless.
 */
export function buildPlaytestScene(level: MapData, opts: PlaytestOptions = {}): Scene {
  const scene = new Scene()
  const loader = new MapLoader(makeEditorPrefabRegistry())

  const context: LoadMapContext = {
    extras: opts.extras ?? {},
    spriteSheet: opts.spriteSheet ?? null,
  }
  loader.load(scene, level, { context })

  scene.add(new Entity('physics').addComponent(new PhysicsWorld()))

  const spawn = level.spawns?.['player'] ?? [
    (level.size?.x ?? 640) / 2,
    (level.size?.y ?? 360) / 2 + 40,
  ]

  const state = new Entity('game')
  state.addComponent(new PlaytestState(spawn[0], spawn[1]))
  scene.add(state)

  const player = new Entity('player')
    .addComponent(new AABBCollider(32, 32))
    .addComponent(new RigidBody())
    .addComponent(new PlaytestPlayer({ color: '#4fc3f7' }))
  player.setPosition(spawn[0], spawn[1])
  scene.add(player)

  if (opts.camera) {
    scene.add(new Entity('camera').addComponent(new PlaytestCamera(opts.camera)))
  }

  return scene
}
