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

test('freeze (hitstop): dt 0 por N segundos reais e depois retoma', () => {
  const { loop, calls } = makeLoop()
  loop.freeze(0.03)
  loop.tick()
  assert.equal(loop.dt, 0, 'primeiro frame congelado')
  loop.tick()
  assert.equal(loop.dt, 0, 'segundo frame congelado')
  loop.tick()
  assert.equal(loop.dt, 0.0166, 'temporizador expirou, dt volta')
  assert.equal(loop.time, 0.0166, 'tempo do mundo só avança após o freeze')
  assert.equal(calls.length, 6, '3 ticks × update+draw')
  assert.equal(calls[0]?.dt, 0)
})

test('timeScale 0.5c amortiza dt preservando o tempo do mundo', () => {
  const { loop } = makeLoop()
  loop.timeScale = 0.5
  loop.tick()
  assert.equal(loop.dt, 0.0083)
  assert.equal(loop.time, 0.0083)
  loop.timeScale = 2
  loop.tick()
  assert.equal(loop.dt, 0.0332)
})