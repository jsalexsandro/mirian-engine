import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Component } from '../src/core/component.ts'
import { Entity } from '../src/core/entity.ts'
import type { Sprite } from '../src/core/platform.ts'
import { Scene } from '../src/core/scene.ts'
import {
  FixedClock,
  HeadlessInput,
  HeadlessRenderer,
  createHeadlessGame,
} from '../src/platform/headless/index.ts'

const fakeSprite: Sprite = {
  width: 8,
  height: 8,
  draw() {},
}

class DrawProbe extends Component {
  override onDraw(): void {
    const renderer = this.game.renderer as HeadlessRenderer
    renderer.fillRect(1, 2, 3, 4, '#fff')
    renderer.drawSprite(fakeSprite, 5, 6, 7, 8, 2)
    renderer.pushTransform()
    renderer.popTransform()
  }
}

test('createHeadlessGame roda frames com clock fixo e registra draws', () => {
  const game = createHeadlessGame({ stepMs: 16.6, width: 320, height: 240 })
  game.loadScene(new Scene().add(new Entity('op').addComponent(new DrawProbe())))
  for (let i = 0; i < 60; i++) game.step()
  assert.equal(game.frame, 60)
  assert.ok(Math.abs(game.time - 1) < 0.01, 'tempo acumulado ≈ 1s')

  const renderer = game.renderer as HeadlessRenderer
  assert.ok(renderer.ops.includes('pushTransform'))
  assert.ok(renderer.ops.includes('popTransform'))
  assert.ok(
    renderer.ops.includes('fillRect 1 2 3 4 #fff'),
    'fillRect registrado com frame opcional'
  )
  assert.ok(
    renderer.ops.includes('drawSprite 5 6 7 8 2'),
    'drawSprite registra o frame índice 2'
  )
  assert.ok(renderer.width === 320 && renderer.height === 240)
})

test('FixedClock avança now pelo step', () => {
  const clock = new FixedClock(20)
  assert.equal(clock.tick(), 20)
  assert.equal(clock.tick(), 20)
  assert.equal(clock.now, 40)
})

test('HeadlessInput: down/pressed/tap/flush/mouse', () => {
  const input = new HeadlessInput()
  input.press('a')
  assert.equal(input.isDown('a'), true)
  assert.equal(input.isPressed('a'), true)
  input.flushFrame()
  assert.equal(input.isDown('a'), true)
  assert.equal(input.isPressed('a'), false)
  input.release('a')
  assert.equal(input.isDown('a'), false)
  input.tap('Space')
  assert.equal(input.isPressed('Space'), true)
  input.flushFrame()
  assert.equal(input.isPressed('Space'), false)
  input.moveMouse(10, 20)
  assert.equal(input.mouse.x, 10)
  assert.equal(input.mouse.y, 20)
})

test('criar jogo sem renderer/config explícita também funciona', () => {
  const game = createHeadlessGame()
  game.loadScene(new Scene())
  game.step()
  assert.equal(game.frame, 1)
})