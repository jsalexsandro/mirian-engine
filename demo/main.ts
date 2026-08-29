import { createBrowserGame } from '../src/platform/browser/create-game.ts'
import { CanvasFitter } from '../src/platform/browser/fit.ts'
import { Camera2D } from '../src/core/camera.ts'
import { CameraShake } from '../src/core/camera-shake.ts'
import { Entity } from '../src/core/entity.ts'
import { GameFlow, Session } from '../src/core/game-flow.ts'
import type { LoadMapContext } from '../src/core/map/map-loader.ts'
import type { Renderer } from '../src/core/platform.ts'
import { Scene } from '../src/core/scene.ts'
import { Button } from '../src/core/ui/button.ts'
import { Flash } from '../src/core/ui/flash.ts'
import { PixelSpriteSheet } from '../src/platform/browser/pixel-sprite.ts'
import { buildLevel } from './scripts/build-level.ts'
import { makeSpriteSheets } from './scripts/sprite-sheets.ts'
import { GameState } from './scripts/game-state.ts'
import { Hud } from './scripts/hud.ts'
import { DamageJuice } from './scripts/juice.ts'
import { buildMenu } from './scripts/menu.ts'
import { canvasPointer } from './scripts/ui-helpers.ts'
import { ScreenUI } from './scripts/screen-ui.ts'
import type { MapData } from '../src/core/map/map-data.ts'
import level from './maps/level.mirian.ts'
import level2 from './maps/level2.mirian.ts'

const MAPS: Record<string, MapData> = { level, level2 }

const canvas = document.getElementById('game') as HTMLCanvasElement | null
if (!canvas) {
  throw new Error('Elemento <canvas id="game"> não encontrado')
}
const cvs = canvas as HTMLCanvasElement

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

const levelContext: LoadMapContext = {
  extras: {
    ...makeSpriteSheets(cvs),
  },
  spriteSheet: (sprite) => new PixelSpriteSheet(sprite, cvs),
}

const flowRef: { flow: GameFlow | null } = { flow: null }
const restartRef: { button: Button | null } = { button: null }

function buildLevelScene(name: string): Scene {
  const scene = buildLevel(
    camera,
    {
      worldWidth: 2400,
      worldHeight: 720,
      context: levelContext,
      hooks: {
        onWin: () => flowRef.flow?.completeLevel(),
      },
    },
    MAPS[name] ?? level
  )

  const player = scene.findByName('player')
  if (!player) {
    throw new Error('Cena sem player')
  }
  const shake = new CameraShake(camera, { power: 10, duration: 0.3 })
  player.addComponent(shake)

  const ui = new Entity('ui')
  const flash = new Flash({ width: 640, height: 480, screenSpace: true })
  const screen = new ScreenUI()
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
    onPress: () => flowRef.flow?.restartLevel(),
    pointer: canvasPointer(cvs, camera, game.input),
    screenSpace: true,
  })
  restartRef.button = restart
  screen.add(flash).add(restart)
  ui.addComponent(restart)
  ui.addComponent(screen)
  ui.addComponent(new Hud())
  ui.addComponent(new CanvasFitter({ width: 640, height: 480, mode: 'fill', camera }))
  scene.add(ui)
  return scene
}

// O botão de reinício só aparece fora de jogo (gameover/win).
game.events.on('frameEnd', () => {
  const restart = restartRef.button
  if (!restart) return
  const state = game.scene?.findByType(GameState)[0] ?? null
  restart.visible = state !== null && state.phase !== 'playing'
})

const session = new Session(['level', 'level2'])
const flow = new GameFlow(game, {
  session,
  loadLevel: (name) => buildLevelScene(name),
  loadMenu: () =>
    buildMenu(camera, {
      session,
      pointer: canvasPointer(cvs, camera, game.input),
      go: (index) => flowRef.flow?.toLevel(index),
    }),
})
flowRef.flow = flow
flow.start()
game.run()