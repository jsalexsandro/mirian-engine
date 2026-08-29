import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Entity } from '../src/core/entity.ts'
import { Vec2 } from '../src/core/vec2.ts'
import { RecordingComponent } from './helpers/recording-component.ts'

class Movement extends RecordingComponent {
  override onUpdate(dt: number): void {
    this.entity.position.addInPlace(new Vec2(100 * dt, 0))
  }
}

class Other extends RecordingComponent {}

test('addComponent antes da cena não ativa component', () => {
  const e = new Entity('solto')
  const c = new RecordingComponent()
  e.addComponent(c)
  assert.equal(c.isAttached, true)
  assert.equal(c.isActive, false)
  assert.deepEqual(c.log, [])
})

test('componentes em ordem de registro chamam onUpdate na ordem', () => {
  const e = new Entity()
  const order: string[] = []
  const a = new RecordingComponent()
  a.onUpdate = () => order.push('a')
  const b = new RecordingComponent()
  b.onUpdate = () => order.push('b')
  e.addComponent(a)
  e.addComponent(b)
  e.update(1)
  assert.deepEqual(order, ['a', 'b'])
})

test('getComponent/getComponents por tipo', () => {
  const e = new Entity()
  const move = new Movement()
  const rec = new RecordingComponent()
  e.addComponent(move)
  e.addComponent(rec)
  assert.equal(e.getComponent(Movement), move)
  assert.equal(e.getComponent(RecordingComponent), move)
  assert.deepEqual(e.getComponents(RecordingComponent), [move, rec])
  assert.equal(e.getComponent(Other), null)
})

test('removeComponent não ativo = sem onDestroy', () => {
  const e = new Entity()
  const c = new RecordingComponent()
  e.addComponent(c)
  e.removeComponent(c)
  assert.deepEqual(c.log, [])
  assert.equal(c.isAttached, false)
})

test('re-lançar erro ao anexar componente já usado', () => {
  const a = new Entity()
  const b = new Entity()
  const c = new Movement()
  a.addComponent(c)
  assert.throws(() => b.addComponent(c), /já está anexado/)
})

test('destroy sem cena não quebra', () => {
  const e = new Entity()
  e.destroy()
  assert.equal(e.scene, null)
})