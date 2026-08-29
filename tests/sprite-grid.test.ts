import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { SpriteGrid } from '../src/core/sprite-grid.ts'

test('grid 2x2 em imagem 32x32 com frames 16x16', () => {
  const g = new SpriteGrid(32, 32, 16, 16)
  assert.equal(g.cols, 2)
  assert.equal(g.rows, 2)
  assert.equal(g.frameCount, 4)
  assert.deepEqual(g.region(0), { sx: 0, sy: 0, sw: 16, sh: 16 })
  assert.deepEqual(g.region(1), { sx: 16, sy: 0, sw: 16, sh: 16 })
  assert.deepEqual(g.region(2), { sx: 0, sy: 16, sw: 16, sh: 16 })
  assert.deepEqual(g.region(3), { sx: 16, sy: 16, sw: 16, sh: 16 })
})

test('índice fora do range dá a volta', () => {
  const g = new SpriteGrid(64, 16, 16, 16)
  assert.equal(g.frameCount, 4)
  assert.deepEqual(g.region(-1), { sx: 48, sy: 0, sw: 16, sh: 16 })
  assert.deepEqual(g.region(4), { sx: 0, sy: 0, sw: 16, sh: 16 })
})

test('grid inválido lança erro', () => {
  assert.throws(() => new SpriteGrid(16, 16, 0, 16))
  assert.throws(() => new SpriteGrid(8, 16, 16, 16))
})