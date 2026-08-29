import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Emitter } from '../src/core/events.ts'

interface Events {
  hit: { x: number }
  jump: string
  empty: void
}

test('on/emit entrega o payload', () => {
  const ev = new Emitter<Events>()
  const seen: number[] = []
  ev.on('hit', (p) => seen.push(p.x))
  ev.on('hit', (p) => seen.push(p.x * 2))
  ev.emit('hit', { x: 5 })
  assert.deepEqual(seen, [5, 10])
})

test('on retorna cancelador que des-registra', () => {
  const ev = new Emitter<Events>()
  let calls = 0
  const off = ev.on('jump', () => calls++)
  ev.emit('jump', 'a')
  off()
  ev.emit('jump', 'b')
  assert.equal(calls, 1)
})

test('off por referência remove apenas aquele listener', () => {
  const ev = new Emitter<Events>()
  let a = 0
  let b = 0
  const fnA = () => a++
  const fnB = () => b++
  ev.on('jump', fnA)
  ev.on('jump', fnB)
  ev.off('jump', fnA)
  ev.emit('jump', 'x')
  assert.equal(a, 0)
  assert.equal(b, 1)
})

test('once dispara exatamente 1 vez', () => {
  const ev = new Emitter<Events>()
  let count = 0
  ev.once('hit', () => count++)
  ev.emit('hit', { x: 1 })
  ev.emit('hit', { x: 2 })
  assert.equal(count, 1)
})

test('emit sem listeners não quebra', () => {
  const ev = new Emitter<Events>()
  ev.emit('hit', { x: 0 })
  ev.emit('jump', 'ok')
  assert.equal(ev.listenerCount, 0)
})

test('clear zera os listeners', () => {
  const ev = new Emitter<Events>()
  ev.on('hit', () => {})
  ev.on('jump', () => {})
  assert.equal(ev.listenerCount, 2)
  ev.clear()
  assert.equal(ev.listenerCount, 0)
  ev.emit('hit', { x: 0 })
})

test('erro em um listener não silencia os demais', () => {
  const ev = new Emitter<Events>()
  const order: string[] = []
  ev.on('hit', () => {
    order.push('first')
    throw new Error('boom')
  })
  ev.on('hit', () => order.push('second'))
  assert.throws(() => ev.emit('hit', { x: 0 }), /boom/)
  assert.deepEqual(order, ['first', 'second'])
})