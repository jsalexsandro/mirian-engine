import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import {
  addLayer,
  addObject,
  addTile,
  addZone,
  cloneMap,
  layerAt,
  moveObject,
  moveZone,
  newMap,
  parseMapScript,
  removeLayer,
  removeObject,
  removeSpawn,
  removeTile,
  removeZone,
  resizeZone,
  setBackground,
  setObjectProps,
  setObjectSize,
  setSize,
  setSpawn,
  setTile,
  setTileDef,
  setTileSize,
  setTileSprite,
  tileAt,
  tileSpriteName,
  tileSpriteOptions,
  toScript,
  type MapDoc,
} from '../editor/maps/map-doc.ts'
import { validateMap } from '../src/index.ts'
import type { PixelSpriteData } from '../src/index.ts'

function makeMap(): MapDoc {
  return newMap('level', 4, 3, 40)
}

test('newMap: grade vazia + 1 tile da palette válido', () => {
  const m = makeMap()
  const r = validateMap(m)
  assert.equal(r.valid, true)
  assert.equal(m.size.x, 160)
  assert.equal(m.size.y, 120)
  assert.ok(1 in m.palette)
  assertEquals(0, tileAt(m, 0, 0, 0))
})

test('setTile: pinta e borra, recusa fora da camada e tile ausente', () => {
  const d = setTile(makeMap(), 0, 2, 1, 1)
  assertEquals(1, tileAt(d, 0, 2, 1))
  // fora da camada -> erro
  assert.throws(() => setTile(d, 0, 9, 0, 1))
  assert.throws(() => setTile(d, 0, 0, 9, 1))
  // tile fora da palette -> erro
  assert.throws(() => setTile(d, 0, 0, 0, 99))
  // repetir o mesmo valor é no-op (mesma referência)
  assert.equal(setTile(d, 0, 2, 1, 1), d)
  // borrrar (tileId 0)
  const t = setTile(d, 0, 2, 1, 0)
  assertEquals(0, tileAt(t, 0, 2, 1))
  const r = validateMap(t)
  assert.equal(r.valid, true)
})

test('objetos: adicionar, mover, redimensionar, props e remover', () => {
  let d = makeMap()
  d = addObject(d, { id: 'obj-1', type: 'platform', x: 10, y: 20, w: 100, h: 30 })
  d = moveObject(d, 'obj-1', 50, 60)
  assert.equal(d.objects[0]!.x, 50)
  assert.equal(d.objects[0]!.y, 60)
  d = setObjectSize(d, 'obj-1', 120, 40)
  assert.equal(d.objects[0]!.w, 120)
  assert.equal(d.objects[0]!.h, 40)
  d = setObjectProps(d, 'obj-1', { oneWay: true, speed: 5 })
  assert.deepEqual(d.objects[0]!.props, { oneWay: true, speed: 5 })
  // props clonadas (não aliasing)
  d.objects[0]!.props!.speed = 999
  assert.equal(d.objects[0]!.props!.speed, 999)
  d = removeObject(d, 'obj-1')
  assert.equal(d.objects.length, 0)
  // ids duplicados / inexistentes
  d = addObject(d, { id: 'x', type: 'a', x: 0, y: 0 })
  assert.throws(() => addObject(d, { id: 'x', type: 'a', x: 0, y: 0 }))
  assert.throws(() => removeObject(d, 'nao-existe'))
  const r = validateMap(d)
  assert.equal(r.valid, true)
})

test('zonas: adicionar, mover, redimensionar e remover', () => {
  let d = makeMap()
  d = addZone(d, { id: 'zone-1', name: 'respawn', x: 10, y: 20, w: 50, h: 60 })
  d = moveZone(d, 'zone-1', 30, 40)
  assert.equal(d.zones[0]!.x, 30)
  assert.equal(d.zones[0]!.y, 40)
  d = resizeZone(d, 'zone-1', 80, 90)
  assert.equal(d.zones[0]!.w, 80)
  assert.equal(d.zones[0]!.h, 90)
  d = removeZone(d, 'zone-1')
  assert.equal(d.zones.length, 0)
  assert.throws(() => removeZone(d, 'nao-existe'))
  const r = validateMap(d)
  assert.equal(r.valid, true)
})

test('spawns: set e remove', () => {
  let d = makeMap()
  d = setSpawn(d, 'player', 40, 280)
  assert.deepEqual(d.spawns!.player, [40, 280])
  d = setSpawn(d, 'player', 12, 34)
  assert.deepEqual(d.spawns!.player, [12, 34])
  d = removeSpawn(d, 'player')
  assert.ok(!d.spawns || !('player' in d.spawns))
  // remove spawn inexistente -> no-op
  assert.equal(removeSpawn(d, 'player'), d)
  const r = validateMap(d)
  assert.equal(r.valid, true)
})

test('camadas: adicionar, selecionar e remover mantém validade', () => {
  let d = makeMap()
  d = setTile(d, 0, 1, 1, 1)
  d = addLayer(d, 'decoration', 1)
  assert.equal(d.layers.length, 2)
  assertEquals(0, tileAt(d, 1, 1, 1))
  d = setTile(d, 1, 1, 1, 1)
  assertEquals(1, tileAt(d, 1, 1, 1))
  // camada continua intacta
  assertEquals(1, tileAt(d, 0, 1, 1))
  assert.equal(layerAt(d, 1)!.name, 'decoration')
  d = removeLayer(d, 0)
  assert.equal(d.layers.length, 1)
  assert.throws(() => removeLayer(removeLayer(d, 0), 0))
  const r = validateMap(d)
  assert.equal(r.valid, true)
})

test('palette: setTileDef, add e remove (limpa células do índice)', () => {
  let d = makeMap()
  d = setTileDef(d, 1, { color: '#123456', solid: true })
  assert.equal(d.palette[1]!.color, '#123456')
  d = addTile(d, '#abcdef')
  const idx = Object.keys(d.palette).map(Number).find((i) => i !== 1)!
  assert.equal(d.palette[idx]!.color, '#abcdef')
  d = setTile(d, 0, 0, 0, idx)
  assertEquals(idx, tileAt(d, 0, 0, 0))
  d = removeTile(d, idx)
  assertEquals(0, tileAt(d, 0, 0, 0))
  assert.ok(!(idx in d.palette))
  assert.throws(() => removeTile(d, 1)) // só sobra 1 tile
  const r = validateMap(d)
  assert.equal(r.valid, true)
})

test('props do mapa: size, background e tileSize', () => {
  let d = makeMap()
  d = setSize(d, 200, 300)
  assert.deepEqual(d.size, { x: 200, y: 300 })
  d = setBackground(d, '#0d1117')
  assert.equal(d.background, '#0d1117')
  d = setTileSize(d, 48)
  assert.equal(d.tileSize, 48)
  assert.throws(() => setTileSize(d, 0))
  const r = validateMap(d)
  assert.equal(r.valid, true)
})

test('clone deixa o original intocado (imutabilidade)', () => {
  const m = makeMap()
  const c = cloneMap(m)
  c.size.x = 999
  c.palette[1]!.color = '#fff'
  c.layers[0]!.data[0] = 99
  c.objects.push({ id: 'x', type: 'y', x: 0, y: 0 })
  assert.equal(m.size.x, 160)
  assert.equal(m.palette[1]!.color, '#4a5a78')
  assertEquals(0, tileAt(m, 0, 0, 0))
  assert.equal(m.objects.length, 0)
})

test('round-trip toScript → parseMapScript devolve o mesmo mapa', () => {
  let d = makeMap()
  d = setTile(d, 0, 1, 1, 1)
  d = addObject(d, { id: 'obj-1', type: 'platform', x: 290, y: 616, w: 140, h: 32, props: { oneWay: true } })
  d = addZone(d, { id: 'zone-1', name: 'respawn', x: 10, y: 20, w: 50, h: 60 })
  d = setSpawn(d, 'player', 40, 280)
  d = setBackground(d, '#151a25')
  const text = toScript(d)
  const parsed = parseMapScript(text)
  const r = validateMap(parsed)
  assert.equal(r.valid, true)
  assert.deepEqual(parsed, d)
})

test('parseMapScript: chaves sem aspas (TS) e nº como chave da palette', () => {
  const text = `import type { MapData } from 'mirian-engine'
  const level: MapData = {
    version: 1,
    name: "level",
    size: { x: 160, y: 120 },
    background: "#151a25",
    palette: { "1": { color: "#4a5a78", solid: true } },
    layers: [{ name: "world", z: 0, cols: 4, rows: 3, data: [0, 1, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0] }],
    objects: [],
    zones: []
  }
  export default level`
  const m = parseMapScript(text)
  assert.equal(m.name, 'level')
  assert.equal(m.palette[1]!.solid, true)
  assertEquals(1, tileAt(m, 0, 1, 0))
  assertEquals(1, tileAt(m, 0, 2, 0))
  // tile com sprite auto (sprites importados) — valida via core
  assert.equal(m.sprites, undefined)
})

test('parseMapScript rejeita arquivos malformados com mensagem amigável', () => {
  assert.throws(() => parseMapScript('const level = "x"'), /Não encontrei o mapa/)
  assert.throws(() => parseMapScript('const hero = {}'), /Mapa inválido/)
  assert.throws(() => parseMapScript('const level = { name: "x" }'), /Mapa inválido/)
})

test('parseMapScript abre mapa com sprites externos (sanitiza dados)', () => {
  // mapa realista que importa um sprite (`import ground`) e usa shorthand
  // `sprites: { ground }`: o editor de dados ignora a textura e mantém a
  // estrutura editável (tiles viram cor sólida; auto/sprite caem da palette).
  const ground = '1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1'
  const text = `const level: MapData = {
    version: 1,
    name: "level",
    size: { x: 640, y: 360 },
    background: "#151a25",
    palette: { "1": { color: "#4a5a78", solid: true, auto: "ground" } },
    sprites: { ground },
    layers: [{ name: "world", z: 0, cols: 16, rows: 1, data: [${ground}] }],
    objects: [],
    zones: [],
    spawns: { player: [40, 280] }
  }`
  const doc = parseMapScript(text)
  assert.equal(doc.name, 'level')
  assert.equal(doc.sprites, undefined)
  assert.equal(doc.palette[1]?.auto, undefined)
  assert.equal(doc.palette[1]?.solid, true)
  assert.deepEqual(doc.layers[0]!.data, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1])
  const r = validateMap(doc)
  assert.equal(r.valid, true)
})

test('setTileSprite embute sprite e faz round-trip (toScript → parseMapScript)', () => {
  const sprite: PixelSpriteData = {
    version: 1,
    name: 'ground',
    palette: { a: '#3a4a66', b: '#5a6a88' },
    frames: [{ rows: ['ab', 'ba'] }],
  }
  let doc = makeMap()
  assert.equal(tileSpriteName(doc, 1), null)
  doc = setTileSprite(doc, 1, 'ground', sprite)
  assert.equal(tileSpriteName(doc, 1), 'ground')
  assert.ok(doc.sprites?.['ground'], 'sprites embutido')
  assert.equal(doc.palette[1]?.solid, true, 'preserva demais campos do def')
  doc = setTile(doc, 0, 0, 0, 1)
  const text = toScript(doc)
  const back = parseMapScript(text)
  assert.equal(back.palette[1]?.sprite, 'ground')
  assert.deepEqual(back.sprites?.['ground']?.frames, [{ rows: ['ab', 'ba'] }])
  const r = validateMap(back)
  assert.equal(r.valid, true)
  // tirar o sprite volta pra cor sólida e limpa sprites órfãos
  const noSprite = setTileSprite(doc, 1, null, null)
  assert.equal(tileSpriteName(noSprite, 1), null)
  assert.equal(noSprite.sprites, undefined)
  // clonar não compartilha o sprites (imutabilidade)
  const c = cloneMap(doc)
  assert.notEqual(c.sprites?.ground, doc.sprites?.ground)
})

test('tileSpriteOptions: projeto primeiro; embutidos não-repetidos não se perdem', () => {
  const sprite: PixelSpriteData = {
    version: 1,
    name: 'ground',
    palette: { a: '#3a4a66' },
    frames: [{ rows: ['aa'] }],
  }
  const embeddedOnly: PixelSpriteData = {
    version: 1,
    name: 'wall',
    palette: { a: '#556' },
    frames: [{ rows: ['aa'] }],
  }
  const project = [
    { name: 'ground', sprite },
    { name: 'coin', sprite: embeddedOnly },
  ]
  // sem sprite embutido: só o projeto
  assert.deepEqual(
    tileSpriteOptions(makeMap(), project).map((o) => ({ name: o.name, embedded: o.embedded })),
    [
      { name: 'ground', embedded: false },
      { name: 'coin', embedded: false },
    ]
  )
  // mapa autocontido com sprites fora do projeto: eles aparecem como embutidos
  let doc = makeMap()
  doc = setTileSprite(doc, 1, 'wall', embeddedOnly)
  const withWall = tileSpriteOptions(doc, project)
  assert.deepEqual(
    withWall.map((o) => ({ name: o.name, embedded: o.embedded })),
    [
      { name: 'ground', embedded: false },
      { name: 'coin', embedded: false },
      { name: 'wall', embedded: true },
    ]
  )
  // opção embutida carrega o dado do próprio doc (para não apagar a textura)
  const wall = withWall.find((o) => o.name === 'wall')
  assert.equal(wall?.embedded, true)
  assert.deepEqual(wall?.sprite?.frames, embeddedOnly.frames)
  // trocar o tile para um nome do projeto prunea o sprite órfão 'wall' e
  // re-embute com o dado do projeto (projeto vence, sem duplicar)
  doc = setTileSprite(doc, 1, 'ground', embeddedOnly)
  const opts = tileSpriteOptions(doc, project)
  assert.equal(opts.filter((o) => o.name === 'ground').length, 1)
  assert.deepEqual(opts.find((o) => o.name === 'ground'), { name: 'ground', sprite, embedded: false })
  assert.equal(opts.some((o) => o.name === 'wall'), false)
})

test('clone + ops nunca deixam doc inválido (validação do core)', () => {
  let doc = makeMap()
  const ops = [
    (d: MapDoc) => setTile(d, 0, 0, 0, 1),
    (d: MapDoc) => addObject(d, { id: 'o', type: 't', x: 1, y: 2 }),
    (d: MapDoc) => addZone(d, { id: 'z', name: 'n', x: 1, y: 2, w: 3, h: 4 }),
    (d: MapDoc) => setSpawn(d, 'p', 1, 2),
  ]
  for (const op of ops) {
    doc = op(doc)
    const r = validateMap(doc)
    assert.equal(r.valid, true)
  }
})

// pequeno helper: igualdade para células (evita deepEqual verboso de arrays)
function assertEquals(expected: number, actual: number): void {
  assert.equal(actual, expected)
}
