import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { PixelSpriteData } from '../src/core/sprite/sprite-data.ts'
import {
  assertValidSprite,
  validateSprite,
} from '../src/core/sprite/sprite-data.ts'
import { SpriteAnimator } from '../src/core/sprite/sprite-animator.ts'
import { spriteToScript } from '../src/core/sprite/sprite-serializer.ts'
import player from '../demo/sprites/player.mirian.ts'

function animatedSprite(): PixelSpriteData {
  return {
    version: 1,
    name: 'bot',
    palette: { a: '#ffffff', b: '#000000' },
    frames: [
      { rows: ['ab', '.a'] },
      { rows: ['ba', 'a.'] },
      { rows: ['aa', 'bb'] },
      { rows: ['bb', 'aa'] },
    ],
    animations: {
      idle: { frames: [0, 1], fps: 4 },
      run: { frames: [1, 2, 3], fps: 8 },
      spin: { frames: [3], fps: 3, loop: false },
    },
  }
}

test('validateSprite: rejeita clipes de animação inválidos', () => {
  const good = animatedSprite()
  assert.deepEqual(validateSprite(good), { valid: true, errors: [] })

  const cases: Array<[PixelSpriteData, RegExp]> = [
    [{ ...good, animations: {} }, /animations/],
    [{ ...good, animations: { '': { frames: [0] } } }, /nome/],
    [{ ...good, animations: { idle: { frames: [] } } }, /frames.*não vazia/],
    [{ ...good, animations: { idle: { frames: [4] } } }, /4 fora do range/],
    [{ ...good, animations: { idle: { frames: [-1] } } }, /-1 fora do range/],
    [{ ...good, animations: { idle: { frames: [1.5] } } }, /fora do range/],
    [{ ...good, animations: { idle: { frames: [0], fps: 0 } } }, /fps/],
    [{ ...good, animations: { idle: { frames: [0], loop: 'sim' as unknown as boolean } } }, /loop/],
  ]
  for (const [data, re] of cases) {
    const r = validateSprite(data)
    assert.equal(r.valid, false, re.source)
    assert.ok(r.errors.some((e) => re.test(e)), r.errors.join('; '))
  }
})

test('SpriteAnimator: clipe default implícito quando não há animations', () => {
  const spriteData: PixelSpriteData = {
    version: 1,
    name: 'plain',
    palette: { a: '#ffffff' },
    frames: [{ rows: ['a'] }, { rows: ['a'] }, { rows: ['a'] }],
  }
  const anim = new SpriteAnimator(spriteData)
  assert.equal(anim.clip, 'default')
  assert.equal(anim.frame, 0)
  anim.update(1 / 12)
  assert.equal(anim.frame, 1)
  assert.equal(anim.has('idle'), false)
  assert.throws(() => anim.play('idle'), /não existe/)
})

test('SpriteAnimator: clipe inicial é o primeiro de animations', () => {
  const anim = new SpriteAnimator(animatedSprite())
  assert.equal(anim.clip, 'idle')
  assert.equal(anim.frame, 0)
})

test('SpriteAnimator: play troca clipe, resolve frames reais e respeita restart', () => {
  const anim = new SpriteAnimator(animatedSprite())
  anim.play('spin')
  assert.equal(anim.clip, 'spin')
  assert.equal(anim.frame, 3)

  anim.play('run')
  assert.equal(anim.frame, 1, 'primeiro frame do clipe run')
  anim.update(1 / 8)
  const t1 = anim.update(0)
  assert.equal(t1, undefined, 'idempotente: mesmo clipe não reinicia')
  anim.update(1 / 8)
  anim.play('run', { restart: true })
  assert.equal(anim.frame, 1, 'restart: true volta ao início')
})

test('SpriteAnimator: avanço por dt respeita o fps do clipe', () => {
  const anim = new SpriteAnimator(animatedSprite())
  anim.play('run') // fps 8, frames [1, 2, 3]
  anim.update(1 / 8)
  assert.equal(anim.frame, 2)
  anim.update(1 / 8)
  assert.equal(anim.frame, 3)
  anim.update(1 / 8)
  assert.equal(anim.frame, 1, 'loop: volta ao primeiro frame')
})

test('SpriteAnimator: clipe não-loop marca finished e trava no último frame', () => {
  const anim = new SpriteAnimator(animatedSprite())
  anim.play('spin') // 1 frame, loop: false
  assert.equal(anim.finished, false)
  anim.update(0.5)
  assert.equal(anim.finished, true)
  assert.equal(anim.frame, 3)
  anim.play('run')
  anim.update(999)
  assert.equal(anim.finished, false, 'run tem loop: nunca marca finished')

  const nonLoop = new SpriteAnimator(player)
  nonLoop.play('jump') // [6], loop false
  nonLoop.update(10)
  assert.equal(nonLoop.finished, true)
  assert.equal(nonLoop.frame, 6)
})

test('SpriteAnimator: play com nome desconhecido lança erro claro', () => {
  const anim = new SpriteAnimator(animatedSprite())
  assert.throws(() => anim.play('voo'), /Animação "voo" não existe/)
})

test('spriteToScript: emite animations ordenadas e com round-trip', async () => {
  const data = animatedSprite()
  const script = spriteToScript(data, {
    importSpecifier: '../../src/core/sprite/sprite-data.ts',
  })
  assert.match(script, /animations: \{/)
  assert.match(script, /"idle": \{ frames: \[0, 1\], fps: 4 \}/)
  const idxIdle = script.indexOf('"idle"')
  const idxRun = script.indexOf('"run"')
  const idxSpin = script.indexOf('"spin"')
  assert.ok(idxIdle < idxRun && idxRun < idxSpin, 'clipes ordenados por nome')

  const file = join(process.cwd(), 'tests', `.spriteanim-roundtrip-${Date.now()}.ts`)
  writeFileSync(file, script)
  try {
    const mod = (await import(`${pathToFileURL(file).href}?t=${Date.now()}`)) as {
      default: PixelSpriteData
    }
    assert.deepEqual(mod.default, data)
  } finally {
    unlinkSync(file)
  }
})

test('player: animator dispara clipes do jogo', () => {
  const anim = new SpriteAnimator(player)
  assert.deepEqual(
    anim.animations,
    ['idle', 'run', 'jump', 'fall'],
    'ordem de declaração do script'
  )
  assert.equal(anim.clip, 'idle')
  assert.equal(anim.frame, 0)
  anim.update(1 / 12)
  anim.play('run')
  anim.update(1 / 12)
  assert.equal(anim.frame, 3, 'run começa no frame 2 e avança')
  anim.play('jump')
  anim.update(10)
  assert.equal(anim.frame, 6, 'jump trava no frame 6')
  anim.play('fall')
  assert.equal(anim.frame, 7)
  assertValidSprite(player)
})