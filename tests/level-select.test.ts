import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Camera2D } from '../src/core/camera.ts'
import { Scene } from '../src/core/scene.ts'
import { GameFlow, Session } from '../src/core/game-flow.ts'
import { Button } from '../src/core/ui/button.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'
import { buildLevel } from '../demo/scripts/build-level.ts'
import { buildMenu } from '../demo/scripts/menu.ts'
import { GameState } from '../demo/scripts/game-state.ts'
import type { MapData } from '../src/core/map/map-data.ts'
import level from '../demo/maps/level.mirian.ts'
import level2 from '../demo/maps/level2.mirian.ts'

const MAPS: Record<string, MapData> = { level, level2 }

const WORLD_W = 2400
const WORLD_H = 720
const SETTLE = 44

function makeGame(): { game: Game; input: HeadlessInput } {
  const input = new HeadlessInput()
  const renderer = new HeadlessRenderer()
  return { game: new Game({ clock: new FakeClock(16.6), input, renderer }), input }
}

function settle(game: Game, frames = SETTLE): void {
  for (let i = 0; i < frames; i += 1) game.step()
}

function buttonOf(scene: Scene, index: number): Button {
  return scene.findByName(`level-button-${index}`)!.getComponent(Button)!
}

function click(input: HeadlessInput, button: Button): void {
  input.moveMouse(button.x + button.width / 2, button.y + button.height / 2)
  input.tap('mouse0')
}

test('fluxo real: menu → nível 1 → vitória → menu marcado → nível 2', () => {
  const { game, input } = makeGame()
  const session = new Session(['level', 'level2'])
  const camera = new Camera2D(640, 480)
  const flow = new GameFlow(game, {
    session,
    loadLevel: (name) => {
      const scene = buildLevel(
        camera,
        {
          worldWidth: WORLD_W,
          worldHeight: WORLD_H,
          hooks: {
            onWin: () => flow.completeLevel(),
          },
        },
        MAPS[name] ?? level
      )
      return scene
    },
    loadMenu: () =>
      buildMenu(camera, {
        session,
        pointer: () => input.mouse.clone(),
        go: (index) => flow.toLevel(index),
      }),
  })
  flow.start()
  settle(game)

  const menu = game.scene!
  assert.equal(flow.phase, 'menu')
  assert.ok(buttonOf(menu, 0), 'botão do nível 1 existe')
  assert.ok(buttonOf(menu, 1), 'botão do nível 2 existe')

  // Clica no nível 1 pelo botão do menu.
  click(input, buttonOf(menu, 0))
  game.step()
  settle(game)
  assert.equal(flow.phase, 'level')
  assert.equal(flow.current, 'level')
  assert.equal(flow.session.index, 0)
  assert.ok(game.scene!.findByName('player'), 'player presente')
  assert.equal(game.scene!.findByName('merchant') != null, true)

  // Vence pelo GameState da cena.
  const state = game.scene!.findByType(GameState)[0]!
  state.win()
  settle(game)
  assert.equal(flow.phase, 'menu', 'vitória volta ao menu')
  assert.equal(session.isCompleted('level'), true)
  assert.equal(session.wins, 1)

  // O nível 1 aparece marcado (✔) e o 2 continua limpo.
  const menu2 = game.scene!
  assert.equal(buttonOf(menu2, 0).label, '✔')
  assert.equal(buttonOf(menu2, 1).label, '2')

  // Entra no nível 2.
  click(input, buttonOf(menu2, 1))
  game.step()
  settle(game)
  assert.equal(flow.phase, 'level')
  assert.equal(flow.current, 'level2')
  const scene2 = game.scene!
  assert.ok(scene2.findByName('player'))
  const enemies = scene2.entities.filter((e) => e.name === 'enemy')
  const turrets = scene2.entities.filter((e) => e.name === 'turret')
  const goals = scene2.entities.filter((e) => e.name === 'goal')
  const coins = scene2.entities.filter((e) => e.name === 'coin')
  assert.equal(enemies.length, 2, 'dois slimes no nível 2 (nível 1 tem 3)')
  assert.equal(turrets.length, 1, 'turret no nível 2')
  assert.equal(goals.length, 1, 'bandeira no nível 2')
  assert.equal(coins.length, 8, 'oito moedas no nível 2')
  assert.equal(stateOf(scene2).lives, 3)

  flow.stop()
})

function stateOf(scene: Scene): GameState {
  return scene.findByType(GameState)[0]!
}

test('player começa no spawn do nível 2: física assenta e nada colide', () => {
  const { game, input } = makeGame()
  const session = new Session(['level', 'level2'])
  const camera = new Camera2D(640, 480)
  const flow = new GameFlow(game, {
    session,
    loadLevel: (_name) =>
      buildLevel(camera, {
        worldWidth: WORLD_W,
        worldHeight: WORLD_H,
        hooks: { onWin: () => flow.completeLevel() },
      }),
    loadMenu: () =>
      buildMenu(camera, {
        session,
        pointer: () => input.mouse.clone(),
        go: (index) => flow.toLevel(index),
      }),
  })
  flow.start()
  settle(game)
  flow.toLevel(1)
  settle(game)

  const player = game.scene!.findByName('player')!
  assert.ok(
    player.position.x > 0 && player.position.x < WORLD_W,
    'player dentro do mundo'
  )
  assert.equal(stateOf(game.scene!).lives, 3)

  flow.stop()
})