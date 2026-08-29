import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Entity } from '../src/core/entity.ts'
import { Scene } from '../src/core/scene.ts'
import { PlatformTilesDraw } from '../demo/scripts/platform-tiles.ts'
import { AABBCollider, PhysicsWorld } from '../src/core/physics.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'
import type { Renderer, Sprite } from '../src/core/platform.ts'

class FakeGround implements Sprite {
  readonly width = 20
  readonly height = 20
  readonly calls: string[] = []
  draw(_r: Renderer, x: number, y: number, w: number, h: number, frame?: number): void {
    this.calls.push(`${x},${y},${w}x${h},${frame}`)
  }
}

function makeGame(scene: Scene, renderer?: HeadlessRenderer): Game {
  const game = new Game({
    clock: new FakeClock(16.6),
    input: new HeadlessInput(),
    renderer: renderer ?? new HeadlessRenderer(),
  })
  game.loadScene(scene)
  return game
}

function cellsBy(ground: FakeGround): Map<string, string> {
  const byCell = new Map<string, string>()
  for (const c of ground.calls) {
    const [x, y, , frame] = c.split(',')
    if (x === undefined || y === undefined || frame === undefined) continue
    byCell.set(`${x},${y}`, frame)
  }
  return byCell
}

test('Plataforma 2x2 tiles: máscaras de vizinhos geram frames corretos', () => {
  const ground = new FakeGround()
  const scene = new Scene()
  scene.add(new Entity('physics').addComponent(new PhysicsWorld()))
  const plataforma = new Entity('plat')
    .addComponent(new AABBCollider(40, 40))
    .addComponent(new PlatformTilesDraw(ground, { tile: 20 }))
  plataforma.setPosition(20, 20)
  scene.add(plataforma)

  makeGame(scene).step()

  const byCell = cellsBy(ground)
  assert.equal(byCell.size, 4, 'quatro células desenhadas')
  assert.equal(byCell.get('0,0'), '6', 'canto sup. esq: cima aberto, baixo/direita fechados')
  assert.equal(byCell.get('20,0'), '12', 'canto sup. dir: esquerda/baixo fechados')
  assert.equal(byCell.get('0,20'), '3', 'canto inf. esq: cima/direita fechados')
  assert.equal(byCell.get('20,20'), '9', 'canto inf. dir: cima/esquerda fechados')
  assert.ok(ground.calls.every((c) => c.includes('20x20')), 'tiles 20x20')
})

test('Vizinhança em outra entidade influencia a máscara', () => {
  const ground = new FakeGround()
  const scene = new Scene()
  scene.add(new Entity('physics').addComponent(new PhysicsWorld()))

  const plataforma = new Entity('plat')
    .addComponent(new AABBCollider(40, 20))
    .addComponent(new PlatformTilesDraw(ground, { tile: 20 }))
  plataforma.setPosition(20, 10)

  const vizinho = new Entity('viz')
    .addComponent(new AABBCollider(40, 20))
  vizinho.setPosition(20, 30)

  scene.add(plataforma)
  scene.add(vizinho)
  makeGame(scene).step()

  const byCell = cellsBy(ground)
  assert.equal(byCell.size, 2)
  assert.equal(byCell.get('0,0'), '6', 'bit direita (ela mesma) + bit baixo (vizinho abaixo)')
  assert.equal(byCell.get('20,0'), '12', 'bit esquerda (ela mesma) + bit baixo (vizinho)')
})

test('Sem sheet usa fallback sólido do colider', () => {
  const scene = new Scene()
  scene.add(new Entity('physics').addComponent(new PhysicsWorld()))
  const plataforma = new Entity('plat')
    .addComponent(new AABBCollider(50, 20))
    .addComponent(new PlatformTilesDraw(null, { fallback: '#123456' }))
  plataforma.setPosition(10, 30)
  scene.add(plataforma)

  const renderer = new HeadlessRenderer()
  makeGame(scene, renderer).step()

  assert.ok(
    renderer.ops.includes('fillRect -15 20 50 20 #123456'),
    'fallback preenche o AABB do colider'
  )
})