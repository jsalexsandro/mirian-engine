import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Scene } from '../src/core/scene.ts'
import { Entity } from '../src/core/entity.ts'
import { AABBCollider, RigidBody } from '../src/core/physics.ts'
import { Vec2 } from '../src/core/vec2.ts'
import { Projectile } from '../src/core/projectile.ts'
import type { ProjectileOptions } from '../src/core/projectile.ts'
import { applyKnockback } from '../src/core/knockback.ts'
import { FakeClock } from './helpers/fake-clock.ts'

function makeGame(scene: Scene): Game {
  const game = new Game({ clock: new FakeClock(16.6) })
  game.loadScene(scene)
  return game
}

function bullet(
  x: number,
  y: number,
  options: ProjectileOptions = {}
): Entity {
  const b = new Entity('bullet')
    .addComponent(new AABBCollider(16, 16, undefined, false, false))
    .addComponent(new Projectile(options))
  b.setPosition(x, y)
  return b
}

function body(name: string, x: number, y: number): Entity {
  return new Entity(name)
    .addComponent(new AABBCollider(20, 20))
    .addComponent(new RigidBody())
    .setPosition(x, y)
}

test('projétil anda pela velocidade', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const b = bullet(100, 100, { velocity: new Vec2(60, 0) })
  scene.add(b)
  game.step()
  assert.ok(Math.abs(b.position.x - (100 + 60 * 0.0166)) < 0.001, 'x += vx*dt')
})

test('projétil expira na vida (onExpire) e é removido no frameEnd', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const b = bullet(100, 100, { lifetime: 0.08 })
  scene.add(b)
  let expired = 0
  b.getComponent(Projectile)!.onExpire = () => expired++

  for (let i = 0; i < 8; i++) game.step()
  assert.equal(expired, 1, 'expirou uma vez')
  assert.equal(b.scene, null, 'removido no frameEnd')
})

test('acerta alvo aprovado (RigidBody) e destrói', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const b = bullet(100, 100)
  const target = body('target', 100, 100)
  scene.add(b)
  scene.add(target)

  let hitName = ''
  b.getComponent(Projectile)!.onHit = (t) => {
    hitName = t.name
  }
  game.step()
  assert.equal(hitName, 'target', 'onHit disparou')
  assert.equal(b.scene, null, 'projétil some')
})

test('não acerta o dono nem estáticos', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const owner = body('owner', 100, 100)
  const rock = new Entity('rock')
    .addComponent(new AABBCollider(20, 20))
    .setPosition(100, 100)
  const b = bullet(100, 100, { owner, velocity: new Vec2(60, 0) })
  scene.add(owner)
  scene.add(rock)
  scene.add(b)

  let hits = 0
  b.getComponent(Projectile)!.onHit = () => hits++
  for (let i = 0; i < 5; i++) game.step()
  assert.equal(hits, 0, 'donos e estáticos passam batido')
  assert.notEqual(b.scene, null, 'projétil continua vivo')
})

test('filtro custom decide o alvo (estilo dash)', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const player = body('player', 100, 100)
  const b = bullet(100, 100, {
    velocity: new Vec2(0, 0),
    hit: (t) => t.name === 'player',
  })
  scene.add(player)
  scene.add(b)

  const hits: string[] = []
  b.getComponent(Projectile)!.onHit = (t) => hits.push(t.name)
  game.step()
  assert.deepEqual(hits, ['player'])
})

test('knockback empurra o RigidBody', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const hero = body('hero', 50, 50)
  scene.add(hero)
  game.step()
  const bodyCmp = hero.getComponent(RigidBody)!
  bodyCmp.velocity.set(0, 0)
  const applied = applyKnockback(hero, 200, -150)
  assert.equal(applied, true)
  assert.equal(bodyCmp.velocity.x, 200)
  assert.equal(bodyCmp.velocity.y, -150)
})

test('knockback respeita i-frames via predicate', () => {
  const scene = new Scene()
  const game = makeGame(scene)
  const hero = body('hero', 50, 50)
  scene.add(hero)
  game.step()
  const bodyCmp = hero.getComponent(RigidBody)!
  bodyCmp.velocity.set(0, 0)
  const applied = applyKnockback(hero, 200, -150, {
    invulnerable: () => true,
  })
  assert.equal(applied, false, 'i-frame ignora o golpe')
  assert.equal(bodyCmp.velocity.x, 0)
})

test('knockback com entity sem RigidBody não aplica', () => {
  const rock = new Entity('rock')
  const applied = applyKnockback(rock, 10, 10)
  assert.equal(applied, false)
})