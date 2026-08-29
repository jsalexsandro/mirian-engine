import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Camera2D } from '../src/core/camera.ts'
import { AABBCollider, RigidBody } from '../src/core/physics.ts'
import { Scene } from '../src/core/scene.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { buildLevel } from '../demo/scripts/build-level.ts'
import { GameState } from '../demo/scripts/game-state.ts'
import { Gate } from '../demo/scripts/gate.ts'
import { Lever } from '../demo/scripts/lever.ts'
import { Vault } from '../demo/scripts/vault.ts'
import { TrapPiston } from '../demo/scripts/trap.ts'

const WORLD_W = 2400
const WORLD_H = 720

function makeGame(): {
  game: Game
  scene: Scene
  input: HeadlessInput
  renderer: HeadlessRenderer
} {
  const input = new HeadlessInput()
  const renderer = new HeadlessRenderer()
  const game = new Game({ clock: new FakeClock(16.6), input, renderer })
  const scene = buildLevel(new Camera2D(640, 480), {
    worldWidth: WORLD_W,
    worldHeight: WORLD_H,
  })
  game.loadScene(scene)
  return { game, scene, input, renderer }
}

function stateOf(scene: Scene): GameState {
  return scene.findByType(GameState)[0]!
}

function playerOf(scene: Scene) {
  const player = scene.findByName('player')!
  return {
    entity: player,
    box: player.getComponent(AABBCollider)!,
    body: player.getComponent(RigidBody)!,
  }
}

/** Posiciona o player dentro da área da entity alvo (zona trigger). */
function dropOn(scene: Scene, x: number, y: number): void {
  const p = playerOf(scene)
  p.entity.setPosition(x, y)
  p.body.velocity.set(0, 0)
}

test('alavanca: pisar na zona liga a flag e abre o portão', () => {
  const { game, scene } = makeGame()
  const st = stateOf(scene)
  st.invulnerable = 5
  const lever = scene.findByName('lever')!
  const gate = scene.findByName('gate')!
  const leverCmp = lever.getComponent(Lever)!
  const gateCmp = gate.getComponent(Gate)!
  const gateBox = gate.getComponent(AABBCollider)!

  assert.equal(leverCmp.on, false, 'alavanca começa desligada')
  assert.equal(gateCmp.open, false, 'portão começa fechado')
  assert.equal(gateBox.solid, true, 'portão sólido: barreira')

  dropOn(scene, lever.position.x, lever.position.y - 4)
  for (let i = 0; i < 4; i++) game.step()

  assert.equal(leverCmp.on, true, 'alavanca acionada')
  assert.equal(gateCmp.open, true, 'flag abriu o portão')
  assert.equal(gateBox.solid, false, 'portão liberou a passagem')
})

test('cofre: sem saldo continua fechado', () => {
  const { game, scene } = makeGame()
  const vault = scene.findByName('vault')!
  const cmp = vault.getComponent(Vault)!
  const st = stateOf(scene)
  st.invulnerable = 5
  st.coins = 2

  dropOn(scene, vault.position.x, vault.position.y - 4)
  for (let i = 0; i < 5; i++) game.step()

  assert.equal(st.coins, 2, 'não desconta sem saldo')
  assert.equal(cmp.state, 'locked', 'cofre permanece fechado')
})

test('cofre: paga N moedas e cuspe recompensa', () => {
  const { game, scene } = makeGame()
  const vault = scene.findByName('vault')!
  const cmp = vault.getComponent(Vault)!
  const st = stateOf(scene)
  st.invulnerable = 5
  st.coins = 3

  dropOn(scene, vault.position.x, vault.position.y - 4)
  for (let i = 0; i < 8; i++) game.step()

  assert.equal(cmp.state, 'open', 'cofre abriu ao pagar')
  assert.equal(st.coins, 3, 'pagou 3 e recolheu as 3 da recompensa')
  assert.ok(
    scene.findByName('vault-coin-0') ?? st.coins >= 3,
    'recompensa gerada e/ou coletada'
  )
})

test('spendCoins desconta apenas com saldo', () => {
  const st = new GameState()
  assert.equal(st.spendCoins(1), false, 'sem moedas recusa')
  st.addCoin(5)
  assert.equal(st.spendCoins(3), true, 'desconta com saldo')
  assert.equal(st.coins, 2)
  assert.equal(st.spendCoins(3), false, 'não negativa saldo')
  assert.equal(st.coins, 2)
})

test('armadilha: pisar dispara dano e re-arma depois', () => {
  const { game, scene } = makeGame()
  const st = stateOf(scene)
  st.invulnerable = 0
  const trap = scene.findByName('trap')!
  const cmp = trap.getComponent(TrapPiston)!

  dropOn(scene, trap.position.x, trap.position.y + 8)
  for (let i = 0; i < 12; i++) game.step()

  assert.equal(cmp.active, true, 'pistão ativo após pisar')
  assert.equal(st.lives, 2, 'dano aplicado')
  assert.ok(st.invulnerable > 0, 'player ficou invulnerável')

  st.invulnerable = 0
  dropOn(scene, trap.position.x - 120, trap.position.y + 8)
  for (let i = 0; i < 90; i++) game.step()
  assert.equal(st.lives, 2, 'longe da zona sem novo dano')

  st.invulnerable = 0
  dropOn(scene, trap.position.x, trap.position.y + 8)
  for (let i = 0; i < 12; i++) game.step()
  assert.equal(st.lives, 1, 're-entrar após cooldown redipara')
})