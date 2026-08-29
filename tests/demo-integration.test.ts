import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Camera2D } from '../src/core/camera.ts'
import { AABBCollider, PhysicsWorld, RigidBody } from '../src/core/physics.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { buildLevel } from '../demo/scripts/build-level.ts'

test('player permanece dentro das paredes após 300 frames (headless)', () => {
  const game = new Game({ clock: new FakeClock(16.6) })
  const scene = buildLevel(new Camera2D(640, 480), {
    worldWidth: 1200,
    worldHeight: 800,
  })
  game.loadScene(scene)

  const player = scene.findByName('player')
  assert.ok(player, 'entidade player criada')
  const box = player.getComponent(AABBCollider)!
  const body = player.getComponent(RigidBody)!

  assert.ok(scene.findByType(PhysicsWorld).length > 0, 'PhysicsWorld presente')

  for (let i = 0; i < 300; i++) game.step()

  assert.equal(body.onGround, true, 'player em repouso no chão')
  const a = box.getAABB()
  assert.ok(a.right <= 1200 + 0.01, 'não atravessa a parede direita')
  assert.ok(a.left >= -0.01, 'não atravessa a parede esquerda')
  assert.ok(a.top >= -0.01, 'não atravessa a parede do topo')
  assert.ok(a.bottom <= 800 + 0.01, 'não atravessa a parede da base')

  for (const wall of scene.findByType(AABBCollider)) {
    if (wall === box) continue
    assert.equal(wall.getAABB().overlaps(a), false)
  }
})