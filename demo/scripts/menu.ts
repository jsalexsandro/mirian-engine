import type { Camera2D } from '../../src/core/camera.ts'
import { Scene } from '../../src/core/scene.ts'
import { Entity } from '../../src/core/entity.ts'
import type { Vec2 } from '../../src/core/vec2.ts'
import { Button } from '../../src/core/ui/button.ts'
import { TextLabel } from '../../src/core/ui/text-label.ts'
import { Session } from '../../src/core/game-flow.ts'
import { CanvasFitter, computeFit } from '../../src/platform/browser/fit.ts'
import { ScreenUI } from './screen-ui.ts'

export interface MenuOptions {
  session: Session
  /** Chama ao escolher o nível (índice na sessão). */
  go: (index: number) => void
  /** Ponto do mouse na escala lógica do HUD. */
  pointer: () => Vec2 | null
}

const LEVEL_FILL = '#2b3345'
const LEVEL_HOVER = '#3d4b63'
const DONE_FILL = '#1e3a2f'
const DONE_HOVER = '#2c5b45'
const DONE_LABEL = '✔'

/** Altura lógica da viewport (mesma conta do `CanvasFitter` em `fill`). */
function logicalHeight(): number {
  if (typeof window === 'undefined') return 480
  const fit = computeFit(window.innerWidth, window.innerHeight, 640, 480, 'fill')
  return fit.logicalHeight
}

/** Cena do menu: título + grade de botões (um por nível) + instrução.
 *  Desenhada em espaço de tela (ScreenUI) — nunca no espaço de mundo. */
export function buildMenu(camera: Camera2D, options: MenuOptions): Scene {
  const scene = new Scene()
  const ui = new Entity('ui')
  const screen = new ScreenUI()

  const H = logicalHeight()
  const titleY = Math.round(H * 0.12)
  const gridTop = H - 232
  const footerY = H - 20

  screen.add(
    new TextLabel('MIRIAN', {
      x: 320,
      y: titleY,
      size: 44,
      align: 'center',
      color: '#ffffff',
      screenSpace: true,
    })
  )
  screen.add(
    new TextLabel('ESCOLHA UM NIVEL', {
      x: 320,
      y: titleY + 48,
      size: 16,
      align: 'center',
      color: '#8ea2bf',
      screenSpace: true,
    })
  )

  options.session.levels.forEach((level, i) => {
    const done = options.session.isCompleted(level)
    const button = new Button({
      x: 236 + (i % 4) * 56,
      y: gridTop + Math.floor(i / 4) * 64,
      width: 48,
      height: 48,
      label: done ? DONE_LABEL : String(i + 1),
      size: 20,
      fill: done ? DONE_FILL : LEVEL_FILL,
      hover: done ? DONE_HOVER : LEVEL_HOVER,
      textColor: done ? '#7dcea0' : '#ffffff',
      border: done ? '#1f4a33' : '#0d1018',
      keyHeld: String(i + 1),
      pointer: options.pointer,
      onPress: () => options.go(i),
      screenSpace: true,
    })
    const host = new Entity(`level-button-${i}`)
    host.addComponent(button)
    scene.add(host)
    screen.add(button)
  })

  screen.add(
    new TextLabel('[1...9] OU CLIQUE PARA JOGAR  •  COMPLETE OS NIVEIS', {
      x: 320,
      y: footerY,
      size: 12,
      align: 'center',
      color: '#4a5a78',
      screenSpace: true,
    })
  )

  ui.addComponent(screen)
  ui.addComponent(new CanvasFitter({ width: 640, height: 480, mode: 'fill', camera }))
  scene.add(ui)
  return scene
}