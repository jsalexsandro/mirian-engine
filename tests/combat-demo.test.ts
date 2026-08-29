import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Camera2D } from '../src/core/camera.ts'
import { Entity } from '../src/core/entity.ts'
import { AABBCollider, RigidBody } from '../src/core/physics.ts'
import { Scene } from '../src/core/scene.ts'
import { Vec2 } from '../src/core/vec2.ts'
import { Projectile } from '../src/core/projectile.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { buildLevel } from '../demo/scripts/build-level.ts'
import { GameState } from '../demo/scripts/game-state.ts'
import { PlayerController } from '../demo/scripts/player-controller.ts'
import { Turret } from '../demo/scripts/turret.ts'

const WORLD_W = 2400
const WORLD_H = 720
const PLAYER = 'player'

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
  const player = scene.findByName(PLAYER)!
  return {
    entity: player,
    box: player.getComponent(AABBCollider)!,
    body: player.getComponent(RigidBody)!,
  }
}

function playerHitFilter(): (t: Entity) => boolean {
  return (target) =>
    target.name === PLAYER &&
    !(target.getComponent(PlayerController)?.dashing ?? false)
}

test('turret dispara projéteis em intervalos e eles voam', () => {
  const { game, scene } = makeGame()
  const turret = scene.findByName('turret')
  assert.ok(turret, 'turret criada pelo prefab do mapa')

  for (let i = 0; i < 150; i++) game.step()
  const shot = scene.findByName('turret-shot')
  assert.ok(shot, 'disparou após o intervalo')
  const startX = turret!.position.x + 24
  assert.ok(shot!.position.x > startX + 20, 'projétil voou para o lado certo')
})

test('tiro real: acerta o player, dá dano, knockback e partícula de impacto', () => {
  const { game, scene } = makeGame()
  const st = stateOf(scene)
  const turret = scene.findByName('turret')!
  const tcmp = turret.getComponent(Turret)!
  const player = playerOf(scene)
  st.invulnerable = 0

  player.entity.setPosition(turret.position.x + 26, 646)
  player.body.velocity.set(0, 0)

  let hitFrame = -1
  for (let i = 0; i < 200; i++) {
    game.step()
    if (st.lives < 3) {
      hitFrame = i
      break
    }
  }
  assert.ok(hitFrame >= 0, 'projétil acertou')
  assert.equal(st.lives, 2, 'dano aplicado')
  assert.ok(player.body.velocity.x > 100, 'knockback empurrou para a direita')
  assert.ok(tcmp.emitter.active > 0, 'impacto espalhou partículas')
})

test('dash atravessa projétil; depois do dash o tiro pega', () => {
  const { game, scene, input } = makeGame()
  const st = stateOf(scene)
  const player = playerOf(scene)
  st.invulnerable = 0

  player.entity.setPosition(1200, 646)
  player.body.velocity.set(0, 0)

  input.press('a')
  for (let i = 0; i < 2; i++) game.step()
  input.tap('ShiftLeft')
  for (let i = 0; i < 2; i++) game.step()
  const ctrl = player.entity.getComponent(PlayerController)!
  assert.equal(ctrl.dashing, true, 'player está no dash')

  const ball = new Entity('turret-shot')
    .addComponent(new AABBCollider(16, 16, undefined, false, false))
    .addComponent(
      new Projectile({
        velocity: Vec2.ZERO,
        lifetime: 10,
        owner: null,
        hit: playerHitFilter(),
      })
    )
  scene.add(ball)

  let hits = 0
  ball.getComponent(Projectile)!.onHit = () => hits++

  for (let i = 0; i < 6; i++) {
    ball.setPosition(player.entity.position.x, player.entity.position.y)
    game.step()
  }
  assert.equal(hits, 0, 'dash atravessou o projétil')
  assert.equal(st.lives, 3, 'nenhum dano durante o dash')

  let guard = 0
  while (ctrl.dashing && guard++ < 120) game.step()
  assert.equal(ctrl.dashing, false, 'dash terminou')

  for (let i = 0; i < 3 && hits === 0; i++) {
    ball.setPosition(player.entity.position.x, player.entity.position.y)
    game.step()
  }
  assert.equal(hits, 1, 'sem dash o tiro pega')
  assert.equal(st.lives, 3, 'danos do projétil são manejados pela turret')
})