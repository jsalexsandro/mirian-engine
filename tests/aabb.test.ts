import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { AABB } from '../src/core/aabb.ts'

test('overlaps: intercepta, separado, encostado', () => {
  const a = new AABB(0, 0, 10, 10)
  assert.equal(a.overlaps(new AABB(5, 5, 10, 10)), true)
  assert.equal(a.overlaps(new AABB(20, 20, 5, 5)), false)
  assert.equal(a.overlaps(new AABB(10, 0, 5, 5)), false)
})

test('penetration horizontal: sai pela direita quando mais perto dela', () => {
  const wall = new AABB(0, 0, 100, 200)
  const moving = new AABB(95, 50, 10, 20)
  const push = wall.penetration(moving)
  assert.equal(push.x, 5)
  assert.equal(push.y, 0)
})

test('penetration horizontal: sai pela esquerda quando mais perto dela', () => {
  const wall = new AABB(0, 0, 100, 200)
  const moving = new AABB(0, 50, 10, 20)
  const push = wall.penetration(moving)
  assert.equal(push.x, -10)
  assert.equal(push.y, 0)
})

test('penetration vertical: sai por cima quando mais perto dela', () => {
  const wall = new AABB(0, 0, 200, 100)
  const moving = new AABB(50, 0, 20, 10)
  const push = wall.penetration(moving)
  assert.equal(push.x, 0)
  assert.equal(push.y, -10)
})

test('penetration vertical: sai por baixo quando mais perto dela', () => {
  const wall = new AABB(0, 0, 200, 100)
  const moving = new AABB(50, 95, 20, 10)
  const push = wall.penetration(moving)
  assert.equal(push.x, 0)
  assert.equal(push.y, 5)
})

test('penetration sem overlap é ZERO', () => {
  const wall = new AABB(0, 0, 40, 40)
  const moving = new AABB(80, 0, 10, 10)
  assert.equal(wall.penetration(moving).x, 0)
  assert.equal(wall.penetration(moving).y, 0)
})

test('penetration escolhe o MENOR eixo de penetração', () => {
  const wall = new AABB(0, 0, 100, 100)
  const moving = new AABB(70, 40, 20, 10)
  const push = wall.penetration(moving)
  assert.equal(push.x, 0)
  assert.equal(push.y, -10)
})

test('containsPoint dentro/fora/borda', () => {
  const a = new AABB(0, 0, 10, 10)
  assert.equal(a.containsPoint(5, 5), true)
  assert.equal(a.containsPoint(11, 5), false)
  assert.equal(a.containsPoint(10, 0), true)
})

test('copy e limites', () => {
  const a = new AABB(1, 2, 10, 20)
  const c = a.copy()
  assert.notEqual(c, a)
  assert.equal(c.x, 1)
  assert.equal(c.right, 11)
  assert.equal(c.bottom, 22)
  assert.equal(a.left, 1)
  assert.equal(a.top, 2)
})