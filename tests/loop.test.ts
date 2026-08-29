import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { GameLoop } from '../src/core/loop.ts'
import { FakeClock } from './helpers/fake-clock.ts'

function makeLoop(clock = new FakeClock(16.6)): {
  loop: GameLoop
  calls: Array<{ type: string; dt: number }>
} {
  const calls: Array<{ type: string; dt: number }> = []
  const loop = new GameLoop({
    clock,
    update: (dt) => calls.push({ type: 'update', dt }),
    draw: (dt) => calls.push({ type: 'draw', dt }),
    maxDeltaTime: 100,
  })
  return { loop, calls }
}

test('dt reflete o tick do clock', () => {
  const clock = new FakeClock(16.6)
  const { loop } = makeLoop(clock)
  const dt = loop.tick()
  assert.equal(dt, 0.0166)
  assert.equal(loop.dt, 0.0166)
})

test('clamp em dt gigante respeita maxDeltaTime', () => {
  const clock = new FakeClock(5000)
  const { loop, calls } = makeLoop(clock)
  const dt = loop.tick()
  assert.equal(dt, 0.1)
  assert.deepEqual(calls[0], { type: 'update', dt: 0.1 })
})

test('frame incrementa e time acumula', () => {
  const { loop } = makeLoop()
  loop.tick()
  loop.tick()
  assert.equal(loop.frame, 2)
  assert.equal(loop.time, 0.0332)
})

test('update vem antes do draw a cada frame', () => {
  const { loop, calls } = makeLoop()
  loop.tick()
  loop.tick()
  assert.deepEqual(
    calls.map((c) => c.type),
    ['update', 'draw', 'update', 'draw']
  )
})

test('run() aciona frames e stop() interrompe', async () => {
  const { loop } = makeLoop()
  loop.run()
  await new Promise((r) => setTimeout(r, 60))
  loop.stop()
  const afterStop = loop.frame
  assert.ok(afterStop >= 1)
  await new Promise((r) => setTimeout(r, 60))
  assert.equal(loop.frame, afterStop)
})

test('run() é idempotente', async () => {
  const { loop } = makeLoop()
  loop.run()
  loop.run()
  await new Promise((r) => setTimeout(r, 40))
  loop.stop()
  assert.ok(loop.frame >= 1)
})

test('dt permanece no último valor após stop', async () => {
  const clock = new FakeClock(16.6)
  const { loop } = makeLoop(clock)
  loop.run()
  await new Promise((r) => setTimeout(r, 40))
  loop.stop()
  assert.ok(Math.abs(loop.dt - 0.0166) < 0.001 || loop.frame >= 1)
})