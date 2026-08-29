import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Scene } from '../src/core/scene.ts'
import { Entity } from '../src/core/entity.ts'
import { AABBCollider, RigidBody } from '../src/core/physics.ts'
import { TriggerZone } from '../src/core/trigger-zone.ts'
import type { TriggerZoneOptions } from '../src/core/trigger-zone.ts'
import { FakeClock } from './helpers/fake-clock.ts'

function makeGame(scene: Scene): Game {
  const game = new Game({ clock: new FakeClock(16.6) })
  game.loadScene(scene)
  return game
}

function body(name = 'body'): Entity {
  return new Entity(name)
    .addComponent(new AABBCollider(20, 20))
    .addComponent(new RigidBody())
}

function zone(x: number, y: number, options: TriggerZoneOptions = {}): Entity {
  const z = new Entity('zone').addComponent(new TriggerZone(options))
  z.setPosition(x, y)
  return z
}

test('onEnter dispara ao tocar e onExit ao sair', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const z = zone(0, 0, { width: 40, height: 40 })
  const moves = body()
  moves.setPosition(0, 0)
  scene.add(z)
  scene.add(moves)

  const enters: string[] = []
  const exits: string[] = []
  z.getComponent(TriggerZone)!.onEnter = (e) => enters.push(e.name)
  z.getComponent(TriggerZone)!.onExit = (e) => exits.push(e.name)

  game.step()
  assert.deepEqual(enters, ['body'], 'entrou na zona')
  assert.deepEqual(exits, [], 'ainda dentro')

  moves.setPosition(60, 60)
  game.step()
  assert.deepEqual(exits, ['body'], 'saiu da zona')
})

test('default match ignora estáticos (sem RigidBody)', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const z = zone(0, 0, { width: 40, height: 40 })
  const rock = new Entity('rock').addComponent(new AABBCollider(20, 20))
  rock.setPosition(0, 0)
  scene.add(z)
  scene.add(rock)

  let fired = false
  z.getComponent(TriggerZone)!.onEnter = () => {
    fired = true
  }
  game.step()
  assert.equal(fired, false, 'estático não dispara por padrão')
})

test('match custom filtra por nome', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const z = zone(0, 0, { width: 40, height: 40, match: (e) => e.name === 'player' })
  const soldier = body()
  const hero = new Entity('player')
    .addComponent(new AABBCollider(20, 20))
    .addComponent(new RigidBody())
  soldier.setPosition(0, 0)
  hero.setPosition(0, 0)
  scene.add(z)
  scene.add(soldier)
  scene.add(hero)

  const enters: string[] = []
  z.getComponent(TriggerZone)!.onEnter = (e) => enters.push(e.name)
  game.step()
  assert.deepEqual(enters, ['player'], 'só o player disparou')
})

test('once dispara apenas uma vez na vida', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const z = zone(0, 0, { width: 40, height: 40, once: true })
  const moves = body()
  moves.setPosition(0, 0)
  scene.add(z)
  scene.add(moves)

  let count = 0
  z.getComponent(TriggerZone)!.onEnter = () => {
    count++
  }

  game.step()
  assert.equal(count, 1, 'primeira entrada dispara')

  moves.setPosition(60, 60)
  game.step()
  moves.setPosition(0, 0)
  game.step()
  assert.equal(count, 1, 'reeditada não redipara')
})

test('cooldown segura re-disparo e libera depois', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const z = zone(0, 0, { width: 40, height: 40, cooldown: 1 })
  const moves = body()
  moves.setPosition(0, 0)
  scene.add(z)
  scene.add(moves)

  let count = 0
  z.getComponent(TriggerZone)!.onEnter = () => {
    count++
  }

  game.step()
  assert.equal(count, 1, 'primeira entrada dispara')

  moves.setPosition(60, 60)
  game.step()
  moves.setPosition(0, 0)
  game.step()
  assert.equal(count, 1, 'cooldown ativo bloqueia re-disparo imediato')

  moves.setPosition(60, 60)
  for (let i = 0; i < 70; i++) game.step()
  moves.setPosition(0, 0)
  game.step()
  assert.equal(count, 2, 'após cooldown, nova entrada dispara')
})

test('zona expõe AABB centralizada na entity', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const z = zone(100, 200, { width: 40, height: 30 })
  scene.add(z)
  game.step()

  const aab = z.getComponent(TriggerZone)!.zone
  assert.equal(aab.x, 80, 'left = center - w/2')
  assert.equal(aab.y, 185, 'top = center - h/2')
  assert.equal(aab.width, 40)
  assert.equal(aab.height, 30)
})

test('isInside acompanha a entrada e saída', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const z = zone(0, 0, { width: 40, height: 40 })
  const moves = body()
  moves.setPosition(0, 0)
  scene.add(z)
  scene.add(moves)

  const tz = z.getComponent(TriggerZone)!
  game.step()
  assert.equal(tz.isInside(moves), true, 'dentro ao tocar')
  moves.setPosition(60, 60)
  game.step()
  assert.equal(tz.isInside(moves), false, 'fora ao sair')
})

test('AABBCollider.solid é mutável (base para portões)', () => {
  const c = new AABBCollider(10, 10)
  assert.equal(c.solid, true)
  c.solid = false
  assert.equal(c.solid, false)
})