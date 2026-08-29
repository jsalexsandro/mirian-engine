import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Game } from '../src/core/game.ts'
import { Entity } from '../src/core/entity.ts'
import { Scene } from '../src/core/scene.ts'
import { Vec2 } from '../src/core/vec2.ts'
import { Button, type ButtonOptions } from '../src/core/ui/button.ts'
import { Bar } from '../src/core/ui/bar.ts'
import { TextLabel } from '../src/core/ui/text-label.ts'
import { FakeClock } from './helpers/fake-clock.ts'
import { HeadlessInput } from '../src/platform/headless/headless-input.ts'
import { HeadlessRenderer } from '../src/platform/headless/headless-renderer.ts'

function makeGame(): { game: Game; renderer: HeadlessRenderer; input: HeadlessInput } {
  const renderer = new HeadlessRenderer()
  const input = new HeadlessInput()
  const game = new Game({ clock: new FakeClock(16.6), input, renderer })
  return { game, renderer, input }
}

function stepMany(game: Game, n: number): void {
  for (let i = 0; i < n; i++) game.step()
}

function withEntity(components: Array<Bar | TextLabel | Button>): ReturnType<typeof makeGame> & { scene: Scene } {
  const { game, renderer, input } = makeGame()
  const scene = new Scene()
  const entity = new Entity('ui')
  for (const c of components) entity.addComponent(c)
  scene.add(entity)
  game.loadScene(scene)
  return { game, renderer, input, scene }
}

test('TextLabel: render alinha à esquerda, centro e direita', () => {
  const { renderer } = withEntity([])
  new TextLabel('Oi', { x: 10, y: 20, size: 12, color: '#fff' }).render(renderer)
  new TextLabel('AB', { x: 100, y: 40, size: 16, color: '#0f0', align: 'center' }).render(renderer)
  new TextLabel('X', { x: 50, y: 60, size: 10, color: '#00f', align: 'right' }).render(renderer)
  assert.ok(renderer.ops.includes('text "Oi" 10 20 12 #fff'))
  const centerX = 100 - (2 * 16 * 0.6) / 2
  assert.ok(renderer.ops.includes(`text "AB" ${centerX} 40 16 #0f0`))
  const rightX = 50 - 10 * 0.6
  assert.ok(renderer.ops.includes(`text "X" ${rightX} 60 10 #00f`))
})

test('TextLabel/Bar desenham no frame quando plugados', () => {
  const { renderer, game } = withEntity([
    new TextLabel('vida', { x: 4, y: 4 }),
    new Bar({ x: 4, y: 24, value: 1, max: 2, segments: 2 }),
  ])
  stepMany(game, 2)
  assert.ok(renderer.ops.includes('text "vida" 4 4 16 #ffffff'))
  assert.ok(renderer.ops.includes('fillRect 4 24 100 12 #151a25'), 'fundo da barra')
  assert.ok(
    renderer.ops.includes('fillRect 4 24 50 12 #2ecc71'),
    'uma fatia preenchida (metade de 2 segmentos)'
  )
})

test('Bar: ratio clampa e não divide por zero', () => {
  const bar = new Bar({ value: 5, max: 10 })
  assert.equal(bar.ratio, 0.5)
  bar.value = 12
  bar.max = 10
  assert.equal(bar.ratio, 1)
  bar.value = -1
  assert.equal(bar.ratio, 0)
  bar.max = 0
  assert.equal(bar.ratio, 0)
})

function buttonRig(options: ButtonOptions = {}): {
  game: Game
  renderer: HeadlessRenderer
  input: HeadlessInput
  button: Button
  point: Vec2
  pressCount: () => number
} {
  const { game, renderer, input, scene } = withEntity([])
  const point = new Vec2()
  let presses = 0
  const button = new Button({
    x: 0,
    y: 0,
    width: 100,
    height: 40,
    onPress: () => presses++,
    pointer: () => point,
    ...options,
  })
  scene.findByName('ui')!.addComponent(button)
  return { game, renderer, input, button, point, pressCount: () => presses }
}

test('Button: clique dentro dispara uma vez (borda de pressão)', () => {
  const { game, input, point, pressCount } = buttonRig()
  point.set(40, 10)
  input.tap('mouse0')
  game.step()
  assert.equal(pressCount(), 1, 'disparou no primeiro frame')
  game.step()
  assert.equal(pressCount(), 1, 'não repete segurando')
  game.step()
  assert.equal(pressCount(), 1, 'não repete sem pressionar')
})

test('Button: fora do hover não dispara; keyHeld dispara dentro', () => {
  const { game, input, point, pressCount } = buttonRig({ keyHeld: 'r' })
  point.set(200, 200)
  input.tap('mouse0')
  game.step()
  assert.equal(pressCount(), 0, 'clique fora não dispara')
  point.set(40, 10)
  input.tap('r')
  game.step()
  assert.equal(pressCount(), 1, 'keyHeld dispara dentro do hover')
})

test('Button: hover muda cor e enabled=false bloqueia', () => {
  const { game, renderer, point } = buttonRig()
  point.set(50, 20)
  game.step()
  assert.ok(
    renderer.ops.some((o) => o.startsWith('fillRect 0 0 100 40') && o.endsWith('#3d4b63')),
    'hover desenha com cor de hover'
  )

  const { game: g2, input, point: p2, pressCount } = buttonRig({ enabled: false })
  p2.set(40, 10)
  input.tap('mouse0')
  g2.step()
  assert.equal(pressCount(), 0, 'desabilitado não dispara')
})

test('Button: visible=false não dispara', () => {
  const { game, input, point, button, pressCount } = buttonRig()
  button.visible = false
  point.set(40, 10)
  input.tap('mouse0')
  game.step()
  assert.equal(pressCount(), 0, 'invisível não recebe clique')
})