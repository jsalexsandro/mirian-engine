import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Camera2D } from '../src/core/camera.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { canvasPointer } from '../demo/scripts/ui-helpers.ts'

const canvas = {
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
} as unknown as HTMLCanvasElement

const canvas43 = {
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 480 }),
} as unknown as HTMLCanvasElement

test('canvasPointer mapeia client para a viewport lógica real (fill 16:9)', () => {
  // fill 16:9: viewport lógica 640×360 (altura varia com o aspecto).
  const camera = new Camera2D(640, 360)
  const input = new HeadlessInput()
  const pointer = canvasPointer(canvas, camera, input)

  input.moveMouse(520, 448)
  const p = pointer()!
  assert.equal(p.x, 260)
  assert.equal(p.y, 224)

  // No canto extremo (bottom-right do canvas) deve mapear para a viewport.
  input.moveMouse(1280, 720)
  const br = pointer()!
  assert.equal(br.x, 640)
  assert.equal(br.y, 360)
})

test('canvasPointer com viewport 640×480 (contain 4:3) mantém o mapeamento clássico', () => {
  const camera = new Camera2D(640, 480)
  const input = new HeadlessInput()
  const pointer = canvasPointer(canvas43, camera, input)

  input.moveMouse(640, 480)
  const p = pointer()!
  assert.equal(p.x, 640)
  assert.equal(p.y, 480)

  input.moveMouse(320, 240)
  const mid = pointer()!
  assert.equal(mid.x, 320)
  assert.equal(mid.y, 240)
})

test('canvasPointer sem input devolve null', () => {
  const camera = new Camera2D(640, 480)
  const pointer = canvasPointer(canvas, camera, null)
  assert.equal(pointer(), null)
})