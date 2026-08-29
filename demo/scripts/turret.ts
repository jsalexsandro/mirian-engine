import { Component } from '../../src/core/component.ts'
import { Entity } from '../../src/core/entity.ts'
import { AABBCollider } from '../../src/core/physics.ts'
import { Vec2 } from '../../src/core/vec2.ts'
import { Alarm } from '../../src/core/ai/alarm.ts'
import { Projectile } from '../../src/core/projectile.ts'
import { applyKnockback } from '../../src/core/knockback.ts'
import { ParticleEmitter } from '../../src/core/particle/emitter.ts'
import { GameState } from './game-state.ts'
import { PlayerController } from './player-controller.ts'

const PLAYER_NAME = 'player'
const BULLET_COLOR = '#e74c3c'
const TURRET_COLOR = '#5d4e37'

export interface TurretOptions {
  /** Sentido do disparo: 1 direita, -1 esquerda. */
  dir?: number
  /**. Metros entre disparos. */
  interval?: number
  speed?: number
  /** Atraso do primeiro disparo (default = interval). */
  firstDelay?: number
}

/**
 * Torreta slime-lançador: dispara projéteis em intervalos regulares com
 * `Alarm`. O projétil é core (`Projectile`); aqui vivem o filtro de alvo
 * (só o player, e o dash ATRAVESSA), o dano+knockback com i-frames e o
 * impacto em partículas.
 */
export class Turret extends Component {
  readonly dir: number
  readonly interval: number
  readonly speed: number
  readonly emitter = new ParticleEmitter(100)

  private alarm: Alarm
  private state: GameState | null = null

  constructor(options: TurretOptions = {}) {
    super()
    this.dir = options.dir ?? 1
    this.interval = options.interval ?? 2.2
    this.speed = options.speed ?? 260
    this.alarm = new Alarm(options.firstDelay ?? this.interval)
  }

  override onAttach(): void {
    const scene = this.entity.scene
    if (scene) this.state = scene.findByType(GameState)[0] ?? null
  }

  override onUpdate(dt: number): void {
    this.emitter.update(dt)
    if (this.alarm.tick(dt)) {
      this.fire()
      this.alarm.set(this.interval)
    }
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    this.emitter.draw(renderer)
    const p = this.entity.position
    renderer.fillRect(p.x - 16, p.y - 8, 32, 17, TURRET_COLOR)
    renderer.fillRect(p.x - 6, p.y - 16, 13, 9, '#3ecb77')
    renderer.fillRect(p.x - 2, p.y - 12, this.dir > 0 ? 20 : 5, 6, '#95a5a6')
    renderer.fillRect(p.x - 12, p.y + 3, 24, 5, '#2c3e50')
  }

  private fire(): void {
    const scene = this.entity.scene
    if (!scene) return
    const bullet = new Entity('turret-shot')
      .addComponent(new AABBCollider(16, 16, undefined, false, false))
      .addComponent(
        new Projectile({
          velocity: new Vec2(this.dir * this.speed, 0),
          lifetime: 3,
          owner: this.entity,
          hit: (target) => this.canHit(target),
          onHit: (target) => this.onHit(target),
          onExpire: () =>
            this.burst(bullet.position.x, bullet.position.y, 5, '#95a5a6'),
        })
      )
      .addComponent(new BulletDraw(this.dir))
    bullet.setPosition(
      this.entity.position.x + this.dir * 24,
      this.entity.position.y
    )
    scene.add(bullet)
    this.burst(bullet.position.x - this.dir * 10, bullet.position.y, 4, '#f1c40f')
  }

  private canHit(target: import('../../src/core/entity.ts').Entity): boolean {
    if (target.name !== PLAYER_NAME) return false
    const controller = target.getComponent(PlayerController)
    if (controller && controller.dashing) return false
    return true
  }

  private onHit(target: import('../../src/core/entity.ts').Entity): void {
    const state = this.state
    this.burst(target.position.x, target.position.y, 12, BULLET_COLOR)
    if (!state) return
    applyKnockback(target, this.dir * 240, -150, {
      invulnerable: () => state.invulnerable > 0,
    })
    state.damage()
  }

  private burst(x: number, y: number, count: number, color: string): void {
    this.emitter.emit(x, y, {
      count,
      speed: { min: 110, max: 220 },
      life: { min: 0.2, max: 0.4 },
      size: { min: 2, max: 5 },
      colors: [color, '#f5f5f5'],
      gravity: 320,
    })
  }
}

export class BulletDraw extends Component {
  readonly dir: number

  constructor(dir = 1) {
    super()
    this.dir = dir
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    const collider = this.entity.getComponent(AABBCollider)
    if (!renderer || !collider) return
    const b = collider.getAABB()
    renderer.fillRect(b.x, b.y, b.width, b.height, BULLET_COLOR)
    renderer.fillRect(
      b.x - this.dir * 8,
      b.y + 3,
      6,
      b.height - 6,
      BULLET_COLOR
    )
  }
}