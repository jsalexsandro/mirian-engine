import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Entity } from '../src/core/entity.ts'
import { Game } from '../src/core/game.ts'
import {
  AABBCollider,
  PhysicsWorld,
  RigidBody,
} from '../src/core/physics.ts'
import { Scene } from '../src/core/scene.ts'
import { Vec2 } from '../src/core/vec2.ts'
import { FakeClock } from './helpers/fake-clock.ts'

const FLOOR_Y = 760

function makeWorld(gravityY = 980): {
  game: Game
  scene: Scene
  player: Entity
  body: RigidBody
} {
  const scene = new Scene()
  const game = new Game({ clock: new FakeClock(16.6) })

  scene.add(
    new Entity('physics').addComponent(
      new PhysicsWorld({ gravity: new Vec2(0, gravityY) })
    )
  )

  const floor = new Entity('floor').addComponent(new AABBCollider(800, 40))
  floor.setPosition(400, FLOOR_Y + 20)
  scene.add(floor)

  const player = new Entity('player')
    .addComponent(new AABBCollider(32, 32))
    .addComponent(new RigidBody())
  player.setPosition(400, 400)
  scene.add(player)

  game.loadScene(scene)
  const body = player.getComponent(RigidBody)!
  return { game, scene, player, body }
}

test('gravidade leva o corpo ao chão e zera a velocidade de queda', () => {
  const { game, body } = makeWorld()
  for (let i = 0; i < 120; i++) game.step()
  assert.equal(body.onGround, true)
  assert.equal(body.velocity.y, 0)
  assert.ok(Math.abs(body.entity.position.y - (FLOOR_Y - 16)) < 2)
})

test('pulo: sobe e depois volta ao chão', () => {
  const { game, body, player } = makeWorld()
  for (let i = 0; i < 120; i++) game.step()
  assert.equal(body.onGround, true)

  body.setVelocity(0, -460)
  let minY = player.position.y
  for (let i = 0; i < 200; i++) {
    game.step()
    if (!body.onGround) minY = Math.min(minY, player.position.y)
  }
  assert.ok(minY < FLOOR_Y - 16 - 30, 'subiu após o pulo')
  assert.equal(body.onGround, true, 'voltou ao chão')
  assert.equal(body.velocity.y, 0)
})

test('teto: corpo subindo encosta e não atravessa', () => {
  const scene = new Scene()
  const game = new Game({ clock: new FakeClock(16.6) })
  scene.add(
    new Entity('physics').addComponent(new PhysicsWorld({ gravity: Vec2.ZERO }))
  )

  const ceiling = new Entity('topo').addComponent(new AABBCollider(200, 16))
  ceiling.setPosition(400, 100)
  scene.add(ceiling)

  const player = new Entity('player')
    .addComponent(new AABBCollider(32, 32))
    .addComponent(new RigidBody())
  player.setPosition(400, 300)
  scene.add(player)
  game.loadScene(scene)

  const body = player.getComponent(RigidBody)!
  body.setVelocity(0, -400)
  let hitCeiling = false
  for (let i = 0; i < 120; i++) {
    game.step()
    if (body.onCeiling) hitCeiling = true
  }
  assert.equal(hitCeiling, true, 'encostou no teto ao subir')
  assert.equal(body.velocity.y, 0)
  const b = player.getComponent(AABBCollider)!.getAABB()
  assert.ok(b.top >= 100 - 0.01, 'topo do corpo não entra no teto')
})

test('parede: empurrar na lateral para com onWallRight', () => {
  const scene = new Scene()
  const game = new Game({ clock: new FakeClock(16.6) })
  scene.add(
    new Entity('physics').addComponent(new PhysicsWorld({ gravity: Vec2.ZERO }))
  )

  const wall = new Entity('wall').addComponent(new AABBCollider(40, 800))
  wall.setPosition(200, 400)
  scene.add(wall)

  const player = new Entity('player')
    .addComponent(new AABBCollider(32, 32))
    .addComponent(new RigidBody())
  player.setPosition(100, 400)
  scene.add(player)
  game.loadScene(scene)

  const body = player.getComponent(RigidBody)!
  body.setVelocity(300, 0)
  let hitWall = false
  for (let i = 0; i < 30; i++) {
    game.step()
    if (body.onWallRight) hitWall = true
  }
  assert.equal(hitWall, true, 'encostou na parede ao empurrar')
  assert.ok(Math.abs(player.position.x - 164) < 0.01, 'parou colado na parede')
})

test('corpo fixed não se move com gravidade', () => {
  const scene = new Scene()
  const game = new Game({ clock: new FakeClock(16.6) })
  scene.add(new Entity('physics').addComponent(new PhysicsWorld()))

  const block = new Entity('bloco')
    .addComponent(new AABBCollider(40, 40))
    .addComponent(new RigidBody({ fixed: true }))
  block.setPosition(300, 300)
  scene.add(block)
  game.loadScene(scene)

  const body = block.getComponent(RigidBody)!
  body.setVelocity(0, 500)
  for (let i = 0; i < 30; i++) game.step()
  assert.equal(block.position.y, 300, 'fixed não cai')
  assert.equal(body.onGround, false)
})

test('swift: corpo veloz atravessa estrutura e para no chão (swept)', () => {
  const scene = new Scene()
  const game = new Game({ clock: new FakeClock(16.6) })
  scene.add(new Entity('physics').addComponent(new PhysicsWorld()))

  const floor = new Entity('floor').addComponent(new AABBCollider(800, 40))
  floor.setPosition(400, FLOOR_Y + 20)
  scene.add(floor)

  const player = new Entity('player')
    .addComponent(new AABBCollider(32, 32))
    .addComponent(new RigidBody({ maxFallSpeed: 5000 }))
  player.setPosition(400, 300)
  scene.add(player)
  game.loadScene(scene)

  const body = player.getComponent(RigidBody)!
  body.setVelocity(0, 4000)
  for (let i = 0; i < 20; i++) game.step()
  assert.equal(body.onGround, true, 'caiu de ponta-cabeça e parou no chão')
  assert.equal(body.velocity.y, 0)
})

test('AABBCollider.getAABB centraliza em entity.position com offset', () => {
  const player = new Entity().addComponent(
    new AABBCollider(20, 14, new Vec2(2, 3))
  )
  player.setPosition(100, 200)
  const a = player.getComponent(AABBCollider)!.getAABB()
  assert.equal(a.x, 100 + 2 - 10)
  assert.equal(a.y, 200 + 3 - 7)
  assert.equal(a.width, 20)
  assert.equal(a.height, 14)
})