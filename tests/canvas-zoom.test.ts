import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  ZoomPan,
  isWheelHorizontal,
  wheelZoomFactor,
} from '../editor/app/canvas-zoom.ts'

test('screenToWorld/worldToScreen são inversos', () => {
  const z = new ZoomPan(2, 40, -10)
  const w = z.screenToWorld(120, 80)
  const s = z.worldToScreen(w.x, w.y)
  assert.ok(Math.abs(s.x - 120) < 1e-9, 'x')
  assert.ok(Math.abs(s.y - 80) < 1e-9, 'y')
})

test('zoomAt mantém o ponto sob o cursor fixo', () => {
  const z = new ZoomPan(1, 0, 0)
  const before = z.screenToWorld(50, 50)
  z.zoomAt(50, 50, 2)
  const after = z.screenToWorld(50, 50)
  assert.ok(Math.abs(after.x - before.x) < 1e-9, 'x fixo')
  assert.ok(Math.abs(after.y - before.y) < 1e-9, 'y fixo')
  assert.equal(z.scale, 2)
})

test('zoomAt respeita os limites de escala', () => {
  const z = new ZoomPan(1, 0, 0)
  z.zoomAt(0, 0, 1000)
  assert.equal(z.scale, 64)
  z.zoomAt(0, 0, 0.0001)
  assert.equal(z.scale, 0.05)
})

test('fit centraliza o alvo no viewport', () => {
  const z = new ZoomPan(1, 0, 0)
  z.fit(400, 300, 800, 600)
  assert.ok(Math.abs(z.scale - 2) < 1e-9, 'escala = min(800/400, 600/300)')
  const c = z.worldToScreen(200, 150)
  assert.ok(Math.abs(c.x - 400) < 1e-9, 'centro X')
  assert.ok(Math.abs(c.y - 300) < 1e-9, 'centro Y')
})

test('wheelZoomFactor: rolar para cima aproxima, para baixo afasta', () => {
  assert.equal(wheelZoomFactor(-100), 1.1)
  assert.equal(wheelZoomFactor(100), 1 / 1.1)
})

test('isWheelHorizontal: deltaX dominante ou shiftKey', () => {
  assert.equal(isWheelHorizontal({ deltaX: 50, deltaY: 5, shiftKey: false }), true)
  assert.equal(isWheelHorizontal({ deltaX: 0, deltaY: 40, shiftKey: false }), false)
  assert.equal(isWheelHorizontal({ deltaX: 0, deltaY: 40, shiftKey: true }), true)
})