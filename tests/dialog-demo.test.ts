import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Camera2D } from '../src/core/camera.ts'
import { RigidBody } from '../src/core/physics.ts'
import { Scene } from '../src/core/scene.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { DialogHost } from '../demo/scripts/dialog-host.ts'
import { buildLevel } from '../demo/scripts/build-level.ts'
import { CameraFollow } from '../demo/scripts/camera-follow.ts'
import { Merchant } from '../demo/scripts/merchant.ts'
import { GameState } from '../demo/scripts/game-state.ts'
import { Talker } from '../demo/scripts/interact.ts'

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

function hostOf(scene: Scene): DialogHost {
  return scene.findByType(DialogHost)[0]!
}

function playerOf(scene: Scene) {
  const player = scene.findByName('player')!
  return {
    entity: player,
    body: player.getComponent(RigidBody)!,
  }
}

function dropOn(scene: Scene, x: number, y: number): void {
  const p = playerOf(scene)
  p.entity.setPosition(x, y)
  p.body.velocity.set(0, 0)
}

/** Leva o player até o objeto e abre o diálogo com um 'e'. */
function openOn(game: Game, scene: Scene, input: HeadlessInput, name: string) {
  const obj = scene.findByName(name)!
  dropOn(scene, obj.position.x, obj.position.y - 4)
  for (let i = 0; i < 4; i++) game.step()
  input.tap('e')
  game.step()
  return obj
}

test('npc tutorial: proximidade + E abre, linhas avançam e fecha', () => {
  const { game, scene, input } = makeGame()
  const host = hostOf(scene)
  const npc = scene.findByName('npc-tutorial')!
  const talker = npc.getComponent(Talker)!

  assert.equal(host.active, false, 'começa sem diálogo')

  openOn(game, scene, input, 'npc-tutorial')
  assert.equal(host.active, true, 'E próximo ao npc abre o diálogo')
  assert.equal(host.box.currentPhase, 'typing')
  assert.equal(host.box.line?.speaker, 'Mirian')

  for (let i = 0; i < 4; i++) {
    input.tap('e')
    game.step()
  }
  assert.equal(host.box.lineIndex, 2, 'avançou até a linha 3 (após 4 teclas)')

  input.tap('e')
  game.step()
  input.tap('e')
  game.step()
  input.tap('e')
  game.step()
  assert.equal(host.box.currentPhase, 'choice', 'viu a escolha final')
  assert.equal(host.box.choices.length, 1)

  input.tap('e')
  game.step()
  assert.equal(host.active, false, 'escolher a opção final fecha')
  assert.equal(talker.host, host, 'talker enxerga o host da cena')
})

test('caixa de diálogo ancora no rodapé do viewport lógico real', () => {
  const { game, scene, input, renderer } = makeGame()
  const host = hostOf(scene)
  const follow = scene.findByType(CameraFollow)[0]!
  follow.camera.setViewport(640, 360)

  openOn(game, scene, input, 'npc-tutorial')
  renderer.ops.length = 0
  game.step()
  game.step()

  const boxTop = 360 - host.box.height - 12
  assert.ok(
    renderer.ops.includes(`fillRect 16 ${boxTop} 608 148 #141b2a`),
    `box ancorada em y=${boxTop} (não fixa em 320)`
  )
})

test('sair da zona durante o diálogo fecha a caixa', () => {
  const { game, scene, input } = makeGame()
  const host = hostOf(scene)

  openOn(game, scene, input, 'npc-tutorial')
  assert.equal(host.active, true)

  dropOn(scene, 90, 540)
  game.step()
  assert.equal(host.active, false, 'player longe fecha o diálogo ativo')
})

test('fora da zona ou com diálogo aberto não reabre', () => {
  const { game, scene, input } = makeGame()
  const host = hostOf(scene)

  input.tap('e')
  game.step()
  assert.equal(host.active, false, 'E longe de npc não abre')

  openOn(game, scene, input, 'npc-tutorial')
  assert.equal(host.active, true)
  input.tap('e')
  game.step()
  const lineBefore = host.box.lineIndex
  input.tap('e')
  game.step()
  assert.equal(host.box.lineIndex, lineBefore + 1, 'E dentro do diálogo apenas avança')
})

test('vendedor: comprar com saldo desconta e cura', () => {
  const { game, scene, input } = makeGame()
  const host = hostOf(scene)
  const st = stateOf(scene)
  const merchant = scene.findByName('merchant')!
  assert.ok(merchant.getComponent(Merchant), 'vendedor com negócio')

  st.invulnerable = 5
  st.coins = 3
  st.lives = 2
  game.step()

  openOn(game, scene, input, 'merchant')
  assert.equal(host.box.line?.speaker, 'Vendedor')

  input.tap('e')
  game.step()
  input.tap('e')
  game.step()
  input.tap('e')
  game.step()
  assert.equal(host.box.currentPhase, 'choice', 'chegou às escolhas')

  input.tap('ArrowDown')
  game.step()
  assert.equal(host.box.choiceCursor, 1, 'navegou para "não obrigado"')
  input.tap('ArrowUp')
  game.step()
  assert.equal(host.box.choiceCursor, 0, 'voltou para comprar')

  input.tap('e')
  game.step()
  assert.equal(st.coins, 0, 'pagou 3 moedas')
  assert.equal(st.lives, 3, 'ganhou 1 vida')
  assert.equal(host.active, true, 'abriu confirmação de venda')

  input.tap('e')
  game.step()
  input.tap('e')
  game.step()
  assert.equal(host.active, false, 'confirmação fechou')
})

test('vendedor: sem saldo recusa a venda', () => {
  const { game, scene, input } = makeGame()
  const host = hostOf(scene)
  const st = stateOf(scene)
  st.invulnerable = 5
  st.coins = 2
  st.lives = 2
  game.step()

  openOn(game, scene, input, 'merchant')
  for (let i = 0; i < 3; i++) {
    input.tap('e')
    game.step()
  }
  assert.equal(host.box.currentPhase, 'choice')
  input.tap('e')
  game.step()

  assert.equal(st.coins, 2, 'não desconta sem saldo')
  assert.equal(st.lives, 2, 'não cura sem pagar')
  assert.equal(host.active, true, 'diálogo de recusa aberto')
  assert.ok(host.box.fullLine.includes('2'), 'mostra o saldo atual')
})

test('vendedor: vida cheia não cobra', () => {
  const { game, scene, input } = makeGame()
  const host = hostOf(scene)
  const st = stateOf(scene)
  st.invulnerable = 5
  st.coins = 3
  st.lives = 3

  openOn(game, scene, input, 'merchant')
  for (let i = 0; i < 3; i++) {
    input.tap('e')
    game.step()
  }
  input.tap('e')
  game.step()

  assert.equal(st.coins, 3, 'vida cheia não cobra')
  assert.equal(st.lives, 3)
  assert.ok(host.box.fullLine.includes('cheia'), 'explica o motivo')
})

test('placas de dica abrem diálogo de texto único', () => {
  const { game, scene, input } = makeGame()
  const host = hostOf(scene)
  const sign = scene.findByName('sign-spikes')!

  openOn(game, scene, input, 'sign-spikes')
  assert.equal(host.active, true)
  assert.equal(host.box.line?.speaker, 'Placa')
  assert.ok(host.box.fullLine.includes('Espinhos'))

  input.tap('e')
  game.step()
  input.tap('e')
  game.step()
  assert.equal(host.active, false, 'uma linha e fecha')
  assert.equal(sign.getComponent(Talker)!.script().length, 1)
})

test('heal respeita o teto de vidas', () => {
  const st = new GameState()
  st.lives = 3
  assert.equal(st.heal(1), false, 'vida cheia não cura')
  st.lives = 2
  assert.equal(st.heal(1), true)
  assert.equal(st.lives, 3)
  assert.equal(st.heal(2), false, 'no teto de novo')
})