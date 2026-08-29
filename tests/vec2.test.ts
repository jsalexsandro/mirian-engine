import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Vec2 } from '../src/core/vec2.ts'

function assertVec(v: Vec2, x: number, y: number): void {
  assert.equal(v.x, x)
  assert.equal(v.y, y)
}

test('constructor default e parcial', () => {
  assertVec(new Vec2(), 0, 0)
  assertVec(new Vec2(3), 3, 0)
  assertVec(new Vec2(3, 4), 3, 4)
})

test('add/sub/mul/div puros não mutam os operandos', () => {
  const a = new Vec2(1, 2)
  const b = new Vec2(3, 4)
  assertVec(a.add(b), 4, 6)
  assertVec(a.sub(b), -2, -2)
  assertVec(a.mul(10), 10, 20)
  assertVec(a.div(2), 0.5, 1)
  assertVec(a, 1, 2)
  assertVec(b, 3, 4)
})

test('InPlace mutam e retornam this', () => {
  const a = new Vec2(1, 2)
  const b = new Vec2(3, 4)
  assert.equal(a.addInPlace(b), a)
  assertVec(a, 4, 6)
  assert.equal(a.subInPlace(b), a)
  assertVec(a, 1, 2)
  assert.equal(a.mulInPlace(3), a)
  assertVec(a, 3, 6)
})

test('length/lengthSq/dist/dot valores conhecidos', () => {
  const a = new Vec2(3, 4)
  const b = new Vec2(1, 0)
  assert.equal(a.length(), 5)
  assert.equal(a.lengthSq(), 25)
  assert.equal(a.dist(b), Math.hypot(2, 4))
  assert.equal(a.dot(b), 3)
})

test('normalize de (3,4) → (0.6, 0.8)', () => {
  const v = new Vec2(3, 4)
  assertVec(v.normalize(), 0.6, 0.8)
})

test('normalize de (0,0) → (0,0) (zero-safe)', () => {
  const v = new Vec2(0, 0)
  assertVec(v.normalize(), 0, 0)
})

test('lerp nos extremos e no meio', () => {
  const a = new Vec2(0, 0)
  const b = new Vec2(10, 20)
  assertVec(a.lerp(b, 0), 0, 0)
  assertVec(a.lerp(b, 1), 10, 20)
  assertVec(a.lerp(b, 0.5), 5, 10)
})

test('equals e toString', () => {
  assert.equal(new Vec2(1, 2).equals(new Vec2(1, 2)), true)
  assert.equal(new Vec2(1, 2).equals(new Vec2(2, 1)), false)
  assert.equal(new Vec2(1, 2).toString(), 'Vec2(1, 2)')
})

test('estáticos retornam instâncias novas (evita aliasing)', () => {
  assertVec(Vec2.ZERO, 0, 0)
  assertVec(Vec2.UP, 0, -1)
  assert.notEqual(Vec2.ZERO, Vec2.ZERO)
  assert.notEqual(Vec2.ONE, Vec2.ONE)
})

test('set e clone', () => {
  const v = new Vec2(1, 2)
  const c = v.clone()
  assertVec(v.clone(), v.x, v.y)
  assert.notEqual(c, v)
  assert.equal(v.set(7, 8), v)
  assertVec(v, 7, 8)
})