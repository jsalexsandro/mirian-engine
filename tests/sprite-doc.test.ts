import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  TRANSPARENT,
  addFrame,
  addPaletteChar,
  charAt,
  cloneSprite,
  defaultClip,
  docSize,
  dupFrame,
  floodFill,
  moveFrame,
  newSprite,
  nextPaletteChar,
  normalizeHex,
  parseSpriteScript,
  removeClip,
  removeFrame,
  removePaletteChar,
  setClip,
  setPaletteColor,
  setPixel,
  toScript,
} from '../editor/sprites/sprite-doc.ts'
import { validateSprite } from '../src/index.ts'

function makeSprite(): ReturnType<typeof newSprite> {
  return newSprite('hero', 4, 3)
}

test('newSprite: grade transparente + 1a cor válida', () => {
  const s = makeSprite()
  const r = validateSprite(s)
  assert.equal(r.valid, true)
  assert.deepEqual(docSize(s), { width: 4, height: 3 })
  assert.ok('A' in s.palette)
  for (const row of s.frames[0]!.rows) assert.equal(row, '....')
})

test('setPixel: pinta na grade e recusa fora do frame', () => {
  const d = setPixel(makeSprite(), 0, 2, 1, 'A')
  assert.equal(charAt(d, 0, 2, 1), 'A')
  assert.throws(() => setPixel(d, 0, 4, 0, 'A'))
  assert.throws(() => setPixel(d, 0, 0, 9, 'A'))
  assert.throws(() => setPixel(d, 0, 0, 0, 'Z'))
  const t = setPixel(d, 0, 0, 0, TRANSPARENT)
  assert.equal(t.frames[0]!.rows[0]![0], '.')
})

test('floodFill: preenche só a área contígua do alvo', () => {
  // parede dupla de A separa a coluna 0 (esquerda) do resto
  let s = makeSprite()
  for (const y of [0, 1, 2]) {
    s = setPixel(s, 0, 1, y, 'A')
    s = setPixel(s, 0, 2, y, 'A')
  }
  const withB = addPaletteChar(s, 'B', '#ff0000')
  const doc = floodFill(withB, 0, 0, 0, 'B')
  const r = validateSprite(doc)
  assert.equal(r.valid, true)
  assert.equal(charAt(doc, 0, 0, 0), 'B')
  assert.equal(charAt(doc, 0, 0, 2), 'B')
  // coluna direita (isolada) não foi alcançada
  assert.equal(charAt(doc, 0, 3, 1), '.')
  // a parede continua intacta
  assert.equal(charAt(doc, 0, 1, 1), 'A')
  // preencher com a mesma cor é no-op
  assert.equal(floodFill(doc, 0, 0, 0, 'B'), doc)
})

test('frames: adicionar, duplicar, mover e excluir mantêm validade', () => {
  const s = addPaletteChar(makeSprite(), 'B', '#0f0')
  let doc = setPixel(s, 0, 0, 0, 'A')
  doc = addFrame(doc)
  assert.equal(doc.frames.length, 2)
  assert.equal(charAt(doc, 1, 0, 0), '.')
  doc = dupFrame(doc, 0)
  assert.equal(doc.frames.length, 3)
  assert.equal(charAt(doc, 1, 0, 0), 'A')
  doc = moveFrame(doc, 2, -1)
  assert.equal(charAt(doc, 2, 0, 0), 'A')
  assert.equal(charAt(doc, 1, 0, 0), '.')
  assert.equal(moveFrame(doc, 0, -1), doc)
  doc = removeFrame(doc, 1)
  assert.equal(doc.frames.length, 2)
  assert.throws(() => removeFrame(removeFrame(doc, 0), 0))
  const r = validateSprite(doc)
  assert.equal(r.valid, true)
})

test('palette: recolorir, adicionar e remover (limpa pixels do char)', () => {
  let s = makeSprite()
  s = addPaletteChar(s, 'B', '#00ff00')
  s = setPaletteColor(s, 'B', '#0a0')
  assert.equal(s.palette.B, '#00aa00')
  assert.throws(() => setPaletteColor(s, 'AA', '#000'))
  assert.throws(() => addPaletteChar(s, 'B', '#000'))
  s = setPixel(s, 0, 1, 1, 'B')
  s = removePaletteChar(s, 'B')
  assert.equal(charAt(s, 0, 1, 1), '.')
  assert.ok(!('B' in s.palette))
  const only = makeSprite()
  assert.throws(() => removePaletteChar(only, 'A'))
  assert.equal(nextPaletteChar(s), 'B')
})

test('clips: setClip/removeClip/defaultClip e ajuste ao excluir frame', () => {
  let s = defaultClip(makeSprite(), 12, true)
  assert.ok(s.animations?.default)
  assert.deepEqual(s.animations!.default!.frames, [0])
  s = addFrame(s)
  s = setClip(s, 'run', { frames: [1, 0], fps: 12 })
  assert.deepEqual(s.animations!.run!.frames, [1, 0])
  s = removeClip(s, 'run')
  assert.ok(!s.animations?.run)
  s = removeFrame(s, 0)
  assert.deepEqual(s.animations!.default!.frames, [0])
  const r = validateSprite(s)
  assert.equal(r.valid, true)
})

test('clone deixa o original intocado (imutabilidade)', () => {
  const s = makeSprite()
  const c = cloneSprite(s)
  c.frames[0]!.rows[0] = 'AAAA'
  assert.equal(s.frames[0]!.rows[0], '....')
})

test('normalizeHex expande #rgb → #rrggbb', () => {
  assert.equal(normalizeHex('#f6c445'), '#f6c445')
  assert.equal(normalizeHex('#0a0'), '#00aa00')
})

test('round-trip toScript → parseSpriteScript devolve o mesmo sprite', () => {
  let s = makeSprite()
  s = addPaletteChar(s, 'B', '#0f0')
  s = setPaletteColor(s, 'B', '#0a0')
  s = setClip(s, 'run', { frames: [0], fps: 12, loop: true })
  s = setPixel(s, 0, 1, 1, 'A')
  const text = toScript(s)
  const parsed = parseSpriteScript(text)
  const r = validateSprite(parsed)
  assert.equal(r.valid, true)
  assert.deepEqual(parsed, s)
})

test('parseSpriteScript: chaves sem aspas (TS) e strings preservadas', () => {
  const text = `import type { PixelSpriteData } from 'mirian-engine'
  const sprite: PixelSpriteData = {
    version: 1,
    name: "hero",
    palette: { B: "#0d47a1", p: "#4fc3f7" },
    frames: [{ rows: ["..", ".B"] }],
    animations: { default: { frames: [0], fps: 12, loop: true } }
  }
  export default sprite`
  const s = parseSpriteScript(text)
  assert.equal(s.name, 'hero')
  assert.equal(s.palette.B, '#0d47a1')
  assert.equal(charAt(s, 0, 1, 1), 'B')
})

test('parseSpriteScript rejeita arquivos malformados com mensagem amigável', () => {
  assert.throws(() => parseSpriteScript('const sprite = "x"'), /Não encontrei o sprite/)
  assert.throws(() => parseSpriteScript('const hero = {}'), /Sprite inválido/)
  assert.throws(() => parseSpriteScript('const sprite = { name: "x" }'), /Sprite inválido/)
  assert.throws(
    () =>
      parseSpriteScript(`const sprite = { version: 1, name: "x", palette: { A: "#00f" },
      frames: [{ rows: ["aa"] }] }`),
    /Sprite inválido/
  )
})

test('clone + ops nunca deixam doc inválido (validação do core)', () => {
  let doc = defaultClip(newSprite('hero', 4, 3), 10, true)
  const ops = [
    (d: ReturnType<typeof newSprite>) => setPixel(d, 0, 0, 0, 'A'),
    (d: ReturnType<typeof newSprite>) => addFrame(d),
    (d: ReturnType<typeof newSprite>) => dupFrame(d, 0),
    (d: ReturnType<typeof newSprite>) => moveFrame(d, 1, -1),
    (d: ReturnType<typeof newSprite>) => removeFrame(d, 0),
  ]
  // cada op constrói sobre o resultado anterior; nenhuma deixa doc inválido
  for (const op of ops) {
    doc = op(doc)
    const r = validateSprite(doc)
    assert.equal(r.valid, true)
    assert.ok(doc.frames.length >= 1, 'sprite sempre mantém ao menos 1 frame')
  }
})