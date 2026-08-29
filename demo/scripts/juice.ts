import { Component } from '../../src/core/component.ts'
import type { CameraShake } from '../../src/core/camera-shake.ts'
import type { Flash } from '../../src/core/ui/flash.ts'
import { GameState } from './game-state.ts'

export interface DamageJuiceOptions {
  shake: CameraShake
  flash: Flash
  /** Segundos de hitstop por dano. */
  freezeTime?: number
  shakePower?: number
  shakeDuration?: number
  flashIntensity?: number
  flashDuration?: number
}

/** Liga o "feel" do dano: hitstop + tremor de câmera + flash vermelho. */
export class DamageJuice extends Component {
  readonly shake: CameraShake
  readonly flash: Flash
  readonly freezeTime: number
  readonly shakePower: number
  readonly shakeDuration: number
  readonly flashIntensity: number
  readonly flashDuration: number

  private state: GameState | null = null
  private hooked: ((state: GameState) => void) | null = null

  constructor(options: DamageJuiceOptions) {
    super()
    this.shake = options.shake
    this.flash = options.flash
    this.freezeTime = options.freezeTime ?? 0.06
    this.shakePower = options.shakePower ?? 10
    this.shakeDuration = options.shakeDuration ?? 0.3
    this.flashIntensity = options.flashIntensity ?? 0.55
    this.flashDuration = options.flashDuration ?? 0.35
  }

  override onAttach(): void {
    const state = this.entity.scene?.findByType(GameState)[0] ?? null
    this.state = state
    if (state) {
      this.hooked = () => this.onHit()
      state.onDamage = this.hooked
    }
  }

  override onDestroy(): void {
    if (this.state && this.state.onDamage === this.hooked) {
      this.state.onDamage = null
    }
    this.state = null
    this.hooked = null
  }

  private onHit(): void {
    this.game.freeze(this.freezeTime)
    this.shake.poke(this.shakePower, this.shakeDuration)
    this.flash.flash('#ff3344', this.flashIntensity, this.flashDuration)
  }
}