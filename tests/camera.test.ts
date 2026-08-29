import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Camera2D } from '../src/core/camera.ts'
import { Entity } from '../src/core/entity.ts'
import { Vec2 } from '../src/core/vec2.ts'
import { CountingRenderer } from './helpers/fake-renderer.ts'

test('sem follow a câmera fica parada', () => {
  const cam = new Camera2D(640, 480)
  cam.update(0.0166)
  assert.equal(cam.position.x, 0)
  assert.equal(cam.position.y, 0)
})

test('follow sem smooth trava na entidade', () => {
  const cam = new Camera2D(640, 480)
  const e = new Entity('alvo')
  e.position.set(100, 200)
  cam.follow(e)
  cam.update(0.0166)
  assert.equal(cam.position.x, 100)
  assert.equal(cam.position.y, 200)
})

test('follow com offset desloca o alvo', () => {
  const cam = new Camera2D(640, 480)
  const e = new Entity()
  e.position.set(50, 50)
  cam.follow(e, { offset: new Vec2(-20, 10) })
  cam.update(0.0166)
  assert.equal(cam.position.x, 30)
  assert.equal(cam.position.y, 60)
})

test('follow smooth interpola gradualmente', () => {
  const cam = new Camera2D(640, 480)
  const e = new Entity()
  e.position.set(1000, 0)
  cam.follow(e, { smooth: 0.5 })
  cam.update(0.0166)
  assert.ok(cam.position.x > 0 && cam.position.x < 1000)
  const first = cam.position.x
  cam.update(0.0166)
  assert.ok(cam.position.x > first && cam.position.x <= 1000)
})

test('clearFollow solta a câmera', () => {
  const cam = new Camera2D(640, 480)
  const e = new Entity()
  e.position.set(99, 99)
  cam.follow(e)
  cam.update(0.0166)
  cam.clearFollow()
  cam.update(0.0166)
  assert.equal(cam.position.x, 99)
  assert.equal(cam.position.y, 99)
})

test('setViewport e apply/pop aplicam transform', () => {
  const cam = new Camera2D(640, 480)
  const e = new Entity()
  e.position.set(320, 240)
  cam.follow(e)
  cam.update(0.0166)

  const renderer = new CountingRenderer()
  cam.apply(renderer)
  assert.equal(renderer.transformCount, 1)
  cam.pop(renderer)
  assert.equal(renderer.transformCount, 2)
})