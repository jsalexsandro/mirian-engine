import type { Camera2D } from '../../src/core/camera.ts'
import { Entity } from '../../src/core/entity.ts'
import { AABBCollider, PhysicsWorld, RigidBody } from '../../src/core/physics.ts'
import { Scene } from '../../src/core/scene.ts'
import { MapLoader } from '../../src/core/map/map-loader.ts'
import type { LoadMapContext } from '../../src/core/map/map-loader.ts'
import level from '../maps/level.mirian.ts'
import { CameraFollow } from './camera-follow.ts'
import { GameState } from './game-state.ts'
import { makeLevelRegistry } from './level-registry.ts'
import { PlayerController } from './player-controller.ts'
import { PlayerDraw } from './player-draw.ts'
import { PlayerDust } from './player-dust.ts'

export interface LevelConfig {
  worldWidth: number
  worldHeight: number
  context?: LoadMapContext
}

export function buildLevel(
  camera: Camera2D,
  cfg: LevelConfig
): Scene {
  const scene = new Scene()

  const loader = new MapLoader(makeLevelRegistry())
  loader.load(scene, level, { context: cfg.context })

  const stateEntity = new Entity('game')
  stateEntity.setPosition(90, 640)
  scene.add(stateEntity)
  stateEntity.addComponent(new GameState())

  scene.add(new Entity('physics').addComponent(new PhysicsWorld()))

  const playerSheet = cfg.context?.extras?.['playerSheet'] as
    | import('../../src/platform/browser/pixel-sprite.ts').PixelSpriteSheet
    | undefined

  const player = new Entity('player')
    .addComponent(new AABBCollider(32, 32))
    .addComponent(new RigidBody())
    .addComponent(new PlayerDraw('#4fc3f7', playerSheet ?? null))
    .addComponent(
      new PlayerController({
        moveSpeed: 240,
        jumpSpeed: 470,
      })
    )
    .addComponent(new PlayerDust())
    .addComponent(new CameraFollow(camera))
  const spawn = level.spawns?.['player'] ?? [90, 540]
  player.setPosition(spawn[0], spawn[1])
  scene.add(player)

  return scene
}