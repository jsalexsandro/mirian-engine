import { Scene } from '../../src/core/scene.ts'
import type { DialogLine } from '../../src/core/ui/dialog-box.ts'
import { GameState } from './game-state.ts'
import { Talker } from './interact.ts'

const PRICE = 3

function gameStateOf(scene: Scene): GameState | null {
  return scene.findByType(GameState)[0] ?? null
}

/** Vendedor: cobra moedas por uma vida extra. Reusa o `TriggerZone` do mesmo
 * objeto para detectar o player e resolve a compra em escolhas de diálogo. */
export class Merchant extends Talker {
  constructor() {
    const shop: () => DialogLine[] = () => [
      {
        speaker: 'Vendedor',
        text: `Um elixir de vida por ${PRICE} moedas. Vai querer?`,
      },
      {
        text: 'O que você faz?',
        choices: [
          { label: `Comprar (${PRICE} moedas)` },
          { label: 'Não, obrigado' },
        ],
      },
    ]
    super({
      script: shop,
      hintLabel: `[E] Comprar`,
      onChoose: (index) => {
        if (index !== 0) return
        const scene = this.entity.scene
        const host = this.host
        const state = scene ? gameStateOf(scene) : null
        if (!host || !state) return
        if (state.lives >= state.maxLives) {
          host.open([
            {
              speaker: 'Vendedor',
              text: 'Você já está com a vida cheia, querida! Guarde suas moedas.',
            },
          ])
          return
        }
        if (state.spendCoins(PRICE)) {
          state.heal(1)
          host.open([
            {
              speaker: 'Vendedor',
              text: 'Excelente negócio! Uma vida a mais na sua conta.',
            },
          ])
        } else {
          host.open([
            {
              speaker: 'Vendedor',
              text: `Hmm... você só tem ${state.coins} moedas. Volte quando tiver ${PRICE}.`,
            },
          ])
        }
      },
    })
  }
}