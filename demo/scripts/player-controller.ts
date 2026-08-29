import { Component } from '../../src/core/component.ts'
import { RigidBody } from '../../src/core/physics.ts'
import { GameState } from './game-state.ts'

export interface PlayerControllerOptions {
  moveSpeed?: number
  jumpSpeed?: number
  accelGround?: number
  accelAir?: number
  coyoteTime?: number
  jumpBufferTime?: number
  jumpCut?: number
  dashSpeed?: number
  dashDuration?: number
  dashCooldown?: number
  bounceSpeed?: number
}

function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t))
}

export class PlayerController extends Component {
  readonly moveSpeed: number
  readonly jumpSpeed: number
  readonly accelGround: number
  readonly accelAir: number
  readonly coyoteTime: number
  readonly jumpBufferTime: number
  readonly jumpCut: number
  readonly dashSpeed: number
  readonly dashDuration: number
  readonly dashCooldown: number
  readonly bounceSpeed: number

  private body: RigidBody | null = null
  private gameState: GameState | null = null
  private lastLives = 3
  private lastGrounded = 0
  private jumpBuffer = 0
  private cutDone = false
  private lastMoveDir = 0
  private facingDir = 1
  private dashTimer = 0
  private dashCooldownLeft = 0

  constructor(options: PlayerControllerOptions = {}) {
    super()
    this.moveSpeed = options.moveSpeed ?? 240
    this.jumpSpeed = options.jumpSpeed ?? 470
    this.accelGround = options.accelGround ?? 14
    this.accelAir = options.accelAir ?? 8
    this.coyoteTime = options.coyoteTime ?? 0.1
    this.jumpBufferTime = options.jumpBufferTime ?? 0.12
    this.jumpCut = options.jumpCut ?? 0.45
    this.dashSpeed = options.dashSpeed ?? 520
    this.dashDuration = options.dashDuration ?? 0.14
    this.dashCooldown = options.dashCooldown ?? 0.5
    this.bounceSpeed = options.bounceSpeed ?? 280
  }

  override onAttach(): void {
    this.body = this.entity.getComponent(RigidBody)
    const scene = this.entity.scene
    if (scene) {
      const state = scene.findByType(GameState)[0]
      this.gameState = state ?? null
      if (state) this.lastLives = state.lives
    }
  }

  override onUpdate(dt: number): void {
    const body = this.body
    const state = this.gameState
    const input = this.game.input
    if (!body || !input || !state) return

    if (state.phase !== 'playing') {
      body.velocity.x = 0
      return
    }

    this.dashCooldownLeft = Math.max(0, this.dashCooldownLeft - dt)
    if (body.onGround) {
      this.lastGrounded = 0
      this.cutDone = false
    } else {
      this.lastGrounded += dt
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt)

    this.checkRespawn(state)

    const left = input.isDown('a') || input.isDown('ArrowLeft')
    const right = input.isDown('d') || input.isDown('ArrowRight')
    const dir = (right ? 1 : 0) - (left ? 1 : 0)
    if (dir !== 0) {
      this.lastMoveDir = dir
      this.facingDir = dir
      if (this.dashTimer > 0 && Math.sign(body.velocity.x) !== dir) {
        body.velocity.x = dir * Math.abs(body.velocity.x)
      }
    }

    const accel =
      this.dashTimer > 0 ? 0 : body.onGround ? this.accelGround : this.accelAir
    const target = dir * this.moveSpeed
    body.velocity.x +=
      (target - body.velocity.x) * clamp01(accel * dt)

    if (
      this.dashCooldownLeft <= 0 &&
      this.dashTimer <= 0 &&
      input.isPressed('ShiftLeft')
    ) {
      const d = this.lastMoveDir !== 0 ? this.lastMoveDir : this.facingDir
      body.velocity.x = d * this.dashSpeed
      this.dashTimer = this.dashDuration
      this.dashCooldownLeft = this.dashCooldown
    }
    this.dashTimer = Math.max(0, this.dashTimer - dt)

    const jumpPressed =
      input.isPressed('Space') ||
      input.isPressed('ArrowUp') ||
      input.isPressed('w')
    if (jumpPressed) this.jumpBuffer = this.jumpBufferTime

    const canCoyote = this.lastGrounded <= this.coyoteTime
    if (this.jumpBuffer > 0 && canCoyote) {
      body.velocity.y = -this.jumpSpeed
      this.jumpBuffer = 0
      this.lastGrounded = this.coyoteTime + 1
      this.cutDone = false
    }

    const stillHolding =
      input.isDown('Space') ||
      input.isDown('ArrowUp') ||
      input.isDown('w')
    if (!stillHolding && body.velocity.y < 0 && !this.cutDone) {
      body.velocity.y *= this.jumpCut
      this.cutDone = true
    }
  }

  bounce(): void {
    const body = this.body
    if (!body) return
    body.velocity.y = -this.bounceSpeed
    this.cutDone = true
  }

  /** Direção em que o player está olhando (1 = direita, -1 = esquerda). */
  get facing(): number {
    return this.facingDir
  }

  /** Está no meio do dash (janela em que projéteis atravessam). */
  get dashing(): boolean {
    return this.dashTimer > 0
  }

  private checkRespawn(state: GameState): void {
    if (state.lives >= this.lastLives) return
    this.lastLives = state.lives
    this.entity.position.set(state.spawn.x, state.spawn.y)
    const body = this.body
    if (body) body.velocity.set(0, 0)
  }
}