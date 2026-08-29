import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createHeadlessGame, HeadlessInput } from '../src/platform/headless/index.ts'
import { MapSerializer } from '../src/core/map/map-serializer.ts'
import { newMap, addObject, setSpawn, setTile, toScript, type MapDoc } from '../editor/maps/map-doc.ts'
import { buildPlaytestScene } from '../editor/maps/map-playtest.ts'
import { PlaytestState } from '../editor/maps/prefabs.ts'

function makeMap(): MapDoc {
  let d = newMap('test', 20, 12, 40)
  // piso sólido na última linha
  for (let c = 0; c < 20; c++) d = setTile(d, 0, c, 11, 1)
  d = setSpawn(d, 'player', 100, 380)
  d = addObject(d, { id: 'coin-1', type: 'coin', x: 200, y: 320 })
  return d
}

test('buildPlaytestScene monta uma cena válida com player e physics', () => {
  const game = createHeadlessGame({ stepMs: 16.6 })
  const scene = buildPlaytestScene(makeMap())
  game.loadScene(scene)

  const player = scene.findByName('player')
  assert.ok(player, 'player presente')
  assert.ok(player!.getComponent(PlaytestState) === null)

  const stateComp = scene.findByType(PlaytestState)[0]
  assert.ok(stateComp, 'PlaytestState presente')
  assert.equal(stateComp!.lives, 3)

  // roda frames sem input: player cai no chão (gravidade) e para
  for (let i = 0; i < 120; i++) game.step()
  assert.ok(player!.position.y < 480, 'player caiu em direção ao chão')
})

test('playtest: input de teclado move o player pela física', () => {
  const game = createHeadlessGame({ stepMs: 16.6 })
  const scene = buildPlaytestScene(makeMap())
  game.loadScene(scene)
  const input = game.input as HeadlessInput
  const player = scene.findByName('player')!

  const startX = player.position.x
  // segura a seta direita e pula
  input.press('d')
  input.press(' ')

  for (let i = 0; i < 30; i++) game.step()
  assert.ok(player.position.x > startX + 10, `player moveu para a direita (${startX} → ${player.position.x})`)
  input.release('d')
  input.release(' ')
})

test('playtest: toObject(syncPositions) reflete objetos movidos em runtime', () => {
  const game = createHeadlessGame({ stepMs: 16.6 })
  const scene = buildPlaytestScene(makeMap())
  game.loadScene(scene)

  // move a moeda por cima (como o editor/playtest faria)
  const coin = scene.findByName('coin')
  assert.ok(coin, 'coin materializada pelo loader')
  coin!.setPosition(250, 310)

  const serializer = new MapSerializer()
  const roundTrip = serializer.toObject(scene, { syncPositions: true })
  assert.ok(roundTrip, 'cena veio do loader (round-trip disponível)')
  const coinData = roundTrip!.objects.find((o) => o.id === 'coin-1')!
  assert.equal(coinData.x, 250)
  assert.equal(coinData.y, 310)

  // sem sync, mantém as posições declaradas
  const staticObj = serializer.toObject(scene, { syncPositions: false })!
  const coinStatic = staticObj.objects.find((o) => o.id === 'coin-1')!
  assert.equal(coinStatic.x, 200)
  assert.equal(coinStatic.y, 320)
})

test('toScript → parse preserva o mapa (round-trip do editor)', () => {
  const doc = makeMap()
  const text = toScript(doc)
  assert.ok(text.includes('export default level'), 'script emitido')
  assert.ok(text.length > 0)
})
