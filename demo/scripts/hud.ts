import { Component } from '../../src/core/component.ts'
import type { Scene } from '../../src/core/scene.ts'
import { GameState } from './game-state.ts'

function gameStateOf(scene: Scene): GameState | null {
  return scene.findByType(GameState)[0] ?? null
}

export class Hud extends Component {
  private gameState: GameState | null = null
  private unsubscribeFrameEnd: (() => void) | null = null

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

    for (let i = 0; i < 3; i++) {
      const active = i < state.lives
      renderer.fillRect(10 + i * 22, 10, 16, 16, active ? '#e74c3c' : '#3d4b63')
    }

    renderer.fillCircle(10, 42, 7, '#f6c445')
    renderer.fillCircle(10, 42, 4, '#d9a62e')
    renderer.fillText(`x ${state.coins}`, 24, 35, 16, '#f6c445')

    if (state.phase === 'win') {
      renderer.fillText('VOCE VENCEU!', 240, 200, 32, '#2ecc71')
    } else if (state.phase === 'gameover') {
      renderer.fillText('GAME OVER', 240, 200, 32, '#e74c3c')
    }
  }
}