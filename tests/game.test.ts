import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Scene } from '../src/core/scene.ts'
import { Entity } from '../src/core/entity.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { CountingRenderer } from './helpers/fake-renderer.ts'
import { RecordingComponent } from './helpers/recording-component.ts'

test('loadScene define a cena e emite sceneChange (from null)', () => {
  const game = new Game({ clock: new FakeClock() })
  const scene = new Scene()
  const seen: Array<{ from: unknown; to: unknown }> = []
  game.events.on('sceneChange', (e) => seen.push(e))

  game.loadScene(scene)
  assert.equal(game.scene, scene)
  assert.equal(scene.game, game)
  assert.equal(scene.isActive, true)
  assert.deepEqual(seen, [{ from: null, to: scene }])
})

test('nova loadScene encerra a antiga e ativa a nova', () => {
  const game = new Game({ clock: new FakeClock() })
  const first = new Scene()
  const second = new Scene()
  const order: string[] = []
  first.onExit = () => order.push('first-exit')
  second.onEnter = () => order.push('second-enter')

  game.loadScene(first)
  game.loadScene(second)

  assert.equal(game.scene, second)
  assert.equal(first.isActive, false)
  assert.equal(second.isActive, true)
  assert.deepEqual(order, ['first-exit', 'second-enter'])
})

test('loadScene com a mesma cena é no-op', () => {
  const game = new Game({ clock: new FakeClock() })
  const scene = new Scene()
  let enters = 0
  scene.onEnter = () => enters++
  game.loadScene(scene)
  game.loadScene(scene)
  assert.equal(enters, 1)
})

test('trocar cena destroi componentes antigos e anexa os novos', () => {
  const game = new Game({ clock: new FakeClock() })
  const first = new Scene()
  const second = new Scene()
  const oldC = new RecordingComponent()
  const newC = new RecordingComponent()
  const oldE = new Entity('velho')
  const newE = new Entity('novo')
  oldE.addComponent(oldC)
  newE.addComponent(newC)
  first.add(oldE)
  game.loadScene(first)

  second.add(newE)
  game.loadScene(second)

  assert.deepEqual(oldC.log, ['attach', 'destroy'])
  assert.deepEqual(newC.log, ['attach'])
  assert.equal(game.scene, second)
})

test('unloadScene limpa a cena e emite to null', () => {
  const game = new Game({ clock: new FakeClock() })
  const scene = new Scene()
  game.loadScene(scene)
  const seen: unknown[] = []
  game.events.on('sceneChange', (e) => seen.push(e.to))

  game.unloadScene()
  assert.equal(game.scene, null)
  assert.equal(scene.isActive, false)
  assert.deepEqual(seen, [null])
})

test('step() usa dt do clock com clamp em maxDeltaTime', () => {
  const clock = new FakeClock()
  const game = new Game({ clock, maxDeltaTime: 100 })
  const got: number[] = []
  const c = new RecordingComponent()
  c.onUpdate = (dt) => got.push(dt)
  const e = new Entity()
  e.addComponent(c)
  const scene = new Scene()
  scene.add(e)
  game.loadScene(scene)

  game.step()
  game.step()
  assert.deepEqual(got, [0.0166, 0.0166])

  got.length = 0
  clock.step = 5000
  game.step()
  assert.deepEqual(got, [0.1])
  assert.equal(game.frame, 3)
})

test('frames emitem frameStart e frameEnd na ordem', () => {
  const game = new Game({ clock: new FakeClock() })
  const order: string[] = []
  game.events.on('frameStart', () => order.push('start'))
  game.events.on('frameEnd', () => order.push('end'))
  const scene = new Scene()
  game.loadScene(scene)
  game.step()
  assert.deepEqual(order, ['start', 'end'])
})

test('sem renderer o onDraw não roda', () => {
  const game = new Game({ clock: new FakeClock() })
  const c = new RecordingComponent()
  const e = new Entity()
  e.addComponent(c)
  const scene = new Scene()
  scene.add(e)
  game.loadScene(scene)
  c.log.length = 0

  game.step()
  assert.deepEqual(c.log, ['update:0.0166'])
})

test('com renderer o onDraw roda após o update', () => {
  const game = new Game({
    clock: new FakeClock(),
    renderer: new CountingRenderer(),
  })
  const c = new RecordingComponent()
  const e = new Entity()
  e.addComponent(c)
  const scene = new Scene()
  scene.add(e)
  game.loadScene(scene)
  c.log.length = 0

  game.step()
  assert.deepEqual(c.log, ['update:0.0166', 'draw:0.0166'])
})