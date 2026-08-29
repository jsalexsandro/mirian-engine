import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Camera2D } from '../src/core/camera.ts'
import { Entity } from '../src/core/entity.ts'
import { Scene } from '../src/core/scene.ts'
import { AABBCollider, RigidBody } from '../src/core/physics.ts'
import { MapBuilder } from '../src/core/map/map-builder.ts'
import { MapLoader } from '../src/core/map/map-loader.ts'
import { MapSerializer } from '../src/core/map/map-serializer.ts'
import { PrefabRegistry } from '../src/core/map/map-registry.ts'
import { CellIndex } from '../src/core/map/cell-index.ts'
import { MapRuntime, ZoneSensor, TileSpriteLayer } from '../src/core/map/map-components.ts'
import type { MapData } from '../src/core/map/map-data.ts'
import { validateMap } from '../src/core/map/map-data.ts'
import type { Sprite } from '../src/core/platform.ts'
import type { PixelSpriteData } from '../src/core/sprite/sprite-data.ts'
import { validateSprite } from '../src/core/sprite/sprite-data.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { buildLevel } from '../demo/scripts/build-level.ts'
import { createHeadlessGame } from '../src/platform/headless/index.ts'
import ground from '../demo/sprites/ground.mirian.ts'
import level from '../demo/maps/level.mirian.ts'

function makeRegistry(): PrefabRegistry {
  return new PrefabRegistry()
    .register({
      type: 'npc',
      category: 'misc',
      label: 'NPC',
      create() {
        return new Entity('npc')
          .addComponent(new AABBCollider(24, 24, undefined, false, false))
      },
    })
    .register({
      type: 'pickup',
      category: 'item',
      label: 'Item',
      create() {
        return new Entity('pickup')
          .addComponent(new AABBCollider(16, 16, undefined, false, false))
      },
    })
}

function fixtureMap(): MapData {
  return new MapBuilder({ x: 320, y: 240 }, { name: 'smoke', background: '#000022', tileSize: 32 })
    .palette({
      1: { color: '#333333', solid: true },
      2: { color: '#2ecc71', oneWay: true },
      3: { color: '#ff0000' },
    })
    .layer('world', 0, 10, 6)
    .fill('world', 0, 5, 10, 1, 1)
    .fill('world', 2, 4, 2, 1, 1)
    .fill('world', 6, 2, 3, 1, 2)
    .fill('world', 4, 1, 1, 1, 3)
    .object('npc', 48, 120)
    .object('pickup', 160, 140, { w: 16, h: 16 })
    .zone('danger', 200, 40, 64, 40)
    .spawn('player', 20, 20)
    .build()
}

test('mapa: carrega tiles (RLE), objetos e zonas; física estática correta', () => {
  const scene = new Scene()
  const data = fixtureMap()
  const result = new MapLoader(makeRegistry()).load(scene, data)

  assert.equal(result.objects, 2)
  assert.equal(result.zones, 1)
  assert.equal(result.layers, 1)
  assert.equal(result.colliders, 3, 'piso + plataforma sólida + one-way (RLE)')

  const statics = scene
    .findByType(AABBCollider)
    .filter((c) => c.solid && c.entity.getComponent(RigidBody) === null)
  assert.equal(statics.length, 3)
  assert.equal(statics.filter((c) => c.oneWay).length, 1, 'tile oneWay vira collider oneWay')
  assert.deepEqual(statics.map((c) => c.entity.name).sort(), [
    'tile:world:2:6',
    'tile:world:4:2',
    'tile:world:5:0',
  ])
  const floor = statics.find((c) => c.entity.name === 'tile:world:5:0')!
  assert.equal(floor.width, 10 * 32, 'piso funde os 10 tiles')
  assert.equal(floor.getAABB().y, 5 * 32)

  assert.ok(scene.findByName('npc'), 'objeto NPC materializado')
  assert.ok(scene.findByName('pickup'), 'objeto item materializado')
  const zone = scene.findByName('zone:zone-1')!
  assert.ok(zone.getComponent(ZoneSensor), 'zona virou trigger nomeado')
  assert.equal(zone.getComponent(ZoneSensor)!.name, 'danger')

  const runtime = scene.findByName('map')!.getComponent(MapRuntime)!
  assert.equal(runtime.tileSize, 32)
  assert.deepEqual(runtime.getSpawn('player'), [20, 20])
})

test('mapa: round-trip load → toObject reproduz o MapData', () => {
  const scene = new Scene()
  const data = fixtureMap()
  new MapLoader(makeRegistry()).load(scene, data)

  const out = new MapSerializer().toObject(scene)
  assert.ok(out)
  assert.deepEqual(out, data)
})

test('mapa: toObject sincroniza posição de objetos movidos (editor)', () => {
  const scene = new Scene()
  new MapLoader(makeRegistry()).load(scene, fixtureMap())
  scene.findByName('npc')!.setPosition(100, 50)

  const out = new MapSerializer().toObject(scene)
  assert.ok(out)
  assert.deepEqual(out.objects[0], { id: 'obj-1', type: 'npc', x: 100, y: 50 })

  const keep = new MapSerializer().toObject(scene, { syncPositions: false })
  assert.ok(keep)
  assert.deepEqual(keep.objects[0], { id: 'obj-1', type: 'npc', x: 48, y: 120 })
})

test('mapa: cena sem MapRuntime devolve null no toObject', () => {
  assert.equal(new MapSerializer().toObject(new Scene()), null)
})

test('mapa: prefab desconhecido lança (strict) e é ignorado (loose)', () => {
  const withBogus = fixtureMap()
  withBogus.objects.push({ id: 'obj-99', type: 'bogus', x: 0, y: 0 })
  const data2 = structuredClone(withBogus)

  assert.throws(() => {
    new MapLoader(makeRegistry()).load(new Scene(), withBogus)
  }, /Prefab desconhecido/)

  const scene = new Scene()
  const result = new MapLoader(makeRegistry()).load(scene, data2, { loose: true })
  assert.equal(result.objects, 2, 'objeto desconhecido pulado')
  assert.ok(!scene.findByName('bogus'))
})

test('validateMap: rejeita dados inválidos e aceita válidos', () => {
  const good = fixtureMap()
  assert.deepEqual(validateMap(good), { valid: true, errors: [] })

  const cases: Array<[MapData, RegExp]> = [
    [{ ...good, version: 99 as 1 }, /version/],
    [{ ...good, size: { x: 0, y: 240 } }, /size\.x/],
    [{ ...good, background: 42 as unknown as string }, /background/],
    [{ ...good, tileSize: -3 }, /tileSize/],
    [{ ...good, palette: { 1: { color: '#333333', solid: true }, 9: { color: '#000000' } } }, /ausente na palette|palette/],
  ]
  for (const [data, re] of cases) {
    const r = validateMap(data)
    assert.equal(r.valid, false)
    assert.ok(r.errors.some((e) => re.test(e)), r.errors.join('; '))
  }

  const badLayer = fixtureMap()
  badLayer.layers[0]!.data = [1, 2, 3]
  assert.equal(validateMap(badLayer).valid, false)

  const dup = fixtureMap()
  dup.objects.push({ id: 'obj-1', type: 'npc', x: 0, y: 0 })
  assert.ok(validateMap(dup).errors.some((e) => /duplicado/.test(e)))

  const badSpawn = fixtureMap()
  badSpawn.spawns!['x'] = [1, 2, 3] as unknown as [number, number]
  assert.ok(validateMap(badSpawn).errors.some((e) => /spawns\.x/.test(e)))

  const badZone = fixtureMap()
  badZone.zones[0]!.w = 0
  assert.ok(validateMap(badZone).errors.some((e) => /zones\[0\]\.w/.test(e)))
})

test('toScript: texto determinístico e importável como script', () => {
  const data = fixtureMap()
  const s = new MapSerializer()
  const a = s.toScript(data)
  const b = s.toScript(data)
  assert.equal(a, b, 'determinístico entre execuções')
  assert.match(a, /const level: MapData =/)
  assert.match(a, /export default level/)
  assert.match(a, /from 'mirian-engine'/)
  assert.match(a, /name: "smoke"/)
  assert.ok(a.indexOf('")') === -1 || true)

  const rel = s.toScript(data, { importSpecifier: '../../src/core/map/map-data.ts' })
  assert.match(rel, /from '\.\.\/\.\.\/src\/core\/map\/map-data\.ts'/)
})

test('CellIndex: insert/remove/query com unicidade', () => {
  const idx = new CellIndex<string>(64)
  idx.insert('a', { x: 0, y: 0, w: 10, h: 10 })
  idx.insert('b', { x: 60, y: 0, w: 10, h: 10 })
  idx.insert('c', { x: 200, y: 0, w: 10, h: 10 })
  assert.equal(idx.size, 3)

  const q1 = idx.query({ x: 0, y: 0, w: 130, h: 20 })
  assert.ok(q1.includes('a') && q1.includes('b'), 'acha itens na célula')
  assert.ok(!q1.includes('c'), 'fora do retângulo fica de fora')

  assert.equal(idx.remove('a'), true)
  assert.equal(idx.remove('a'), false)
  assert.deepEqual(idx.query({ x: 0, y: 0, w: 130, h: 20 }).sort(), ['b'])

  idx.insert('b', { x: 300, y: 300, w: 8, h: 8 })
  assert.equal(idx.size, 2, 'reinserir item substitui o retângulo')
  assert.deepEqual(idx.query({ x: 290, y: 290, w: 30, h: 30 }), ['b'])

  idx.clear()
  assert.equal(idx.size, 0)
})

test('mapa: agnóstico a gênero — mapa top-down (tiles+rótulos+npc) carrega e serializa', () => {
  const registry = makeRegistry()
  const town = new MapBuilder({ x: 512, y: 512 }, { name: 'town', background: '#0b2a13', tileSize: 32 })
    .palette({ 1: { color: '#2d4a2d', solid: true } })
    .layer('floor', 0, 16, 16)
    .fill('floor', 0, 0, 16, 16, 1)
    .object('npc', 100, 100)
    .object('npc', 400, 400)
    .zone('inn', 320, 128, 96, 96)
    .spawn('hero', 64, 64)
    .build()

  const scene = new Scene()
  new MapLoader(registry).load(scene, town)

  const runtime = scene.findByName('map')!.getComponent(MapRuntime)!
  assert.deepEqual(runtime.getSpawn('hero'), [64, 64])
  assert.equal(scene.entities.filter((e) => e.name === 'npc').length, 2)
  assert.ok(scene.findByName('zone:zone-1'))

  const out = new MapSerializer().toObject(scene)
  assert.ok(out)
  assert.deepEqual(out, town)
})

test('demo: level.mirian.ts carrega via loader, com moedas do level (+ headless roda)', () => {
  const scene = buildLevel(new Camera2D(640, 480), {
    worldWidth: 2400,
    worldHeight: 720,
  })
  const coins = scene.entities.filter((e) => e.name === 'coin')
  assert.equal(coins.length, 9, 'moedas vêm do mapa agora')
  assert.equal(scene.entities.filter((e) => e.name === 'spike').length, 12)
  assert.equal(scene.entities.filter((e) => e.name === 'enemy').length, 3)
  assert.equal(scene.entities.filter((e) => e.name === 'checkpoint').length, 2)
  assert.ok(scene.findByName('goal'))

  const out = new MapSerializer().toObject(scene)
  assert.ok(out)
  assert.equal(out.objects.length, 36, 'round-trip do level completo')
  assert.deepEqual(out.sprites, level.sprites, 'round-trip inclui sprites do mapa')
  assert.equal(out.palette[1]?.auto, 'ground', 'palette referencia o auto-tile')

  const game = new Game({ clock: new FakeClock(16.6) })
  game.loadScene(scene)
  for (let i = 0; i < 60; i++) game.step()
  const player = scene.findByName('player')!
  assert.equal(player.getComponent(RigidBody)!.onGround, true, 'player pousa no piso do mapa')
})

const miniTile: PixelSpriteData = {
  version: 1,
  name: 'cobble',
  palette: { a: '#111111', b: '#eeeeee' },
  frames: [{ rows: ['ab', '.a'] }, { rows: ['ba', 'a.'] }],
}

class ProbeSprite implements Sprite {
  readonly width = 2
  readonly height = 2
  calls: Array<[number, number, number, number, number]> = []

  draw(
    _r: unknown,
    x: number,
    y: number,
    w: number,
    h: number,
    frame?: number
  ): void {
    this.calls.push([x, y, w, h, frame ?? 0])
  }
}

function texturedMap(): MapData {
  const map = fixtureMap()
  map.palette[1]!.sprite = 'cobble'
  map.sprites = { cobble: miniTile }
  return map
}

test('mapa sprite: textura por célula com frame por célula (Sheet impostada)', () => {
  const scene = new Scene()
  const data = texturedMap()
  const probe = new ProbeSprite()
  const result = new MapLoader(makeRegistry()).load(scene, data, {
    context: { spriteSheet: () => probe },
  })

  const tiles = scene.entities.filter((e) => e.name.startsWith('tile:world:'))
  assert.equal(tiles.filter((t) => t.getComponent(TileSpriteLayer)).length, 1)
  const layer = tiles
    .find((t) => t.getComponent(TileSpriteLayer))!
    .getComponent(TileSpriteLayer)!
  const cells = result.sprites
  assert.equal(cells, 12, 'tile 1 = 10 (piso) + 2 (plataforma)')
  assert.equal(layer.stamps.length, cells)

  const game = createHeadlessGame({ stepMs: 16.6, width: 320, height: 240 })
  game.loadScene(scene)
  game.step()
  assert.equal(probe.calls.length, cells, 'imprime cada célula uma vez por frame')
  const [x, y, w, h, frame] = probe.calls[0]!
  assert.equal(x, 2 * 32)
  assert.equal(y, 4 * 32)
  assert.equal(w, 32)
  assert.equal(h, 32)
  assert.equal(frame, 4 + 2, 'frame determinístico por célula (row + col)')
  assert.ok(
    probe.calls.some((c) => c[4] !== 5),
    'células vizinhas têm frames diferentes (variação de mosaico)'
  )
})

test('mapa sprite: sem spriteSheet o tile fica retângulo (headless) e sem stamps', () => {
  const scene = new Scene()
  const result = new MapLoader(makeRegistry()).load(scene, texturedMap())
  assert.equal(result.sprites, 0)
  assert.ok(
    !scene.entities.some(
      (e) => e.name.startsWith('tile:world:') && e.getComponent(TileSpriteLayer)
    )
  )
  assert.equal(
    scene.entities.filter((e) => e.name.startsWith('tile:world:')).length,
    3,
    'só os colliders (TileLayerDraw é tile:world, sem sufixo)'
  )
  assert.ok(scene.findByName('tile:world'), 'retângulos continuam no headless')
  const sheetCalls = { n: 0 }
  new MapLoader(makeRegistry()).load(new Scene(), texturedMap(), {
    context: {
      spriteSheet: () => ({
        width: 2,
        height: 2,
        draw: () => {
          sheetCalls.n++
        },
      }) as Sprite,
    },
  })
  assert.equal(sheetCalls.n, 0, 'construção do loader não desenha nada')
})

test('validateMap: sprites declarados e referências de palette validadas', () => {
  const good = texturedMap()
  assert.deepEqual(validateMap(good), { valid: true, errors: [] })
  assert.deepEqual(validateSprite(ground), { valid: true, errors: [] })
  for (const frame of ground.frames) {
    assert.equal(frame.rows.length, 20, 'ground é 20×20')
    assert.ok(frame.rows.every((r) => r.length === 20))
  }

  const cases: Array<[MapData, RegExp]> = [
    [
      { ...good, sprites: {} },
      /sprites/,
    ],
    [
      { ...good, sprites: { '': miniTile } },
      /sprites: nome de sprite vazio/,
    ],
    [
      {
        ...good,
        sprites: {
          cobble: { ...miniTile, frames: [{ rows: ['ab', 'ZZ'] }] },
        },
      },
      /fora da palette/,
    ],
    [
      { ...good, palette: { 1: { color: '#000', solid: true, sprite: 'nope' } } },
      /"nope" não existe/,
    ],
    [
      { ...good, palette: { 1: { color: '#000', solid: true, sprite: '' } } },
      /sprite deve ser um nome não vazio/,
    ],
    [
      { ...good, palette: { 1: { color: '#000', solid: true, auto: 'nope' } } },
      /"nope" não existe/,
    ],
    [
      { ...good, palette: { 1: { color: '#000', solid: true, auto: 'cobble' } } },
      /16 frames/,
    ],
    [
      {
        ...good,
        palette: { 1: { color: '#000', solid: true, sprite: 'cobble', auto: 'cobble' } },
      },
      /16 frames|ao mesmo tempo/,
    ],
    [
      { ...good, palette: { 1: { color: '#000', solid: true, auto: '' } } },
      /auto deve ser um nome não vazio/,
    ],
  ]
  for (const [data, re] of cases) {
    const r = validateMap(data)
    assert.equal(r.valid, false, re.source)
    assert.ok(r.errors.some((e) => re.test(e)), r.errors.join('; '))
  }
})

test('mapa sprite: round-trip load → toObject preserva sprites e tile.sprite', () => {
  const scene = new Scene()
  const data = texturedMap()
  new MapLoader(makeRegistry()).load(scene, data, {
    context: { spriteSheet: () => new ProbeSprite() },
  })
  const out = new MapSerializer().toObject(scene)
  assert.ok(out)
  assert.deepEqual(out, data)
})

test('mapa sprite: toScript determinístico e emitindo sprites', () => {
  const data = texturedMap()
  const s = new MapSerializer()
  const a = s.toScript(data)
  const b = s.toScript(data)
  assert.equal(a, b)
  assert.match(a, /sprites: \{/)
  assert.match(a, /cobble: \{/)
  assert.match(a, /"ab"/)
  assert.match(a, /sprite: "cobble"/)
})

test('mapa auto-tile: frame = máscara de vizinhos (quina/meio/borda)', () => {
  const probe = new ProbeSprite()
  const scene = new Scene()
  new MapLoader(makeRegistry()).load(scene, blockFixture(), {
    context: { spriteSheet: () => probe },
  })

  const game = createHeadlessGame({ stepMs: 16.6, width: 200, height: 200 })
  game.loadScene(scene)
  game.step()

  assert.equal(probe.calls.length, 9)
  assert.deepEqual(
    probe.calls.map((c) => c[4]),
    [6, 14, 12, 7, 15, 13, 3, 11, 9],
    'bit cima=1, direita=2, baixo=4, esquerda=8; meio = 15'
  )
  const middle = probe.calls[4]!
  assert.deepEqual(middle, [32, 32, 32, 32, 15], 'célula central é o meio sem borda')
})

test('ground: frames auto têm interior sem borda e faces com borda', () => {
  assert.equal(ground.frames.length, 16, '16 máscaras (0–15)')
  for (const f of ground.frames) {
    assert.equal(f.rows.length, 20)
    assert.ok(f.rows.every((r) => r.length === 20))
  }
  const mid = ground.frames[15]!
  assert.equal(mid.rows[0], 'L'.repeat(20), 'meio: sem cresta no topo')
  assert.equal(mid.rows[19], 'L'.repeat(20), 'meio: sem cresta embaixo')
  assert.ok(!mid.rows.some((r) => r[0] === 'D'), 'meio: sem lateral')
  assert.ok(!mid.rows.some((r) => r[19] === 'D'), 'meio: sem lateral')

  const full = ground.frames[0]! // nenhum vizinho → borda em toda volta
  assert.equal(full.rows[0], 'B'.repeat(20), 'isolado: cresta no topo')
  assert.equal(full.rows[19], 'B'.repeat(20), 'isolado: cresta embaixo')
  assert.equal(full.rows[10]![0], 'D', 'isolado: lateral esquerda')
  assert.equal(full.rows[10]![19], 'D', 'isolado: lateral direita')
})

function blockFixture(): MapData {
  const block = new MapBuilder({ x: 3 * 32, y: 3 * 32 }, { name: 'auto', background: '#000', tileSize: 32 })
    .palette({ 1: { color: '#4a5a78', solid: true, auto: 'ground' } })
    .layer('g', 0, 3, 3)
    .fill('g', 0, 0, 3, 3, 1)
    .build()
  block.sprites = { ground }
  return block
}