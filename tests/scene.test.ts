import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Scene } from '../src/core/scene.ts'
import { Entity } from '../src/core/entity.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { RecordingComponent } from './helpers/recording-component.ts'

function makeGame(): Game {
  return new Game({ clock: new FakeClock(16.6) })
}

test('add em cena ativa dispara onAttach imediato', () => {
  const game = makeGame()
  const scene = new Scene()
  game.loadScene(scene)

  const e = new Entity('hero')
  const c = new RecordingComponent()
  e.addComponent(c)
  assert.deepEqual(c.log, [])

  scene.add(e)
  assert.deepEqual(c.log, ['attach'])
  assert.equal(e.scene, scene)
})

test('addComponent em entidade viva da cena ativa dispara onAttach', () => {
  const game = makeGame()
  const scene = new Scene()
  game.loadScene(scene)
  const e = new Entity()
  scene.add(e)
  const c = new RecordingComponent()
  e.addComponent(c)
  assert.deepEqual(c.log, ['attach'])
})

test('remove dispara onDestroy e desanexa', () => {
  const game = makeGame()
  const scene = new Scene()
  game.loadScene(scene)
  const e = new Entity()
  const c = new RecordingComponent()
  e.addComponent(c)
  scene.add(e)
  c.log.length = 0

  scene.remove(e)
  assert.deepEqual(c.log, ['destroy'])
  assert.equal(c.isActive, false)
  assert.equal(e.scene, null)
  assert.equal(scene.entities.length, 0)
})

test('destroy() remove da cena e dispara onDestroy', () => {
  const game = makeGame()
  const scene = new Scene()
  game.loadScene(scene)
  const e = new Entity()
  const c = new RecordingComponent()
  e.addComponent(c)
  scene.add(e)
  c.log.length = 0

  e.destroy()
  assert.deepEqual(c.log, ['destroy'])
  assert.equal(scene.entities.length, 0)
})

test('findByName e findByType', () => {
  const game = makeGame()
  const scene = new Scene()
  game.loadScene(scene)
  const hero = new Entity('hero')
  const enemy = new Entity('enemy')
  hero.addComponent(new RecordingComponent())
  scene.add(hero)
  scene.add(enemy)

  assert.equal(scene.findByName('hero'), hero)
  assert.equal(scene.findByName('nada'), null)
  assert.equal(scene.findByType(RecordingComponent).length, 1)
})

test('update/draw propaga para todos os componentes', () => {
  const game = makeGame()
  const scene = new Scene()
  game.loadScene(scene)
  const a = new Entity('a')
  const b = new Entity('b')
  a.addComponent(new RecordingComponent())
  b.addComponent(new RecordingComponent())
  scene.add(a)
  scene.add(b)

  a.getComponent(RecordingComponent)!.log.length = 0
  b.getComponent(RecordingComponent)!.log.length = 0

  scene.update(2)
  scene.draw(3)
  const logA = a.getComponent(RecordingComponent)!.log
  const logB = b.getComponent(RecordingComponent)!.log
  assert.deepEqual(logA, ['update:2', 'draw:3'])
  assert.deepEqual(logB, ['update:2', 'draw:3'])
})

test('position default é próprio (sem aliasing entre entidades)', () => {
  const game = makeGame()
  const scene = new Scene()
  game.loadScene(scene)
  const a = new Entity()
  const b = new Entity()
  scene.add(a)
  scene.add(b)
  a.position.set(10, 20)
  assert.notEqual(a.position, b.position)
  assert.equal(b.position.x, 0)
  assert.equal(b.position.y, 0)
  assert.equal(a.position.x, 10)
  assert.equal(a.position.y, 20)
})