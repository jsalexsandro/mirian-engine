import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { PixelSpriteData } from '../src/core/sprite/sprite-data.ts'
import {
  assertValidSprite,
  spriteSize,
  validateSprite,
} from '../src/core/sprite/sprite-data.ts'
import {
  hexToRgba,
  rasterizeSprite,
  rasterizeSpriteFrame,
} from '../src/core/sprite/sprite-raster.ts'
import { spriteToScript } from '../src/core/sprite/sprite-serializer.ts'
import coin from '../demo/sprites/coin.mirian.ts'
import player from '../demo/sprites/player.mirian.ts'
import spike from '../demo/sprites/spike.mirian.ts'
import slime from '../demo/sprites/slime.mirian.ts'

function goodSprite(): PixelSpriteData {
  return {
    version: 1,
    name: 'smoke',
    palette: { a: '#ff0000', b: '#00ff00' },
    frames: [
      { rows: ['ab', '.a'] },
      { rows: ['ba', 'a.'] },
    ],
  }
}

test('validateSprite: aceita sprite válido e rejeita casos ruins', () => {
  const good = goodSprite()
  assert.deepEqual(validateSprite(good), { valid: true, errors: [] })
  assertValidSprite(good)

  const cases: Array<[PixelSpriteData, RegExp]> = [
    [{ ...good, version: 99 as 1 }, /version/],
    [{ ...good, name: '' }, /name/],
    [{ ...good, palette: {} }, /palette/],
    [{ ...good, palette: { ab: '#ff0000', b: '#00ff00' } }, /chave deve ter 1 char/],
    [{ ...good, palette: { a: 'vermelho', b: '#00ff00' } }, /hex como/],
    [{ ...good, frames: [] }, /frames/],
    [{ ...good, frames: [{ rows: [] }] }, /rows não vazias/],
    [{ ...good, frames: [{ rows: ['ab', 'a'] }] }, /tamanhos diferentes/],
    [{ ...good, frames: [{ rows: ['ab', '.a'] }, { rows: ['abc'] }] }, /difere do tamanho/],
    [{ ...good, frames: [{ rows: ['ab', '.x'] }] }, /fora da palette/],
  ]
  for (const [data, re] of cases) {
    const r = validateSprite(data)
    assert.equal(r.valid, false)
    assert.ok(r.errors.some((e) => re.test(e)), r.errors.join('; '))
  }

  const bad = goodSprite()
  bad.frames[0]!.rows = ['a', 'ab']
  assert.throws(() => assertValidSprite(bad), /linhas com tamanhos diferentes/)
})

test('rasterizeSpriteFrame: pixels RGBA exatos, transparente e hex', () => {
  const good = goodSprite()
  const s = rasterizeSpriteFrame(good, 0)
  assert.equal(s.width, 2)
  assert.equal(s.height, 2)
  const at = (x: number, y: number) =>
    Array.from(s.pixels.slice((y * 2 + x) * 4, (y * 2 + x) * 4 + 4))
  assert.deepEqual(at(0, 0), [255, 0, 0, 255], 'a = #ff0000')
  assert.deepEqual(at(1, 0), [0, 255, 0, 255], 'b = #00ff00')
  assert.deepEqual(at(0, 1), [0, 0, 0, 0], '. = transparente')
  assert.deepEqual(at(1, 1), [255, 0, 0, 255])

  const s2 = rasterizeSpriteFrame(good, 1)
  assert.deepEqual(Array.from(s2.pixels.slice(0, 4)), [0, 255, 0, 255], 'frame é independente')
})

test('hexToRgba: #rgb curto e #rrggbb longo', () => {
  assert.deepEqual(hexToRgba('#fff'), [255, 255, 255, 255])
  assert.deepEqual(hexToRgba('#0f0'), [0, 255, 0, 255])
  assert.deepEqual(hexToRgba('#f6c445'), [246, 196, 69, 255])
})

test('rasterizeSprite: um surface por frame, do tamanho certo', () => {
  const surfaces = rasterizeSprite(goodSprite())
  assert.equal(surfaces.length, 2)
  for (const s of surfaces) {
    assert.equal(s.width, 2)
    assert.equal(s.height, 2)
    assert.equal(s.pixels.length, 2 * 2 * 4)
  }
})

test('spriteToScript: determinístico, palette ordenada e importável', () => {
  const a = spriteToScript(goodSprite())
  const b = spriteToScript(goodSprite())
  assert.equal(a, b, 'determinístico entre execuções')

  const shuffled = goodSprite()
  shuffled.palette = { b: '#00ff00', a: '#ff0000' }
  assert.equal(spriteToScript(shuffled), a, 'palette reordenada vira o mesmo script')

  assert.match(a, /const sprite: PixelSpriteData =/)
  assert.match(a, /export default sprite/)
  assert.match(a, /from 'mirian-engine'/)
  assert.match(a, /palette: \{ "a": "#ff0000", "b": "#00ff00" \}/)
  assert.match(a, /"ab"/)

  const rel = spriteToScript(goodSprite(), {
    importSpecifier: '../../src/core/sprite/sprite-data.ts',
  })
  assert.match(rel, /from '\.\.\/\.\.\/src\/core\/sprite\/sprite-data\.ts'/)
})

test('spriteToScript: round-trip — script gerado importa e reproduz o dado', async () => {
  const good = goodSprite()
  const file = join(process.cwd(), 'tests', `.sprite-roundtrip-${Date.now()}.ts`)
  writeFileSync(
    file,
    spriteToScript(good, {
      importSpecifier: '../../src/core/sprite/sprite-data.ts',
    })
  )
  try {
    const mod = (await import(`${pathToFileURL(file).href}?t=${Date.now()}`)) as {
      default: PixelSpriteData
    }
    assert.deepEqual(mod.default, good)
  } finally {
    unlinkSync(file)
  }
})

test('demo sprites: scripts válidos, dimensões certas e rasterizáveis', () => {
  assertValidSprite(coin)
  assertValidSprite(player)
  assertValidSprite(spike)
  assertValidSprite(slime)

  assert.equal(coin.frames.length, 6, 'moeda tem 6 frames de giro')
  assert.deepEqual(spriteSize(coin), { width: 12, height: 12 })
  assert.equal(rasterizeSprite(coin).length, 6)

  assert.equal(player.frames.length, 8, 'player com 8 frames (idle/run/jump/fall)')
  assert.equal(
    Object.keys(player.animations ?? {}).sort().join(','),
    'fall,idle,jump,run',
    'clipes do player'
  )
  assert.deepEqual(spriteSize(player), { width: 16, height: 16 })

  assert.equal(spike.frames.length, 1)
  assert.deepEqual(spriteSize(spike), { width: 10, height: 14 })

  assert.equal(slime.frames.length, 2, 'slime com 2 frames de respiracao')

  const first = rasterizeSpriteFrame(coin, 0)
  let opaque = 0
  for (let i = 3; i < first.pixels.length; i += 4) if (first.pixels[i] === 255) opaque++
  assert.ok(opaque > 0 && opaque < 12 * 12, 'moeda tem área e transparência ao redor')
})