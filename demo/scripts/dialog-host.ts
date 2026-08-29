import { Component } from '../../src/core/component.ts'
import { DialogBox } from '../../src/core/ui/dialog-box.ts'
import type {
  DialogBoxOptions,
  DialogLine,
} from '../../src/core/ui/dialog-box.ts'
import { CameraFollow } from './camera-follow.ts'

export interface DialogOpenOptions {
  onChoose?: (index: number) => void
  onEnd?: () => void
}

/** Uma única caixa de diálogo para a cena, desenhada no espaço da tela.
 * Consome a entrada enquanto ativa: `e`/Enter revelam e avançam, setas
 * navegam pelas escolhas. Hosts de interação chamam `open`. */
export class DialogHost extends Component {
  readonly box: DialogBox
  private activeOpts: DialogOpenOptions | null = null
  private unsubscribeFrameEnd: (() => void) | null = null

  constructor(boxOptions?: DialogBoxOptions) {
    super()
    this.box = new DialogBox(boxOptions)
  }

  get active(): boolean {
    return this.box.active
  }

  override onAttach(): void {
    this.unsubscribeFrameEnd = this.game.events.on('frameEnd', () =>
      this.draw()
    )
  }

  override onDestroy(): void {
    this.unsubscribeFrameEnd?.()
    this.unsubscribeFrameEnd = null
  }

  open(lines: DialogLine[], options: DialogOpenOptions = {}): void {
    const opts = options
    this.activeOpts = opts
    this.box.onEnd = () => {
      this.activeOpts = null
      opts.onEnd?.()
    }
    this.box.start(lines)
  }

  close(): void {
    this.activeOpts = null
    this.box.close()
  }

  override onUpdate(dt: number): void {
    const box = this.box
    if (!box.active) return
    box.tick(dt)
    const input = this.game.input
    if (!input) return

    if (box.isTyping || box.canAdvance) {
      if (input.isPressed('e') || input.isPressed('Enter')) box.advance()
    } else if (box.currentPhase === 'choice') {
      if (input.isPressed('ArrowUp') || input.isPressed('w')) {
        box.moveChoice(-1)
      } else if (input.isPressed('ArrowDown') || input.isPressed('s')) {
        box.moveChoice(1)
      } else if (input.isPressed('e') || input.isPressed('Enter')) {
        const opts = this.activeOpts
        const index = box.choiceCursor
        if (box.choose(index)) opts?.onChoose?.(index)
      }
    }
  }

  private draw(): void {
    const renderer = this.game.renderer
    if (!renderer || !this.box.active) return
    const follow = this.entity.scene?.findByType(CameraFollow)[0] ?? null
    const logicalH = follow ? follow.camera.screenHeight : 480
    this.box.y = Math.max(8, logicalH - this.box.height - 12)
    this.box.render(renderer)
  }
}