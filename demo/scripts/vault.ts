import { Component } from '../../src/core/component.ts'
import { Entity } from '../../src/core/entity.ts'
import { AABBCollider } from '../../src/core/physics.ts'
import { TriggerZone } from '../../src/core/trigger-zone.ts'
import { CoinPickup } from './pickups.ts'
import { GameState } from './game-state.ts'

const LOCKED_COLOR = '#7f8c8d'
const OPEN_COLOR = '#f1c40f'

/**
 * Cofre: exige N moedas para abrir (paga e cuspe moedas como recompensa).
 * Disparado por um TriggerZone na mesma entity ao entrar no alcance.
 */
export class Vault extends Component {
  readonly cost: number
  readonly reward = 3
  state: 'locked' | 'open' | 'collected' = 'locked'

  private zone: TriggerZone | null = null
  private stateComp: GameState | null = null
  private spawned = false

  constructor(cost: number) {
    super()
    this.cost = cost
  }

  override onAttach(): void {
    const scene = this.entity.scene
    if (!scene) return
    this.zone = this.entity.getComponent(TriggerZone)
    this.stateComp = scene.findByType(GameState)[0] ?? null
    if (!this.zone) return
    this.zone.onEnter = (): void => this.tryUnlock()
  }

  private tryUnlock(): void {
    const state = this.stateComp
    if (!state || this.state !== 'locked') return
    if (!state.spendCoins(this.cost)) return
    this.state = 'open'
    this.spawnRewards()
  }

  private spawnRewards(): void {
    const scene = this.entity.scene
    if (!scene || this.spawned) return
    this.spawned = true
    for (let i = 0; i < this.reward; i++) {
      const coin = new Entity(`vault-coin-${i}`)
        .addComponent(new AABBCollider(20, 20))
        .addComponent(new CoinPickup())
      coin.setPosition(
        this.entity.position.x - 12 + i * 12,
        this.entity.position.y - 14
      )
      scene.add(coin)
    }
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    const p = this.entity.position
    const color = this.state === 'locked' ? LOCKED_COLOR : OPEN_COLOR
    renderer.fillRect(p.x - 22, p.y - 26, 44, 34, color)
    renderer.fillRect(p.x - 17, p.y - 21, 12, 12, this.state === 'locked' ? '#34495e' : '#27ae60')
    renderer.fillRect(p.x + 2, p.y - 19, 16, 24, '#2c3e50')
    renderer.fillRect(p.x + 2, p.y - 14, 16, 3, this.state === 'locked' ? '#e74c3c' : '#2ecc71')
  }
}