import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Entity } from '../src/core/entity.ts'
import { Scene } from '../src/core/scene.ts'
import { Flash } from '../src/core/ui/flash.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'

function rig(): { game: Game; renderer: HeadlessRenderer; flash: Flash } {
  const renderer = new HeadlessRenderer()
  const game = new Game({
    clock: new FakeClock(16.6),
    input: new HeadlessInput(),
    renderer,
  })
  const scene = new Scene()
  const flash = new Flash({ width: 640, height: 480, duration: 0.2 })
  scene.add(new Entity('ui').addComponent(flash))
  game.loadScene(scene)
  return { game, renderer, flash }
}

test('Flash acende, desenha rgba e desvanece até sumir', () => {
  const { game, renderer, flash } = rig()
  assert.equal(flash.active, false)
  flash.flash('#ff3344', 0.8)
  game.step()
  assert.ok(
    renderer.ops.some((o) => o.includes('rgba(255,51,68')),
    'desenhou o flash com alpha'
  )
  assert.equal(flash.active, true, 'ativo durante o fade')

  for (let i = 0; i < 60; i++) game.step()
  assert.equal(flash.active, false, 'flash expirou')
  const lenAfterExpiry = renderer.ops.length
  for (let i = 0; i < 10; i++) game.step()
  assert.equal(
    renderer.ops.length,
    lenAfterExpiry,
    'parou de desenhar após expirar'
  )
})

test('Flash: nova chamada reacende enquanto ativo', () => {
  const { game, renderer, flash } = rig()
  flash.flash('#00ff00', 0.5)
  game.step()
  flash.flash('#00ff00', 0.5)
  game.step()
  const ops = renderer.ops.filter((o) => o.includes('rgba(0,255,0'))
  assert.ok(ops.length >= 2, 'reacendeu e desenhou de novo')
})