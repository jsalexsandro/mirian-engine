import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Animation } from '../src/core/animation.ts'

test('índice avança com fps (dt em segundos)', () => {
  const anim = new Animation(4, { fps: 10 })
  assert.equal(anim.index, 0)
  anim.update(0.15)
  assert.equal(anim.index, 1)
  anim.update(0.15)
  assert.equal(anim.index, 3)
})

test('loop: índice volta ao início', () => {
  const anim = new Animation(4, { fps: 10, loop: true })
  anim.update(0.5)
  assert.equal(anim.index, 1)
  anim.update(0.001)
  assert.equal(anim.index, 1)
})

test('sem loop: finished trava no último frame', () => {
  const anim = new Animation(3, { fps: 10, loop: false })
  anim.update(0.3)
  assert.equal(anim.finished, true)
  assert.equal(anim.index, 2)
  anim.update(1)
  assert.equal(anim.index, 2, 'não avança após terminar')
})

test('finished congela o tempo até reset', () => {
  const anim = new Animation(3, { fps: 10, loop: false })
  anim.update(0.3)
  assert.equal(anim.finished, true)
  anim.reset()
  assert.equal(anim.finished, false)
  assert.equal(anim.index, 0)
})

test('duration e progress', () => {
  const anim = new Animation(6, { fps: 12 })
  assert.equal(anim.duration, 0.5)
  anim.update(0.25)
  assert.ok(Math.abs(anim.progress - 0.5) < 0.001)
})

test('frames inválido lança erro', () => {
  assert.throws(() => new Animation(0))
})