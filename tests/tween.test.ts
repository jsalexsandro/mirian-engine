import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Easings, Tween, TweenVec } from '../src/core/tween.ts'
import { Vec2 } from '../src/core/vec2.ts'

test('Tween: valor linear progride de from a to', () => {
  const tw = new Tween(0, 100, 1)
  assert.equal(tw.value, 0)
  tw.update(0.5)
  assert.equal(tw.value, 50)
  tw.update(0.5)
  assert.equal(tw.value, 100)
  assert.equal(tw.done, true)
})

test('Tween: t usa easing; update além da duração trava no fim', () => {
  const tw = new Tween(0, 10, 1, { easing: Easings.easeOutCubic })
  tw.update(1)
  tw.update(5)
  assert.equal(tw.value, 10)
  assert.equal(tw.done, true)
  assert.equal(tw.t, 1)
})

test('Tween: duration <= 0 lança erro', () => {
  assert.throws(() => new Tween(0, 1, 0))
})

test('Tween: reset volta ao início', () => {
  const tw = new Tween(0, 10, 1)
  tw.update(0.7)
  tw.reset()
  assert.equal(tw.value, 0)
  assert.equal(tw.done, false)
})

test('Tween: loop recomeça do valor inicial', () => {
  const tw = new Tween(0, 10, 1, { loop: true })
  tw.update(1.2)
  assert.equal(tw.done, false)
  assert.equal(tw.value, 0, 'recomeçou do zero após o ciclo')
  tw.update(0.5)
  assert.equal(tw.value, 5, 'segue um novo ciclo')
})

test('Tween: yoyo volta do fim para o início', () => {
  const tw = new Tween(0, 10, 1, { yoyo: true })
  tw.update(1)
  assert.equal(tw.value, 10, 'chegou ao fim na ida')
  tw.update(0.5)
  assert.equal(tw.value, 5, 'metade da volta')
  tw.update(0.5)
  assert.equal(tw.value, 0, 'voltou ao início')
})

test('TweenVec: interpola entre dois pontos', () => {
  const tv = new TweenVec(new Vec2(0, 0), new Vec2(100, 200), 1)
  tv.update(0.5)
  const v = tv.value
  assert.equal(v.x, 50)
  assert.equal(v.y, 100)
  tv.update(0.5)
  tv.value
  assert.equal(tv.done, true)
  assert.equal(tv.value.x, 100)
})

test('Easings: linear é identidade e outBounce termina em 1', () => {
  assert.equal(Easings.linear(0.4), 0.4)
  assert.equal(Easings.easeOutBounce(1), 1)
  assert.equal(Easings.easeInOutQuad(0), 0)
  assert.equal(Easings.easeInOutQuad(1), 1)
})