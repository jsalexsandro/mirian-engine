import { createBrowserGame } from '../src/platform/browser/create-game.ts'
import { CanvasFitter } from '../src/platform/browser/fit.ts'
import { Camera2D } from '../src/core/camera.ts'
import { Entity } from '../src/core/entity.ts'
import type { Renderer } from '../src/core/platform.ts'
import { PixelSpriteSheet } from '../src/platform/browser/pixel-sprite.ts'
import { buildLevel } from './scripts/build-level.ts'
import { makeSpriteSheets } from './scripts/sprite-sheets.ts'
import { GameState } from './scripts/game-state.ts'
import { Hud } from './scripts/hud.ts'

const canvas = document.getElementById('game') as HTMLCanvasElement | null
if (!canvas) {
  throw new Error('Elemento <canvas id="game"> não encontrado')
}

const game = createBrowserGame(canvas)
const camera = new Camera2D(canvas.width, canvas.height)

game.events.on('frameStart', () => {
  const renderer = game.renderer as Renderer
  renderer.clear('#151a25')
  camera.apply(renderer)
})
game.events.on('frameEnd', () => {
  camera.pop(game.renderer as Renderer)
})

const scene = buildLevel(camera, {
  worldWidth: 2400,
  worldHeight: 720,
  context: {
    extras: {
      ...makeSpriteSheets(canvas),
    },
    spriteSheet: (sprite) => new PixelSpriteSheet(sprite, canvas),
  },
})
scene.add(
  new Entity('ui')
    .addComponent(new Hud())
    .addComponent(
      new CanvasFitter({ width: 640, height: 480, mode: 'fill', camera })
    )
)

let scheduledOnce = false
game.events.on('frameEnd', () => {
  if (scheduledOnce) return
  const sceneRef = game.scene
  const state = sceneRef?.findByType(GameState)[0]
  if (!state || state.phase === 'playing') return
  scheduledOnce = true
  window.setTimeout(() => window.location.reload(), 2000)
})

game.loadScene(scene)
game.run()