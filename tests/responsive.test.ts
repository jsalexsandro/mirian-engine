import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { computeFit } from '../src/platform/browser/fit.ts'

const LOGICAL_W = 640
const LOGICAL_H = 480

test('janela larga (16:9) escala pela altura', () => {
  const fit = computeFit(1600, 900, LOGICAL_W, LOGICAL_H)
  assert.equal(fit.scale, 1.875)
  assert.equal(fit.width, 1200)
  assert.equal(fit.height, 900)
})

test('janela estreita e alta escala pela largura', () => {
  const fit = computeFit(320, 800, LOGICAL_W, LOGICAL_H)
  assert.equal(fit.scale, 0.5)
  assert.equal(fit.width, 320)
  assert.equal(fit.height, 240)
})

test('tamanho igual mantém escala 1:1', () => {
  const fit = computeFit(LOGICAL_W, LOGICAL_H, LOGICAL_W, LOGICAL_H)
  assert.equal(fit.scale, 1)
  assert.equal(fit.width, LOGICAL_W)
  assert.equal(fit.height, LOGICAL_H)
})

test('proporção 4:3 sempre preservada', () => {
  for (const [w, h] of [
    [1920, 1080],
    [1366, 768],
    [1024, 768],
    [500, 600],
    [800, 300],
  ] as const) {
    const fit = computeFit(w, h, LOGICAL_W, LOGICAL_H)
    assert.ok(
      Math.abs(fit.width / fit.height - LOGICAL_W / LOGICAL_H) < 0.001,
      `${w}x${h} mantém 4:3 (${fit.width}x${fit.height})`
    )
    assert.ok(fit.width <= w + 1 && fit.height <= h + 1, 'não estoura a janela')
  }
})

test('janela vazia não quebra', () => {
  const fit = computeFit(0, 0, LOGICAL_W, LOGICAL_H)
  assert.equal(fit.scale, 0)
  assert.equal(fit.width, 0)
  assert.equal(fit.height, 0)
})

test('modo fill preenche a janela e expande a altura lógica', () => {
  const fit = computeFit(1600, 900, LOGICAL_W, LOGICAL_H, 'fill')
  assert.equal(fit.scale, 2.5)
  assert.equal(fit.width, 1600)
  assert.equal(fit.height, 900)
  assert.equal(fit.logicalHeight, 360)
  assert.equal(fit.logicalHeight / LOGICAL_W, 360 / 640, 'mantém a taxa de pixels por unidade')
})

test('modo fill numa janela 4:3 mostra a mesma altura lógica', () => {
  const fit = computeFit(640, 480, LOGICAL_W, LOGICAL_H, 'fill')
  assert.equal(fit.scale, 1)
  assert.equal(fit.logicalHeight, 480)
})

test('modo fill nunca distorce o mundo', () => {
  for (const [w, h] of [
    [3400, 1440],
    [720, 1280],
    [1024, 600],
  ] as const) {
    const fit = computeFit(w, h, LOGICAL_W, LOGICAL_H, 'fill')
    assert.equal(fit.width / fit.scale, LOGICAL_W, 'largura lógica preservada')
    assert.equal(fit.width / fit.height, fit.logicalWidth / fit.logicalHeight, 'mesma proporção da janela')
  }
})