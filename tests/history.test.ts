import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { History } from '../editor/app/history.ts'

test('push incrementa e undo/redo restauram snapshots', () => {
  const h = new History<number>(0)
  h.push(1)
  h.push(2)
  assert.equal(h.current, 2)
  assert.equal(h.undo(), 1)
  assert.equal(h.undo(), 0)
  assert.equal(h.undo(), null)
  assert.equal(h.redo(), 1)
  assert.equal(h.redo(), 2)
  assert.equal(h.redo(), null)
  assert.equal(h.canUndo, true)
  assert.equal(h.canRedo, false)
})

test('push descarta o futuro', () => {
  const h = new History<string>('a')
  h.push('b')
  h.push('c')
  h.undo()
  h.push('d')
  assert.equal(h.canRedo, false)
  assert.equal(h.current, 'd')
  assert.equal(h.undo(), 'b')
  assert.equal(h.undo(), 'a')
})

test('push de valor repetido (mesma referência) não duplica undo', () => {
  const h = new History<number>(5)
  h.push(5)
  assert.equal(h.undoCount, 0)
  h.push(6)
  assert.equal(h.undoCount, 1)
  assert.equal(h.current, 6)
})

test('limite do passado é uma fila; reset zera as pilhas', () => {
  const h = new History<number>(0, 3)
  for (let i = 1; i <= 6; i++) h.push(i)
  assert.equal(h.undoCount, 3)
  assert.equal(h.current, 6)
  assert.equal(h.undo(), 5)
  assert.equal(h.undo(), 4)
  assert.equal(h.undo(), 3)
  assert.equal(h.undo(), null)
  h.reset(100)
  assert.equal(h.current, 100)
  assert.equal(h.canUndo, false)
  assert.equal(h.canRedo, false)
})