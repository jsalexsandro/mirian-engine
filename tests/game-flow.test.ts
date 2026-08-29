import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Scene } from '../src/core/scene.ts'
import { FadeOverlay, GameFlow, Session } from '../src/core/game-flow.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'

function makeGame(): { game: Game; input: HeadlessInput } {
  const input = new HeadlessInput()
  const renderer = new HeadlessRenderer()
  return { game: new Game({ clock: new FakeClock(16.6), input, renderer }), input }
}

const SETTLE = 44 // frames para um fade completo (2 x 0.35s a 60fps)

function settle(game: Game, frames = SETTLE): void {
  for (let i = 0; i < frames; i += 1) game.step()
}

test('Session navega, marca vitórias e reseta', () => {
  const session = new Session(['level', 'level2'])
  assert.equal(session.current, 'level')
  assert.equal(session.hasNext, true)
  assert.equal(session.next(), true)
  assert.equal(session.current, 'level2')
  assert.equal(session.hasNext, false)
  assert.equal(session.next(), false)
  session.markCurrentCompleted()
  assert.equal(session.wins, 1)
  assert.equal(session.isCompleted('level2'), true)
  assert.equal(session.isCompleted('level'), false)
  assert.deepEqual(session.completed, ['level2'])
  assert.equal(session.goTo('level'), true)
  assert.equal(session.current, 'level')
  assert.equal(session.goTo('nao-existe'), false)
  assert.equal(session.current, 'level')
  session.reset()
  assert.equal(session.current, 'level')
  assert.equal(session.wins, 0)
})

test('Session recusa lista vazia', () => {
  assert.throws(() => new Session([]), /ao menos um nível/)
})

test('FadeOverlay desvanece até o alvo e dispara onDone uma única vez', () => {
  const overlay = new FadeOverlay({ duration: 0.1 })
  let done = 0
  overlay.fadeTo(1, { onDone: () => (done += 1) })
  overlay.update(0.05)
  assert.ok(overlay.alpha > 0 && overlay.alpha < 1)
  overlay.update(0.04)
  overlay.update(0.04)
  assert.equal(overlay.alpha, 1)
  assert.equal(overlay.covering, true)
  assert.equal(done, 1)
  overlay.update(0.05)
  assert.equal(done, 1, 'não re-dispara depois do fim')
  overlay.fadeTo(0)
  overlay.update(0.1)
  assert.equal(overlay.alpha, 0)
  assert.equal(overlay.covering, false)
})

test('FadeOverlay.render pinta a tela inteira só quando ativo', () => {
  const renderer = new HeadlessRenderer()
  const overlay = new FadeOverlay({ color: '#0b0e14' })
  overlay.render(renderer)
  assert.equal(renderer.ops.length, 0, 'alpha 0 não desenha')
  overlay.set(1)
  overlay.render(renderer)
  assert.equal(renderer.ops[0], 'fillRect 0 0 640 480 rgba(11,14,20,1)')
})

test('GameFlow começa no menu com fade e troca para o nível pedido', () => {
  const { game } = makeGame()
  const session = new Session(['a', 'b'])
  const calls = { level: 0, menu: 0 }
  const flow = new GameFlow(game, {
    session,
    loadLevel: () => {
      calls.level += 1
      return new Scene()
    },
    loadMenu: () => {
      calls.menu += 1
      return new Scene()
    },
  })
  flow.start()

  assert.equal(flow.overlay.alpha, 1, 'parte do preto')
  settle(game, 20)
  assert.equal(game.scene, null, 'ainda cobrindo (0.35s > 0.33s)')
  settle(game, 24)
  assert.equal(calls.menu, 1)
  assert.equal(flow.phase, 'menu')
  assert.equal(flow.current, null)
  assert.ok(game.scene, 'menu carregado')

  flow.toLevel(1)
  settle(game)
  assert.equal(calls.level, 1)
  assert.equal(flow.phase, 'level')
  assert.equal(flow.current, 'b')
  assert.equal(session.index, 1)

  flow.stop()
})

test('GameFlow.completeLevel marca a vitória e volta ao menu', () => {
  const { game } = makeGame()
  const session = new Session(['a'])
  const flow = new GameFlow(game, {
    session,
    loadLevel: () => new Scene(),
    loadMenu: () => new Scene(),
  })
  flow.start()
  settle(game)
  flow.toLevel(0)
  settle(game)
  assert.equal(flow.phase, 'level')

  flow.completeLevel()
  assert.equal(session.isCompleted('a'), true, 'marca antes do fade')
  settle(game)
  assert.equal(flow.phase, 'menu')
  assert.equal(flow.current, null)
  assert.equal(session.wins, 1)

  flow.stop()
})

test('GameFlow.restartLevel reconstrói o nível atual', () => {
  const { game } = makeGame()
  const session = new Session(['a'])
  let builds = 0
  const flow = new GameFlow(game, {
    session,
    loadLevel: () => {
      builds += 1
      return new Scene()
    },
    loadMenu: () => new Scene(),
  })
  flow.start()
  settle(game)
  flow.toLevel(0)
  settle(game)
  const first = builds

  flow.restartLevel()
  assert.equal(flow.current, 'a')
  settle(game)
  assert.equal(builds, first + 1, 'reinicia reconstruindo a cena')
  assert.equal(flow.current, 'a')

  flow.stop()
})

test('GameFlow ignora pedidos de troca durante a transição', () => {
  const { game } = makeGame()
  const session = new Session(['a', 'b'])
  const flow = new GameFlow(game, {
    session,
    loadLevel: (_name) => new Scene(),
    loadMenu: () => new Scene(),
  })
  flow.start()
  settle(game)

  flow.toLevel(0)
  flow.toLevel(1)
  settle(game)
  assert.equal(flow.current, 'a', 'segundo pedido ignorado (busy)')
  assert.equal(session.index, 0)

  flow.stop()
})

test('GameFlow.restartLevel no menu é inofensivo', () => {
  const { game } = makeGame()
  const flow = new GameFlow(game, {
    session: new Session(['a']),
    loadLevel: (_name) => new Scene(),
    loadMenu: () => new Scene(),
  })
  flow.start()
  settle(game)
  flow.restartLevel()
  settle(game, 5)
  assert.equal(flow.phase, 'menu')
  flow.stop()
})