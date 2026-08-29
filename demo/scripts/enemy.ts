import { Component } from '../../src/core/component.ts'
import { AABBCollider, RigidBody } from '../../src/core/physics.ts'
import { Blackboard } from '../../src/core/ai/blackboard.ts'
import { StateMachine } from '../../src/core/ai/state-machine.ts'
import { Alarm } from '../../src/core/ai/alarm.ts'
import { canSee, findNamed } from '../../src/core/ai/perception.ts'
import { facing } from '../../src/core/ai/steer.ts'
import { GameState } from './game-state.ts'
import { PlayerController } from './player-controller.ts'

const PLAYER_NAME = 'player'

export interface SlimeControllerOptions {
  minX: number
  maxX: number
  speed?: number
  hopSpeed?: number
  hopDelay?: number
  chaseSpeed?: number
  chaseHop?: number
  visionRange?: number
}

/**
 * Slime saltitante movido a primitivas de IA:
 *  - `Alarm` na pausa entre pulos (sem `hopTimer -= dt` na unha);
 *  - `StateMachine` com estados `rest` (chao, decide) e `hop` (ar, executa);
 *  - `perception.canSee` (range + linha de visao) p/ perseguir o player;
 *  - `Blackboard` leva a decisao do `rest` para o `hop` (direcao/velocidade).
 */
export class SlimeController extends Component {
  readonly minX: number
  readonly maxX: number
  readonly speed: number
  readonly hopSpeed: number
  readonly hopDelay: number
  readonly chaseSpeed: number
  readonly chaseHop: number
  readonly visionRange: number

  readonly board = new Blackboard()
  readonly machine: StateMachine<'rest' | 'hop'>

  private body: RigidBody | null = null
  private dir = 1
  private alarm = new Alarm(0.5)
  private chasing = false

  constructor(options: SlimeControllerOptions) {
    super()
    this.minX = options.minX
    this.maxX = options.maxX
    this.speed = options.speed ?? 90
    this.hopSpeed = options.hopSpeed ?? 300
    this.hopDelay = options.hopDelay ?? 0.5
    this.chaseSpeed = options.chaseSpeed ?? 150
    this.chaseHop = options.chaseHop ?? 340
    this.visionRange = options.visionRange ?? 170
    this.machine = new StateMachine<'rest' | 'hop'>(
      {
        rest: {
          enter: (_ctx) => {
            this.alarm.set(this.nextDelay(this.chasing ? 0.5 : 1))
          },
          update: (dt, _ctx) => {
            const body = this.body
            if (!body) return
            if (!body.onGround) {
              this.machine.setState('hop')
              return
            }
            body.velocity.x = 0
            if (this.alarm.tick(dt)) this.launchHop()
          },
        },
        hop: {
          update: (_dt, _ctx) => {
            const body = this.body
            if (!body) return
            if (body.onGround) {
              this.machine.setState('rest')
              return
            }
            const ch = this.board.get<boolean>('hopChase', false)
            const dir = this.board.get<number>('hopDir', this.dir)
            body.velocity.x = dir * (ch ? this.chaseSpeed : this.speed)
          },
        },
      },
      'rest'
    )
  }

  override onAttach(): void {
    this.body = this.entity.getComponent(RigidBody)
    this.machine.start()
  }

  override onUpdate(dt: number): void {
    const body = this.body
    if (!body) return
    this.clamp()
    if (body.onWallRight) this.dir = -1
    if (body.onWallLeft) this.dir = 1

    const scene = this.entity.scene
    const player = scene ? findNamed(scene, PLAYER_NAME) : null
    this.chasing =
      player !== null &&
      canSee(this.entity, player, {
        range: this.visionRange,
        lineOfSight: true,
      })
    if (this.chasing && player && body.onGround) {
      this.dir = facing(this.entity.position, player.position)
    }

    this.machine.update(dt)
  }

  private launchHop(): void {
    const body = this.body
    if (!body) return
    body.velocity.y = -(this.chasing ? this.chaseHop : this.hopSpeed)
    body.velocity.x = this.dir * (this.chasing ? this.chaseSpeed : this.speed)
    this.board.set('hopDir', this.dir)
    this.board.set('hopChase', this.chasing)
  }

  private nextDelay(factor = 1): number {
    return this.hopDelay * factor * (0.7 + Math.random() * 0.6)
  }

  private clamp(): void {
    const x = this.entity.position.x
    if (x >= this.maxX) {
      this.entity.position.x = this.maxX
      this.dir = -1
    }
    if (x <= this.minX) {
      this.entity.position.x = this.minX
      this.dir = 1
    }
  }
}

export class EnemyContact extends Component {
  override onUpdate(): void {
    const scene = this.entity.scene
    if (!scene) return
    const player = scene.findByName(PLAYER_NAME)
    if (!player) return
    const mine = this.entity.getComponent(AABBCollider)
    const theirs = player.getComponent(AABBCollider)
    if (!mine || !theirs) return
    const enemyBox = mine.getAABB()
    const playerBox = theirs.getAABB()
    if (!enemyBox.overlaps(playerBox)) return

    const playerBody = player.getComponent(RigidBody)
    const stomping =
      playerBody !== null &&
      playerBody.velocity.y > 20 &&
      playerBox.y + playerBox.height / 2 < enemyBox.y + 8

    const state = scene.findByType(GameState)[0] ?? null
    const controllers = scene.findByType(PlayerController)[0] ?? null
    if (stomping) {
      state?.markForRemoval(this.entity)
      controllers?.bounce()
    } else {
      state?.damage()
    }
  }
}