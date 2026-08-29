import { Component } from '../../src/core/component.ts'
import { Bar } from '../../src/core/ui/bar.ts'
import { TextLabel } from '../../src/core/ui/text-label.ts'
import type { Scene } from '../../src/core/scene.ts'
import { GameState } from './game-state.ts'

function gameStateOf(scene: Scene): GameState | null {
  return scene.findByType(GameState)[0] ?? null
}

/** HUD composto pelos primitivas de UI (TextLabel + Bar). */
export class Hud extends Component {
  private gameState: GameState | null = null
  private unsubscribeFrameEnd: (() => void) | null = null

  private readonly hearts = new Bar({
    x: 8,
    y: 8,
    width: 84,
    height: 14,
    value: 3,
    max: 3,
    fill: '#e74c3c',
    background: '#2b3345',
    border: '#0d1018',
    segments: 3,
  })

  private readonly coins = new TextLabel('x 0', {
    x: 26,
    y: 32,
    size: 16,
    color: '#f6c445',
  })

  private readonly message = new TextLabel('', {
    x: 320,
    y: 170,
    size: 30,
    align: 'center',
  })

  override onAttach(): void {
    const scene = this.entity.scene
    if (!scene) return
    this.gameState = gameStateOf(scene)
    this.unsubscribeFrameEnd = this.game.events.on('frameEnd', () =>
      this.draw()
    )
  }

  override onDestroy(): void {
    this.unsubscribeFrameEnd?.()
    this.unsubscribeFrameEnd = null
  }

  private draw(): void {
    const renderer = this.game.renderer
    const state = this.gameState
    if (!renderer || !state) return

    this.hearts.value = state.lives
    this.hearts.render(renderer)

    this.coins.text = `x ${state.coins}`
    this.coins.render(renderer)

    if (state.phase !== 'playing') {
      const win = state.phase === 'win'
      this.message.text = win ? 'VOCE VENCEU!' : 'GAME OVER'
      this.message.color = win ? '#2ecc71' : '#e74c3c'
      this.message.render(renderer)
    }
  }
}