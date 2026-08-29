import { Entity } from '../../src/core/entity.ts'
import { Component } from '../../src/core/component.ts'
import { AABBCollider, RigidBody } from '../../src/core/physics.ts'
import { Vec2 } from '../../src/core/vec2.ts'
import type { PrefabDef } from '../../src/core/map/map-registry.ts'
import { PrefabRegistry } from '../../src/core/map/map-registry.ts'
import { propBoolean } from '../../src/core/map/map-data.ts'

/** Desenho de um retângulo sólido (sem textura) em cor fixa. */
class BodyDraw extends Component {
  private readonly color: string
  private readonly fill: boolean

  constructor(color: string, fill = true) {
    super()
    this.color = color
    this.fill = fill
  }

  override onDraw(): void {
    const p = this.entity.position
    const c = this.entity.getComponent(AABBCollider)
    const w = c?.width ?? 32
    const h = c?.height ?? 32
    const r = this.game.renderer
    if (!r) return
    if (this.fill) r.fillRect(p.x - w / 2, p.y - h / 2, w, h, this.color)
    else r.strokeRect(p.x - w / 2, p.y - h / 2, w, h, this.color)
  }
}

/** Desenho de um círculo (bom para itens/moedas). */
class CirDraw extends Component {
  private readonly color: string
  private readonly r: number

  constructor(color: string, r: number) {
    super()
    this.color = color
    this.r = r
  }

  override onDraw(): void {
    const p = this.entity.position
    this.game.renderer?.fillCircle(p.x, p.y, this.r, this.color)
  }
}

/** Fonte de dano: ao tocar, faz o player perder uma vida. */
class Hazard extends Component {
  override onUpdate(dt: number): void {
    const scene = this.entity.scene
    if (!scene) return
    const state = scene.findByType(PlaytestState)[0]
    const player = scene.findByName('player')
    if (!state || !player) return
    if (state.hitCooldown > 0) {
      state.hitCooldown -= dt
      return
    }
    const c = this.entity.getComponent(AABBCollider)
    const pc = player.getComponent(AABBCollider)
    if (!c || !pc) return
    if (c.getAABB().overlaps(pc.getAABB())) {
      state.lives--
      state.respawnAll()
      state.hitCooldown = 1
    }
  }
}

/** Moeda coletável ao tocar. */
class CoinPickup extends Component {
  override onUpdate(_dt: number): void {
    const scene = this.entity.scene
    if (!scene) return
    const state = scene.findByType(PlaytestState)[0]
    const player = scene.findByName('player')
    if (!state || !player) return
    const c = this.entity.getComponent(AABBCollider)
    const pc = player.getComponent(AABBCollider)
    if (!c || !pc) return
    if (c.getAABB().overlaps(pc.getAABB())) {
      state.coins++
      this.entity.destroy()
    }
  }
}

/** Estado central do playtest (vidas/moedas/spawn). */
export class PlaytestState extends Component {
  lives = 3
  coins = 0
  hitCooldown = 0
  readonly spawn: Vec2
  private playerStart: Vec2

  constructor(playerStartX: number, playerStartY: number) {
    super()
    this.spawn = new Vec2(playerStartX, playerStartY)
    this.playerStart = new Vec2(playerStartX, playerStartY)
  }

  override onUpdate(dt: number): void {
    this.hitCooldown = Math.max(0, this.hitCooldown - dt)
    const scene = this.entity.scene
    if (!scene) return
    if (this.lives <= 0) {
      this.lives = 3
      this.coins = 0
      this.respawnAll()
    }
    const player = scene.findByName('player')
    if (!player) return
    // reinicia se cair do mundo
    const mapH = 99999
    if (player.position.y > mapH) this.respawnAll()
  }

  respawnAll(): void {
    const scene = this.entity.scene
    if (!scene) return
    const player = scene.findByName('player')
    if (player) {
      player.position.set(this.spawn.x, this.spawn.y)
      const body = player.getComponent(RigidBody)
      body?.setVelocity(0, 0)
    }
  }

  /** Posição inicial original (para reabrir o playtest). */
  get initial(): Vec2 {
    return this.playerStart
  }
}

/** Player controlável (A/D, setas, Espaço) + câmera. */
export class PlaytestPlayer extends Component {
  private readonly opts: { color: string; moveSpeed?: number; jumpSpeed?: number }

  constructor(opts: { color: string; moveSpeed?: number; jumpSpeed?: number } = { color: '#4fc3f7' }) {
    super()
    this.opts = opts
  }

  private body: RigidBody | null = null
  private grounded = 0
  private jumpBuffer = 0
  private cut = false

  override onAttach(): void {
    this.body = this.entity.getComponent(RigidBody)
  }

  override onUpdate(dt: number): void {
    const body = this.body
    const input = this.game.input
    if (!body || !input) return
    if (body.onGround) {
      this.grounded = 0
      this.cut = false
    } else {
      this.grounded += dt
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt)

    const left = input.isDown('a') || input.isDown('ArrowLeft')
    const right = input.isDown('d') || input.isDown('ArrowRight')
    const dir = (right ? 1 : 0) - (left ? 1 : 0)
    const speed = this.opts.moveSpeed ?? 240
    const target = dir * speed
    body.velocity.x += (target - body.velocity.x) * Math.min(1, 14 * dt)

    const jump = input.isPressed('Space') || input.isPressed('ArrowUp') || input.isPressed('w')
    if (jump) this.jumpBuffer = 0.12
    if (this.jumpBuffer > 0 && this.grounded <= 0.1) {
      body.velocity.y = -(this.opts.jumpSpeed ?? 470)
      this.jumpBuffer = 0
      this.grounded = 0.2
      this.cut = false
    }
    const holdingJump = input.isDown('Space') || input.isDown('ArrowUp') || input.isDown('w')
    if (!holdingJump && body.velocity.y < 0 && !this.cut) {
      body.velocity.y *= 0.45
      this.cut = true
    }
  }

  override onDraw(): void {
    const p = this.entity.position
    this.game.renderer?.fillRect(p.x - 16, p.y - 16, 32, 32, this.opts.color)
  }
}

const PLATFORM = '#48597a'
const ONE_WAY = '#2ecc71'

function platformPrefab(): PrefabDef {
  return {
    type: 'platform',
    category: 'world',
    label: 'Plataforma',
    icon: 'layers',
    props: [{ key: 'oneWay', type: 'boolean', label: 'Atravessável por baixo' }],
    create(_ctx, data) {
      const oneWay = propBoolean(data.props, 'oneWay')
      const w = data.w ?? 100
      const h = data.h ?? 32
      return new Entity('platform')
        .addComponent(new AABBCollider(w, h, Vec2.ZERO, oneWay))
        .addComponent(new BodyDraw(oneWay ? ONE_WAY : PLATFORM))
    },
  }
}

function spikePrefab(): PrefabDef {
  return {
    type: 'spike',
    category: 'world',
    label: 'Espinho',
    icon: 'brush',
    create(_ctx, data) {
      return new Entity('spike')
        .addComponent(new AABBCollider(data.w ?? 20, data.h ?? 28, undefined, false, false))
        .addComponent(new BodyDraw('#e2545f', false))
        .addComponent(new Hazard())
    },
  }
}

function coinPrefab(): PrefabDef {
  return {
    type: 'coin',
    category: 'item',
    label: 'Moeda',
    icon: 'plus',
    create(_ctx, data) {
      return new Entity('coin')
        .addComponent(new AABBCollider(data.w ?? 24, data.h ?? 24, undefined, false, false))
        .addComponent(new CirDraw('#f6c445', 12))
        .addComponent(new CoinPickup())
    },
  }
}

function checkpointPrefab(): PrefabDef {
  return {
    type: 'checkpoint',
    category: 'trigger',
    label: 'Checkpoint',
    icon: 'map',
    create(_ctx, data) {
      return new Entity('checkpoint')
        .addComponent(new AABBCollider(data.w ?? 32, data.h ?? 48, undefined, false, false))
        .addComponent(new BodyDraw('#58a6ff', false))
    },
  }
}

function goalPrefab(): PrefabDef {
  return {
    type: 'goal',
    category: 'trigger',
    label: 'Bandeira (vitória)',
    icon: 'flag',
    create(_ctx, data) {
      return new Entity('goal')
        .addComponent(new AABBCollider(data.w ?? 44, data.h ?? 60, undefined, false, false))
        .addComponent(new BodyDraw('#3ecb77', false))
    },
  }
}

/** Registro padrão do editor — reuso no playtest e na palette de objetos. */
export function makeEditorPrefabRegistry(): PrefabRegistry {
  return new PrefabRegistry()
    .register(platformPrefab())
    .register(spikePrefab())
    .register(coinPrefab())
    .register(checkpointPrefab())
    .register(goalPrefab())
}
