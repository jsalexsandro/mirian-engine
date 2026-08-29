import { Entity } from '../../src/core/entity.ts'
import { AABBCollider, RigidBody } from '../../src/core/physics.ts'
import { Vec2 } from '../../src/core/vec2.ts'
import type { PrefabDef } from '../../src/core/map/map-registry.ts'
import { PrefabRegistry } from '../../src/core/map/map-registry.ts'
import {
  propBoolean,
  propNumber,
} from '../../src/core/map/map-data.ts'
import { AnimatedSprite } from './animate.ts'
import { BodyDraw } from './body-draw.ts'
import { PlatformTilesDraw } from './platform-tiles.ts'
import { EnemyContact, SlimeController } from './enemy.ts'
import { SlimeDraw } from './slime-draw.ts'
import { SlimeDust } from './slime-dust.ts'
import { Hazard, SpikeDraw } from './hazards.ts'
import { CheckpointMarker, CoinPickup, Goal } from './pickups.ts'
import { Turret } from './turret.ts'

const PLATFORM = '#48597a'
const ONE_WAY = '#2ecc71'

function platformPrefab(): PrefabDef {
  return {
    type: 'platform',
    category: 'world',
    label: 'Plataforma',
    props: [
      { key: 'oneWay', type: 'boolean', label: 'Atravessável por baixo' },
    ],
    create(ctx, data) {
      const oneWay = propBoolean(data.props, 'oneWay')
      const w = data.w ?? 100
      const h = data.h ?? 32
      const groundSheet = ctx.extras['groundSheet'] as
        | import('../../src/platform/browser/pixel-sprite.ts').PixelSpriteSheet
        | undefined
      const color = oneWay ? ONE_WAY : PLATFORM
      const platform = new Entity('platform')
        .addComponent(new AABBCollider(w, h, Vec2.ZERO, oneWay))
      if (groundSheet) {
        platform.addComponent(new PlatformTilesDraw(groundSheet, { fallback: color }))
      } else {
        platform.addComponent(new BodyDraw(color))
      }
      return platform
    },
  }
}

function spikePrefab(): PrefabDef {
  return {
    type: 'spike',
    category: 'world',
    label: 'Espinho',
    create(ctx, data) {
      const spike = new Entity('spike')
        .addComponent(
          new AABBCollider(data.w ?? 20, data.h ?? 28, undefined, false, false)
        )
        .addComponent(new Hazard())
      const sheet = ctx.extras['spikeSheet'] as
        | import('../../src/platform/browser/sprite-sheet.ts').SpriteSheet
        | undefined
      if (sheet) {
        spike.addComponent(new AnimatedSprite(sheet, { scale: 2 }))
      } else {
        spike.addComponent(new SpikeDraw())
      }
      return spike
    },
  }
}

function enemyPrefab(): PrefabDef {
  return {
    type: 'enemy',
    category: 'enemy',
    label: 'Slime (salta e caça)',
    props: [
      { key: 'minX', type: 'number', label: 'Limite esquerdo' },
      { key: 'maxX', type: 'number', label: 'Limite direito' },
      { key: 'speed', type: 'number', label: 'Velocidade', min: 10, max: 200 },
    ],
    create(ctx, data) {
      const minX = propNumber(ctx.props, 'minX', data.x - 40)
      const maxX = propNumber(ctx.props, 'maxX', data.x + 40)
      const speed = propNumber(ctx.props, 'speed', 60)
      const slimeSheet = ctx.extras['slimeSheet'] as
        | import('../../src/platform/browser/pixel-sprite.ts').PixelSpriteSheet
        | undefined
      return new Entity('enemy')
        .addComponent(new AABBCollider(30, 30))
        .addComponent(new RigidBody())
        .addComponent(new SlimeController({ minX, maxX, speed }))
        .addComponent(new SlimeDust())
        .addComponent(new EnemyContact())
        .addComponent(new SlimeDraw('#3ecb77', slimeSheet ?? null))
    },
  }
}

function turretPrefab(): PrefabDef {
  return {
    type: 'turret',
    category: 'enemy',
    label: 'Turret (atirador)',
    props: [
      { key: 'dir', type: 'number', label: 'Sentido (1/-1)' },
      { key: 'interval', type: 'number', label: 'Intervalo (s)', min: 0.3, max: 6 },
      { key: 'speed', type: 'number', label: 'Velocidade do tiro', min: 60, max: 600 },
    ],
    create(ctx, _data) {
      const dir = propNumber(ctx.props, 'dir', 1) >= 0 ? 1 : -1
      const interval = propNumber(ctx.props, 'interval', 2.2)
      const speed = propNumber(ctx.props, 'speed', 260)
      return new Entity('turret')
        .addComponent(new Turret({ dir, interval, speed }))
    },
  }
}

function coinPrefab(): PrefabDef {
  return {
    type: 'coin',
    category: 'item',
    label: 'Moeda',
    create(ctx, _data) {
      const sheet = ctx.extras['coinSheet'] as
        | import('../../src/platform/browser/sprite-sheet.ts').SpriteSheet
        | undefined
      const coin = new Entity('coin')
        .addComponent(new AABBCollider(24, 24, undefined, false, false))
        .addComponent(new CoinPickup())
      if (sheet) {
        coin.addComponent(new AnimatedSprite(sheet, { fps: 10, scale: 2 }))
      }
      return coin
    },
  }
}

function checkpointPrefab(): PrefabDef {
  return {
    type: 'checkpoint',
    category: 'trigger',
    label: 'Checkpoint',
    create(_ctx, data) {
      return new Entity('checkpoint')
        .addComponent(new AABBCollider(data.w ?? 32, data.h ?? 48, undefined, false, false))
        .addComponent(new CheckpointMarker())
    },
  }
}

function goalPrefab(): PrefabDef {
  return {
    type: 'goal',
    category: 'trigger',
    label: 'Bandeira (vitória)',
    create(_ctx, data) {
      return new Entity('goal')
        .addComponent(new AABBCollider(data.w ?? 44, data.h ?? 60, undefined, false, false))
        .addComponent(new Goal())
    },
  }
}

export function makeLevelRegistry(): PrefabRegistry {
  return new PrefabRegistry()
    .register(platformPrefab())
    .register(spikePrefab())
    .register(enemyPrefab())
    .register(coinPrefab())
    .register(checkpointPrefab())
    .register(goalPrefab())
    .register(turretPrefab())
}