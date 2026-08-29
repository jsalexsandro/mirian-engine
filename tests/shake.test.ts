import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Entity } from '../src/core/entity.ts'
import { Scene } from '../src/core/scene.ts'
import { Camera2D } from '../src/core/camera.ts'
import { CameraShake } from '../src/core/camera-shake.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'

test('CameraShake: poke injeta offset decrescente e zera ao terminar', () => {
  const camera = new Camera2D()
  const renderer = new HeadlessRenderer()
  const game = new Game({
    clock: new FakeClock(16.6),
    input: new HeadlessInput(),
    renderer,
  })
  const scene = new Scene()
  const cam = new Entity('cam').addComponent(
    new CameraShake(camera, { random: () => 1 })
  )
  scene.add(cam)
  game.loadScene(scene)

  const shake = cam.getComponent(CameraShake)!
  assert.equal(shake.trauma, 0)
  shake.poke(10, 0.3)
  game.step()
  assert.equal(shake.trauma > 0, true)
  assert.ok(camera.shakeOffset.x > 0, 'offset aplicado no primeiro frame')
  const firstX = camera.shakeOffset.x
  assert.ok(firstX > 0 && firstX <= 10, 'amplitude < potência no 1º frame (já decaiu)')

  game.step()
  assert.ok(
    camera.shakeOffset.x < firstX,
    'amplitude decai com o tempo'
  )

  for (let i = 0; i < 40; i++) game.step()
  assert.equal(shake.trauma, 0, 'tremor expira')
  assert.equal(camera.shakeOffset.x, 0, 'offset zerado ao acabar')
  assert.equal(camera.shakeOffset.y, 0)
})

