import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { SceneFlags } from '../src/core/flags.ts'

test('set/get com e sem default', () => {
  const f = new SceneFlags()
  assert.equal(f.get('porta'), false, 'ausente vai de default false')
  assert.equal(f.get('porta', true), true, 'default customizado')
  f.set('porta', true)
  assert.equal(f.get('porta'), true, 'lida após set')
  f.set('porta', false)
  assert.equal(f.get('porta'), false, 'pode desligar')
})

test('set sem valor liga', () => {
  const f = new SceneFlags()
  f.set('segredo')
  assert.equal(f.get('segredo'), true)
})

test('toggle inverte e devolve o novo valor', () => {
  const f = new SceneFlags()
  assert.equal(f.toggle('alavanca'), true, 'primeiro toggle liga')
  assert.equal(f.toggle('alavanca'), false, 'segundo toggle desliga')
  assert.equal(f.get('alavanca'), false)
})

test('has diferencia presente de valor false', () => {
  const f = new SceneFlags()
  assert.equal(f.has('nada'), false)
  f.set('desligado', false)
  assert.equal(f.has('desligado'), true, 'flag explícita false existe')
  assert.equal(f.get('desligado'), false)
})

test('clear zera tudo', () => {
  const f = new SceneFlags()
  f.set('a')
  f.set('b')
  f.clear()
  assert.equal(f.get('a'), false)
  assert.equal(f.get('b'), false)
  assert.equal(f.has('a'), false)
})