import { createBrowserGame } from '../src/platform/browser/create-game.ts'
import { CanvasFitter } from '../src/platform/browser/fit.ts'
import { Camera2D } from '../src/core/camera.ts'
import { CameraShake } from '../src/core/camera-shake.ts'
import { Entity } from '../src/core/entity.ts'
import { Vec2 } from '../src/core/vec2.ts'
import type { Renderer } from '../src/core/platform.ts'
import { Button } from '../src/core/ui/button.ts'
import { Flash } from '../src/core/ui/flash.ts'
import { PixelSpriteSheet } from '../src/platform/browser/pixel-sprite.ts'
import { buildLevel } from './scripts/build-level.ts'
import { makeSpriteSheets } from './scripts/sprite-sheets.ts'
import { GameState } from './scripts/game-state.ts'
import { Hud } from './scripts/hud.ts'
import { DamageJuice } from './scripts/juice.ts'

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

const player = scene.findByName('player')
if (!player) {
  throw new Error('Cena sem player')
}
const shake = new CameraShake(camera, { power: 10, duration: 0.3 })
player.addComponent(shake)

const ui = new Entity('ui')
const flash = new Flash({ width: 640, height: 480 })
ui.addComponent(flash)
ui.addComponent(new DamageJuice({ shake, flash }))
const restart = new Button({
  x: 220,
  y: 220,
  width: 200,
  height: 42,
  label: 'RECOMEÇAR',
  size: 16,
  fill: '#2b3345',
  hover: '#3d4b63',
  textColor: '#ffffff',
  border: '#0d1018',
  keyHeld: 'r',
  onPress: () => window.location.reload(),
  pointer: () => {
    const input = game.input
    if (!input) return null
    const rect = canvas.getBoundingClientRect()
    const m = input.mouse
    return new Vec2(
      ((m.x - rect.left) / Math.max(1, rect.width)) * 640,
      ((m.y - rect.top) / Math.max(1, rect.height)) * 480
    )
  },
})
ui.addComponent(restart)
ui.addComponent(new Hud())
ui.addComponent(new CanvasFitter({ width: 640, height: 480, mode: 'fill', camera }))
scene.add(ui)

game.events.on('frameEnd', () => {
  const state = game.scene?.findByType(GameState)[0] ?? null
  restart.visible = state !== null && state.phase !== 'playing'
})

game.loadScene(scene)
game.run()