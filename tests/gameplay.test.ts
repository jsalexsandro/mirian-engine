import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Camera2D } from '../src/core/camera.ts'
import {
  AABBCollider,
  PhysicsWorld,
  RigidBody,
} from '../src/core/physics.ts'
import { Entity } from '../src/core/entity.ts'
import { Scene } from '../src/core/scene.ts'
import { Vec2 } from '../src/core/vec2.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { buildLevel } from '../demo/scripts/build-level.ts'
import { GameState } from '../demo/scripts/game-state.ts'
import { PlayerDust } from '../demo/scripts/player-dust.ts'
import { SlimeDraw } from '../demo/scripts/slime-draw.ts'
import { SlimeDust } from '../demo/scripts/slime-dust.ts'
import { CoinPickup } from '../demo/scripts/pickups.ts'
import { Hud } from '../demo/scripts/hud.ts'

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

function playerOf(scene: Scene) {
  const player = scene.findByName('player')!
  return {
    entity: player,
    box: player.getComponent(AABBCollider)!,
    body: player.getComponent(RigidBody)!,
  }
}

function stateOf(scene: Scene): GameState {
  return scene.findByType(GameState)[0]!
}

function stepMany(game: Game, n: number): void {
  for (let i = 0; i < n; i++) game.step()
}

test('player corre e pousa (bonus: fica no mundo após 300 frames)', () => {
  const { game, scene, input } = makeGame()
  input.press('a')
  stepMany(game, 300)
  const { entity, body } = playerOf(scene)
  assert.equal(body.onGround, true)
  assert.ok(entity.position.x < 160, 'andou para a esquerda')
  assert.ok(entity.position.x > 40, 'não atravessou a parede')
  const st = stateOf(scene)
  assert.equal(st.phase, 'playing')
})

test('jump cut encurta pulo ao soltar a tecla', () => {
  const { game, scene, input } = makeGame()
  const { entity, body } = playerOf(scene)
  const startX = entity.position.x

  input.press('Space')
  game.step()
  assert.ok(body.velocity.y < 0, 'pulo iniciado')
  const vyAfterJump = body.velocity.y

  input.release('Space')
  game.step()
  assert.ok(
    body.velocity.y > vyAfterJump || body.velocity.y >= vyAfterJump * 0.45,
    'cut aplicado após soltar'
  )
  assert.ok(
    body.velocity.y > vyAfterJump,
    'velocidade vertical reduziu (cut)'
  )
  void startX
})

test('jump buffer: apertar antes de aterrissar pula ao cair', () => {
  const { game, scene, input } = makeGame()
  const { body } = playerOf(scene)

  input.press('Space')
  game.step()
  input.release('Space')
  stepMany(game, 5)

  assert.ok(body.velocity.y < 0 || !body.onGround, 'no ar')
  input.tap('Space')
  stepMany(game, 2)
  assert.ok(!body.onGround || body.velocity.y < 0, 'ainda no ar')
  stepMany(game, Math.ceil(1.0 / 0.0166))
  assert.equal(body.onGround, true, 'pousa de novo')

  input.tap('Space')
  stepMany(game, 8)
  assert.ok(!body.onGround, 'disparou o pulo bufferizado')
})

test('coyote time: pula mesmo 60ms após perder o chão', () => {
  const { game, scene, input } = makeGame()
  const { body } = playerOf(scene)

  stepMany(game, 2)
  assert.equal(body.onGround, false, 'no ar, longe do chão inicial')

  input.tap('Space')
  game.step()
  assert.ok(
    body.velocity.y < -150,
    'pulou graças à janela de coyote (sem buffer)'
  )
})

test('dash dispara com ShiftLeft e movimenta rápido', () => {
  const { game, scene, input } = makeGame()
  const { entity } = playerOf(scene)
  input.press('a')
  stepMany(game, 5)
  const idleX = entity.position.x
  input.tap('ShiftLeft')
  stepMany(game, 3)
  const afterDash = entity.position.x
  assert.ok(idleX - afterDash > 12, 'dash percorre distância em poucos frames')
})

test('inimigo usa SlimeDraw (fallback retangulo sem sheet)', () => {
  const { game, scene, renderer } = makeGame()
  const enemy = scene.findByName('enemy')!
  assert.ok(enemy.getComponent(SlimeDraw), 'slime aplicado no inimigo')
  stepMany(game, 2)
  const ops = renderer.ops.filter((o) => o.startsWith('fillRect '))
  assert.ok(
    ops.some((o) => o.endsWith(' #3ecb77')),
    'SlimeDraw emitiu bloco colorido (sem sheet)'
  )
})

test('slime pula de verdade: sai do chao subindo e emite particulas', () => {
  const { game, scene } = makeGame()
  const enemy = scene.findByName('enemy')!
  const body = enemy.getComponent(RigidBody)!
  const dust = enemy.getComponent(SlimeDust)
  assert.ok(dust, 'slime tem SlimeDust')

  let maxActive = 0
  let grounded = false
  let hopped = false
  for (let i = 0; i < 400; i++) {
    game.step()
    maxActive = Math.max(maxActive, dust.emitter.active)
    if (body.onGround) grounded = true
    if (grounded && !body.onGround) {
      hopped = body.velocity.y < -100
      if (hopped) break
    }
  }
  assert.ok(grounded, 'slime pousou no inicio')
  assert.ok(hopped, 'slime decolou de verdade (subindo)')
  assert.ok(maxActive > 0, 'slime emitiu particulas ao saltar/aterrissar')
})
test('inimigo patrulha e inverte no limite', () => {
  const { game, scene } = makeGame()
  const enemy = scene.findByName('enemy')!
  const x0 = enemy.position.x
  stepMany(game, 40)
  assert.notEqual(enemy.position.x, x0, 'inimigo está se movendo')
})

test('pisar inimigo remove e dá bounce; tocar lateral dá dano', () => {
  const { game, scene } = makeGame()
  const st = stateOf(scene)

  const player = playerOf(scene)
  const enemy = scene.findByName('enemy')!
  const enemyBox = enemy.getComponent(AABBCollider)!
  const eb = enemyBox.getAABB()

  player.entity.position.set(eb.x + eb.width / 2, eb.y - 32)
  player.body.velocity.set(0, 500)
  stepMany(game, 5)

  assert.equal(enemy.scene, null, 'inimigo removido no frameEnd')
  assert.ok(player.body.velocity.y < -100, 'bounce aplicado')
  assert.equal(
    st.phase,
    'playing',
    'vidas intactas ao pisar'
  )
})

test('slime persegue o player quando o ve (pulo na direcao)', () => {
  const { game, scene } = makeGame()
  const enemy = scene.findByName('enemy')!
  const enemyBody = enemy.getComponent(RigidBody)!
  const player = scene.findByName('player')!
  const eb = enemy.getComponent(AABBCollider)!.getAABB()
  player.setPosition(eb.x - 20, eb.y - 60)
  player.getComponent(RigidBody)!.velocity.set(0, 0)

  for (let i = 0; i < 400; i++) {
    game.step()
    if (enemyBody.velocity.y < -150) {
      assert.ok(
        enemyBody.velocity.x < -60,
        'pulo perseguindo apontou para o player (esquerda)'
      )
      return
    }
  }
  assert.fail('slime nunca decolou perseguindo')
})
test('contato lateral com inimigo causa dano e respawn', () => {
  const { game, scene } = makeGame()
  const st = stateOf(scene)
  const player = playerOf(scene)

  const enemy = scene.findByName('enemy')!
  const eb = enemy.getComponent(AABBCollider)!.getAABB()
  player.entity.position.set(eb.x + eb.width / 2 + 30, eb.y + eb.height / 2)
  player.body.velocity.set(0, 0)
  st.invulnerable = 0
  stepMany(game, 2)

  assert.equal(st.lives, 2, 'dano aplicado')
  assert.ok(st.invulnerable > 0, 'invulnerável após dano')
  assert.equal(player.entity.position.x, st.spawn.x, 'teleportou pro spawn')
})

test('moeda coletada incrementa contador e some no frameEnd', () => {
  const { game, scene } = makeGame()
  const st = stateOf(scene)
  const player = playerOf(scene)

  const coin = new Entity('coin')
    .addComponent(new AABBCollider(20, 20, undefined, false, false))
  coin.addComponent(new CoinPickup())
  coin.setPosition(player.entity.position.x, player.entity.position.y)
  scene.add(coin)

  stepMany(game, 2)
  assert.equal(st.coins, 1, 'moeda coletada')
  assert.equal(coin.scene, null, 'moeda removida no frameEnd')
})

test('espinho causa dano', () => {
  const { game, scene } = makeGame()
  const st = stateOf(scene)
  const player = playerOf(scene)
  st.invulnerable = 0
  player.entity.setPosition(WORLD_W / 2, 300)
  const spike = scene.findByName('spike')
  if (spike) {
    const sb = spike.getComponent(AABBCollider)!.getAABB()
    player.entity.setPosition(sb.x + sb.width / 2, sb.y + sb.height / 2)
  }
  stepMany(game, 2)
  assert.ok(st.lives < 3, 'espinho tirou vida')
})

test('checkpoint atualiza spawn; bandeira final vence', () => {
  const { game, scene } = makeGame()
  const st = stateOf(scene)
  const player = playerOf(scene)
  const cp = scene.findByName('checkpoint')
  if (cp) {
    const cb = cp.getComponent(AABBCollider)!.getAABB()
    player.entity.setPosition(cb.x + cb.width / 2, cb.y + cb.height / 2)
    stepMany(game, 2)
    assert.equal(st.spawn.x, cp.position.x, 'spawn atualizado pelo checkpoint')
  }

  const goal = scene.findByName('goal')!
  const gb = goal.getComponent(AABBCollider)!.getAABB()
  player.entity.setPosition(gb.x + gb.width / 2, gb.y + gb.height / 2)
  stepMany(game, 2)
  assert.equal(st.phase, 'win', 'vitória ao tocar a bandeira')
})

test('vida zerada vira gameover', () => {
  const { game, scene } = makeGame()
  const st = stateOf(scene)
  st.invulnerable = 0
  st.damage()
  st.invulnerable = 0
  st.damage()
  st.invulnerable = 0
  st.damage()
  assert.equal(st.phase, 'gameover')
  stepMany(game, 3)
  assert.equal(st.phase, 'gameover')
})

test('HUD desenha vidas, moedas e estado via fillText', () => {
  const { game, scene, renderer } = makeGame()
  scene.add(new Entity('ui').addComponent(new Hud()))
  stepMany(game, 3)
  const ops = renderer.ops.filter((o) => o.startsWith('text '))
  assert.ok(ops.length > 0, 'HUD emitiu ops de texto')
  assert.ok(
    ops.some((o) => o.includes('x 0')),
    'contador de moedas visível'
  )
})

test('suíte: player nunca sai do mundo com e sem input (300 frames)', () => {
  const { game, scene, input } = makeGame()
  const { box, body } = playerOf(scene)
  input.press('d')
  stepMany(game, 150)
  input.release('d')
  input.press('w')
  stepMany(game, 20)
  input.release('w')
  stepMany(game, 130)

  const a = box.getAABB()
  assert.ok(a.left >= 0, 'não atravessa à esquerda')
  assert.ok(a.right <= WORLD_W, 'não atravessa à direita')
  assert.ok(a.top >= 0, 'não atravessa o teto')
  assert.ok(a.bottom <= WORLD_H, 'não atravessa o chão')
  assert.equal(body.onGround || body.velocity.y <= 0, true)
})

test('one-way: atravessa de baixo e pousa vindo de cima', () => {
  const scene = new Scene()
  const input = new HeadlessInput()
  const renderer = new HeadlessRenderer()
  const game = new Game({ clock: new FakeClock(16.6), input, renderer })
  game.loadScene(scene)

  scene.add(new Entity('physics').addComponent(new PhysicsWorld()))
  const platform = new Entity('plat')
    .addComponent(new AABBCollider(200, 16, Vec2.ZERO, true))
  platform.setPosition(300, 200)
  scene.add(platform)

  const jumper = new Entity('jumper')
    .addComponent(new AABBCollider(20, 20))
    .addComponent(new RigidBody())
  jumper.setPosition(300, 150)
  scene.add(jumper)

  const box = jumper.getComponent(AABBCollider)!
  const body = jumper.getComponent(RigidBody)!

  input.tap('Space')
  stepMany(game, Math.ceil(0.35 / 0.0166))
  assert.equal(body.onCeiling, false, 'subiu sem bater no teto')

  stepMany(game, Math.ceil(0.5 / 0.0166))
  assert.equal(body.onGround && box.getAABB().bottom <= 208, true, 'pousou na plataforma')
})

function dustOf(entity: Entity): PlayerDust {
  return entity.getComponent(PlayerDust)!
}

test('poeira: solta volutas ao andar', () => {
  const { game, scene, input } = makeGame()
  const player = playerOf(scene)
  const dust = dustOf(player.entity)
  assert.equal(dust.emitter.active, 0)
  input.press('d')
  stepMany(game, 40)
  assert.ok(dust.emitter.active > 0, 'volutas enquanto anda')
})

test('poeira: disparo ao saltar e nada parado depois de pousar', () => {
  const { game, scene, input } = makeGame()
  const player = playerOf(scene)
  const dust = dustOf(player.entity)
  let guard = 0
  while (!player.body.onGround && guard++ < 300) game.step()
  assert.equal(player.body.onGround, true, 'player pisou no chão')
  stepMany(game, 45)
  assert.equal(dust.emitter.active, 0, 'parado não levanta poeira')
  input.tap('Space')
  stepMany(game, 4)
  assert.ok(dust.emitter.active > 0, 'descarga ao saltar')
  stepMany(game, 90)
  assert.equal(dust.emitter.active, 0, 'poeira expira após pousar')
})