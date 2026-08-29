import type { Camera2D } from '../../src/core/camera.ts'
import { Entity } from '../../src/core/entity.ts'
import { SceneFlags } from '../../src/core/flags.ts'
import { AABBCollider, PhysicsWorld, RigidBody } from '../../src/core/physics.ts'
import { Scene } from '../../src/core/scene.ts'
import { TriggerZone } from '../../src/core/trigger-zone.ts'
import { MapLoader } from '../../src/core/map/map-loader.ts'
import type { LoadMapContext } from '../../src/core/map/map-loader.ts'
import level from '../maps/level.mirian.ts'
import { CameraFollow } from './camera-follow.ts'
import { DialogHost } from './dialog-host.ts'
import { GameState } from './game-state.ts'
import { Gate } from './gate.ts'
import { MarkerDraw, Talker } from './interact.ts'
import { Lever } from './lever.ts'
import { makeLevelRegistry } from './level-registry.ts'
import { Merchant } from './merchant.ts'
import { PlayerController } from './player-controller.ts'
import { PlayerDraw } from './player-draw.ts'
import { PlayerDust } from './player-dust.ts'
import { TrapPiston } from './trap.ts'
import { Vault } from './vault.ts'

const PLAYER_NAME = 'player'

function playerOnly(entity: Entity): boolean {
  return entity.name === PLAYER_NAME
}

export interface LevelConfig {
  worldWidth: number
  worldHeight: number
  context?: LoadMapContext
  /** Hooks de progressão da sessão (vencer o nível). */
  hooks?: {
    onWin?: () => void
  }
}

export function buildLevel(
  camera: Camera2D,
  cfg: LevelConfig,
  levelData: import('../../src/core/map/map-data.ts').MapData = level
): Scene {
  const scene = new Scene()

  const loader = new MapLoader(makeLevelRegistry())
  loader.load(scene, levelData, { context: cfg.context })

  const stateEntity = new Entity('game')
  stateEntity.setPosition(90, 640)
  scene.add(stateEntity)
  stateEntity.addComponent(new GameState(cfg.hooks ?? {}))
  stateEntity.addComponent(new SceneFlags())
  stateEntity.addComponent(new DialogHost())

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

  addTriggerObjects(scene)

  return scene
}

function addTriggerObjects(scene: Scene): void {
  const lever = new Entity('lever')
    .addComponent(new TriggerZone({ width: 44, height: 44, match: playerOnly, cooldown: 0.6 }))
    .addComponent(new Lever('gate-1'))
  lever.setPosition(1020, 650)
  scene.add(lever)

  const gate = new Entity('gate')
    .addComponent(new AABBCollider(40, 76))
    .addComponent(new Gate('gate-1'))
  gate.setPosition(1090, 644)
  scene.add(gate)

  const vault = new Entity('vault')
    .addComponent(new TriggerZone({ width: 56, height: 56, match: playerOnly }))
    .addComponent(new Vault(3))
  vault.setPosition(1490, 650)
  scene.add(vault)

  const trap = new Entity('trap')
    .addComponent(new TriggerZone({ width: 44, height: 30, match: playerOnly, cooldown: 1.6 }))
    .addComponent(new AABBCollider(48, 30))
    .addComponent(new TrapPiston({ duration: 0.8 }))
  trap.setPosition(1840, 650)
  scene.add(trap)

  const npc = new Entity('npc-tutorial')
    .addComponent(new TriggerZone({ width: 44, height: 44, match: playerOnly }))
    .addComponent(new Talker({
      script: () => [
        {
          speaker: 'Mirian',
          text: 'E ai, viajante! Sou a guardia deste reino. Vou te ensinar o basico.',
        },
        {
          speaker: 'Mirian',
          text: 'A/D ou setas andam e Espaco pula. O ShiftLeft dispara um dash: enquanto desliza, voce ignora espinhos e tiros.',
        },
        {
          speaker: 'Mirian',
          text: 'Aproxime-se de qualquer um de nos e aperte E para conversar.',
        },
        {
          text: 'Pronta para comecar?',
          choices: [{ label: 'Pronta!' }],
        },
      ],
    }))
    .addComponent(new MarkerDraw('#b2dfdb', 30, 42))
  npc.setPosition(200, 650)
  scene.add(npc)

  const signSpikes = new Entity('sign-spikes')
    .addComponent(new TriggerZone({ width: 44, height: 44, match: playerOnly }))
    .addComponent(new Talker({
      script: () => [
        {
          speaker: 'Placa',
          text: 'Espinhos a frente! Suba pelas plataformas ou atravesse num dash (ShiftLeft).',
        },
      ],
    }))
    .addComponent(new MarkerDraw('#8ea2bf', 14, 44))
  signSpikes.setPosition(270, 650)
  scene.add(signSpikes)

  const merchant = new Entity('merchant')
    .addComponent(new TriggerZone({ width: 56, height: 56, match: playerOnly }))
    .addComponent(new Merchant())
    .addComponent(new MarkerDraw('#f6c445', 32, 42))
  merchant.setPosition(1180, 650)
  scene.add(merchant)

  const signTrap = new Entity('sign-trap')
    .addComponent(new TriggerZone({ width: 44, height: 44, match: playerOnly }))
    .addComponent(new Talker({
      script: () => [
        {
          speaker: 'Placa',
          text: 'Uma armadilha esta engatilhada logo a frente. Pisou, ativou!',
        },
      ],
    }))
    .addComponent(new MarkerDraw('#8ea2bf', 14, 44))
  signTrap.setPosition(1760, 650)
  scene.add(signTrap)
}