import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { StateMachine } from '../src/core/ai/state-machine.ts'
import { Alarm } from '../src/core/ai/alarm.ts'
import { Blackboard } from '../src/core/ai/blackboard.ts'
import {
  accelerateToward,
  distSq,
  facing,
  steerVelocity,
} from '../src/core/ai/steer.ts'
import {
  canSee,
  findNamed,
  lineOfSightClear,
  solidsOfScene,
} from '../src/core/ai/perception.ts'
import { Entity } from '../src/core/entity.ts'
import { Scene } from '../src/core/scene.ts'
import { AABBCollider, PhysicsWorld } from '../src/core/physics.ts'
import { Vec2 } from '../src/core/vec2.ts'

// ---------- state machine ----------

test('FSM: enter/update/exit, no-op no mesmo estado e previous', () => {
  const log: string[] = []
  const m = new StateMachine<'a' | 'b'>(
    {
      a: {
        enter: () => log.push('a.in'),
        update: () => log.push('a.up'),
        exit: () => log.push('a.out'),
      },
      b: { enter: () => log.push('b.in'), update: () => log.push('b.up') },
    },
    'a'
  )
  m.start()
  assert.equal(m.state, 'a')
  m.update(0.1)
  m.update(0.1)
  m.setState('b')
  m.update(0.1)
  m.setState('b')
  assert.deepEqual(log, ['a.in', 'a.up', 'a.up', 'a.out', 'b.in', 'b.up'])
  assert.equal(m.previous, 'a')
  assert.equal(m.state, 'b')
})

test('FSM: start idempotente e contexto passado aos hooks', () => {
  const seen: string[] = []
  const m = new StateMachine<'x', string>(
    { x: { enter: (ctx) => seen.push(`enter:${ctx}`) } },
    'x'
  )
  m.start('olá')
  m.start('de novo')
  assert.deepEqual(seen, ['enter:olá'])
})

// ---------- alarm ----------

test('Alarm dispara uma vez na borda e so rearma com reset/set', () => {
  const a = new Alarm(0.1)
  assert.equal(a.tick(0.06), false)
  assert.equal(a.tick(0.06), true)
  assert.equal(a.tick(0.06), false)
  assert.ok(a.done)
  assert.equal(a.remaining, 0)

  a.reset()
  assert.equal(a.tick(0.05), false)
  assert.equal(a.tick(0.05), true)

  a.set(0.2)
  assert.equal(a.tick(0.2), true)
})

// ---------- blackboard ----------

test('Blackboard: get com fallback, set, has, delete, clear', () => {
  const b = new Blackboard()
  assert.equal(b.get<number>('k', 0), 0)
  assert.equal(b.getOrUndefined<string>('k'), undefined)
  b.set('k', 7)
  assert.equal(b.get<number>('k', 0), 7)
  assert.equal(b.has('k'), true)
  b.delete('k')
  assert.equal(b.has('k'), false)
  b.set('a', 1)
  b.set('b', 2)
  assert.equal(b.size, 2)
  b.clear()
  assert.equal(b.size, 0)
})

// ---------- steer ----------

test('steer: cap no delta, accelerateToward, facing e distSq', () => {
  const cur = new Vec2(0, 0)
  const v = steerVelocity(cur, new Vec2(0, 10), 3)
  assert.ok(Math.abs(v.y - 3) < 1e-9 && v.x === 0)
  const clamped = steerVelocity(cur, new Vec2(0, 10), 100)
  assert.ok(Math.abs(clamped.y - 10) < 1e-9)
  const acc = accelerateToward(cur, new Vec2(0, 10), 30, 0.1)
  assert.ok(Math.abs(acc.y - 3) < 1e-9)
  assert.equal(facing(new Vec2(5, 0), new Vec2(1, 0)), -1)
  assert.equal(facing(new Vec2(5, 0), new Vec2(9, 0)), 1)
  assert.equal(distSq(new Vec2(0, 0), new Vec2(3, 4)), 25)
})

// ---------- perception ----------

test('perception: findNamed e canSee por range', () => {
  const scene = new Scene()
  const me = new Entity('me')
  me.setPosition(0, 0)
  const target = new Entity('target')
  target.setPosition(100, 0)
  scene.add(me)
  scene.add(target)
  assert.equal(findNamed(scene, 'target'), target)
  assert.equal(findNamed(scene, 'nope'), null)
  assert.equal(canSee(me, target, { range: 90 }), false)
  assert.equal(canSee(me, target, { range: 150 }), true)
})

test('perception: linha de visao bloqueada por colider solido', () => {
  const scene = new Scene()
  const me = new Entity('me')
  me.setPosition(0, 0)
  const target = new Entity('target')
  target.setPosition(100, 0)
  scene.add(me)
  scene.add(target)

  const wall = new Entity('wall').addComponent(new AABBCollider(20, 20))
  wall.setPosition(50, 0)
  scene.add(wall)

  assert.equal(
    canSee(me, target, { range: 150, lineOfSight: true }),
    false,
    'parede entre os dois bloqueia'
  )
  wall.setPosition(50, 300)
  assert.equal(
    canSee(me, target, { range: 150, lineOfSight: true }),
    true,
    'sem obstaculo no caminho enxerga'
  )
  assert.equal(
    lineOfSightClear(
      new Vec2(0, 0),
      new Vec2(100, 0),
      solidsOfScene(scene)
    ),
    true
  )
  wall.setPosition(50, 0)
  assert.equal(
    lineOfSightClear(
      new Vec2(0, 0),
      new Vec2(100, 0),
      PhysicsWorld.solidsOf(scene)
    ),
    false
  )
})