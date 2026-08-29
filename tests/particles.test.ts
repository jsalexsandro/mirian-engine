import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { ParticleEmitter } from '../src/core/particle/emitter.ts'
import {
  PARTICLE_VERSION,
  assertValidParticle,
  gradientT,
  lerpColor,
  validateParticle,
} from '../src/core/particle/particle-data.ts'
import { particleToScript } from '../src/core/particle/particle-serializer.ts'
import slimeJump from '../demo/particles/slime-jump.mirian.ts'
import slimeLand from '../demo/particles/slime-land.mirian.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'
import type { ParticleDef } from '../src/core/particle/particle-data.ts'

const VALID: ParticleDef = {
  version: PARTICLE_VERSION,
  name: 'dust',
  colors: ['#9fb0cf', '#39455f'],
  size: { min: 2, max: 4 },
  speed: { min: 25, max: 55 },
  life: { min: 0.28, max: 0.45 },
  angle: { min: -90, max: 90 },
  gravity: 90,
}

// ---------- núcleo do emissor (opções avulsas, rad) ----------

test('emit cria a quantidade pedida de partículas', () => {
  const e = new ParticleEmitter()
  e.emit(0, 0, { count: 7 })
  assert.equal(e.active, 7)
})

test('update integra velocidade e gravidade determinísticos', () => {
  const e = new ParticleEmitter()
  e.emit(100, 100, {
    angle: { min: 0, max: 0 },
    speed: { min: 50, max: 50 },
    gravity: 100,
    life: { min: 1, max: 1 },
    size: { min: 4, max: 4 },
  })
  e.update(0.1)
  const p = e.particles[0]!
  assert.ok(Math.abs(p.x - 105) < 1e-9, 'andou 50px/s * 0.1s')
  assert.ok(Math.abs(p.y - 101) < 1e-9, 'gravidade somou 10px/s, integrou 0.1s')
})

test('expira partículas depois da vida', () => {
  const e = new ParticleEmitter()
  e.emit(0, 0, { life: { min: 0.5, max: 0.5 } })
  e.update(0.3)
  assert.equal(e.active, 1)
  e.update(0.3)
  assert.equal(e.active, 0)
})

test('shrink encolhe o tamanho junto com a vida', () => {
  const e = new ParticleEmitter()
  e.emit(0, 0, { life: { min: 1, max: 1 }, size: { min: 10, max: 10 } })
  e.update(0.5)
  assert.ok(Math.abs(e.particles[0]!.size - 5) < 1e-9)
})

test('shrink=false mantém o tamanho', () => {
  const e = new ParticleEmitter()
  e.emit(0, 0, {
    life: { min: 1, max: 1 },
    size: { min: 10, max: 10 },
    shrink: false,
  })
  e.update(0.5)
  assert.ok(Math.abs(e.particles[0]!.size - 10) < 1e-9)
})

test('cap descarta as partículas mais antigas', () => {
  const e = new ParticleEmitter(10)
  e.emit(0, 0, { count: 50 })
  assert.equal(e.active, 10)
})

test('clear zera o emissor', () => {
  const e = new ParticleEmitter()
  e.emit(0, 0, { count: 5 })
  e.clear()
  assert.equal(e.active, 0)
})

test('draw desenha uma fillRect por partícula na cor sorteada', () => {
  const e = new ParticleEmitter()
  const renderer = new HeadlessRenderer()
  e.emit(10, 10, {
    count: 3,
    size: { min: 4, max: 4 },
    colors: ['#c0ffee'],
  })
  e.draw(renderer)
  const dust = renderer.ops.filter((op) => op.startsWith('fillRect'))
  assert.equal(dust.length, 3)
  for (const op of dust) assert.ok(op.endsWith(' #c0ffee'))
})

// ---------- ParticleDef: ângulos em graus, mirror e gradiente ----------

test('emitDef converte ângulos de graus para radianos', () => {
  const e = new ParticleEmitter()
  e.emitDef(0, 0, {
    ...VALID,
    angle: { min: 0, max: 0 },
    speed: { min: 100, max: 100 },
  })
  const p = e.particles[0]!
  assert.ok(Math.abs(p.vx - 100) < 0.01, '0° = +x')
  assert.ok(Math.abs(p.vy) < 0.01, '0° sem componente vertical')
})

test('emitDef mirror espelha o ângulo horizontalmente', () => {
  const e = new ParticleEmitter()
  e.emitDef(0, 0, {
    ...VALID,
    angle: { min: 200, max: 200 },
    speed: { min: 100, max: 100 },
  })
  const a = e.particles[0]!
  const e2 = new ParticleEmitter()
  e2.emitDef(0, 0, {
    ...VALID,
    angle: { min: 200, max: 200 },
    speed: { min: 100, max: 100 },
  }, { mirror: true })
  const b = e2.particles[0]!
  assert.ok(a.vx < 0, '200° aponta para esquerda')
  assert.ok(a.vy < 0, '200° aponta para cima')
  assert.ok(b.vx > 0, 'mirror inverte a horizontal')
  assert.ok(Math.abs(b.vy - a.vy) < 0.01, 'mirror preserva a vertical')
})

test('gradiente anima a cor ao longo da vida', () => {
  const e = new ParticleEmitter()
  e.emit(0, 0, {
    colors: ['#000000'],
    life: { min: 1, max: 1 },
    size: { min: 4, max: 4 },
    gradient: { from: '#000000', to: '#ffffff', steps: 1 },
  })
  const p = e.particles[0]!
  assert.equal(p.color, '#000000', 'nasce com o gradiente.from')
  e.update(0.5)
  const mid = p.color
  assert.notEqual(mid, '#000000')
  assert.notEqual(mid, '#ffffff')
})

test('gradient steps discretiza a cor em degraus', () => {
  assert.equal(lerpColor('#000000', '#ffffff', gradientT(0.4, 3)), '#808080')
  assert.equal(lerpColor('#000000', '#ffffff', gradientT(0.9, 3)), '#ffffff')
})

test('gradient loop vai e volta pela vida', () => {
  // t no meio do ciclo volta ao início da cor
  assert.equal(lerpColor('#000000', '#ffffff', gradientT(1, undefined, true)), '#000000')
})

// ---------- validação ----------

test('validateParticle aprova um def válido', () => {
  const r = validateParticle(VALID)
  assert.equal(r.valid, true)
  assert.deepEqual(r.errors, [])
  assertValidParticle(VALID)
})

test('validateParticle rejeita versão inválida', () => {
  const r = validateParticle({ ...VALID, version: 99 })
  assert.equal(r.valid, false)
  assert.ok(r.errors.includes('version'))
})

test('validateParticle rejeita name vazio', () => {
  const r = validateParticle({ ...VALID, name: '' })
  assert.equal(r.valid, false)
})

test('validateParticle rejeita cores fora do padrão', () => {
  const r = validateParticle({ ...VALID, colors: ['red', '#zzzzzz'] })
  assert.equal(r.valid, false)
  assert.ok(r.errors.some((e) => e.startsWith('colors[0]')))
  assert.ok(r.errors.some((e) => e.startsWith('colors[1]')))
})

test('validateParticle rejeita ranges min > max ou negativos', () => {
  const bad = validateParticle({ ...VALID, size: { min: 5, max: 2 } })
  assert.equal(bad.valid, false)
  const neg = validateParticle({ ...VALID, life: { min: -1, max: 1 } })
  assert.equal(neg.valid, false)
})

test('validateParticle rejeita count quebrado', () => {
  const r = validateParticle({ ...VALID, count: 0 })
  assert.equal(r.valid, false)
})

test('validateParticle rejeita gradient inválido', () => {
  const r = validateParticle({ ...VALID, gradient: { from: 'pink', to: '#000' } })
  assert.equal(r.valid, false)
  assert.ok(r.errors.some((e) => e.includes('gradient.from')))
})

// ---------- round-trip ----------

test('demo slime: defs de particula validos', () => {
  assertValidParticle(slimeJump)
  assertValidParticle(slimeLand)
})
test('particleToScript emite script determinístico com round-trip', () => {
  const script = particleToScript(VALID)
  const lines = script.split('\n')
  assert.ok(lines[0]!.includes('Mirian Particle v1'))
  assert.ok(lines.some((l) => l.includes('const particle: ParticleDef')))
  const prefix = 'const particle: ParticleDef = '
  const start = script.indexOf(prefix) + prefix.length
  const end = script.indexOf('\nexport default particle', start)
  const literal = script.slice(start, end)
  const parsed: unknown = eval(`(${literal})`)
  assertValidParticle(parsed)
  assert.deepEqual(parsed, VALID)
})

test('demo slime: defs de particula validos', () => {
  assertValidParticle(slimeJump)
  assertValidParticle(slimeLand)
})
test('particleToScript emite ângulos legíveis em graus', () => {
  const script = particleToScript({
    ...VALID,
    angle: { min: -144, max: -36 },
    count: 6,
    gradient: { from: '#c8d4e8', to: '#39455f', steps: 3 },
  })
  assert.ok(script.includes('angle: {'))
  assert.ok(script.includes('min: -144,'))
  assert.ok(script.includes('max: -36,'))
  assert.ok(script.includes('count: 6'))
  assert.ok(script.includes('steps: 3'))
})