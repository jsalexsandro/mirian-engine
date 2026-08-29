import { Component } from '../../src/core/component.ts'
import { TriggerZone } from '../../src/core/trigger-zone.ts'
import { TextLabel } from '../../src/core/ui/text-label.ts'
import type { DialogLine } from '../../src/core/ui/dialog-box.ts'
import { DialogHost } from './dialog-host.ts'
import type { DialogOpenOptions } from './dialog-host.ts'

export interface TalkerOptions extends DialogOpenOptions {
  /** Linhas (reavaliadas a cada abertura — permite ler estado atual). */
  script?: () => DialogLine[]
  /** Gancho quando a interação abre o diálogo. */
  onOpen?: () => void
  /** Tecla de interação (default: 'e'). */
  key?: string
  /** Texto da dica flutuante (default: '[E]'). */
  hintLabel?: string
}

/** Interação por proximidade + tecla: abre o `DialogHost` da cena.
 * Espera um `TriggerZone` no mesmo objeto para detectar o player. */
export class Talker extends Component {
  private zone: TriggerZone | null = null
  private hostRef: DialogHost | null = null
  private near = false
  private keyHeld = false
  private ownsDialog = false

  readonly script: () => DialogLine[]
  readonly key: string
  readonly hintLabel: string

  private readonly onOpenCb: (() => void) | null
  private readonly onChooseCb: ((index: number) => void) | null
  private readonly onEndCb: (() => void) | null
  private readonly hint = new TextLabel('', {
    size: 14,
    color: '#f6c445',
    align: 'center',
  })

  constructor(options: TalkerOptions = {}) {
    super()
    this.script = options.script ?? (() => [])
    this.key = options.key ?? 'e'
    this.hintLabel = options.hintLabel ?? `[${this.key.toUpperCase()}]`
    this.onOpenCb = options.onOpen ?? null
    this.onChooseCb = options.onChoose ?? null
    this.onEndCb = options.onEnd ?? null
  }

  /** Host de diálogo ativo na cena (para diálogos encadeados). */
  get host(): DialogHost | null {
    return this.hostRef
  }

  override onAttach(): void {
    this.zone = this.entity.getComponent(TriggerZone)
    const scene = this.entity.scene
    this.hostRef = scene ? (scene.findByType(DialogHost)[0] ?? null) : null
  }

  override onUpdate(): void {
    const host = this.hostRef
    const scene = this.entity.scene
    if (!host || !scene) return
    const input = this.game.input

    if (host.active) {
      const player = scene.findByName('player')
      const stillNear = player
        ? (this.zone?.isInside(player) ?? false)
        : false
      this.keyHeld = input ? input.isPressed(this.key) : false
      if (this.ownsDialog && player && !stillNear) host.close()
      return
    }

    this.ownsDialog = false
    const player = scene.findByName('player')
    this.near = player ? (this.zone?.isInside(player) ?? false) : false
    const pressed = input ? input.isPressed(this.key) : false
    if (this.near && pressed && !this.keyHeld) {
      this.onOpenCb?.()
      this.ownsDialog = true
      host.open(this.script(), {
        onChoose: this.onChooseCb ?? undefined,
        onEnd: this.onEndCb ?? undefined,
      })
    }
    this.keyHeld = pressed
  }

  override onDraw(): void {
    if (!this.near) return
    const host = this.hostRef
    if (host?.active) return
    const renderer = this.game.renderer
    if (!renderer) return
    this.hint.text = this.hintLabel
    this.hint.x = this.entity.position.x
    this.hint.y = this.entity.position.y - 48
    this.hint.render(renderer)
  }
}

/** Quadrado colorido simples para marcar npcs/lojas no mundo. */
export class MarkerDraw extends Component {
  readonly color: string
  readonly width: number
  readonly height: number

  constructor(color: string, width = 32, height = 40) {
    super()
    this.color = color
    this.width = width
    this.height = height
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    const p = this.entity.position
    renderer.fillRect(
      p.x - this.width / 2,
      p.y - this.height / 2,
      this.width,
      this.height,
      this.color
    )
  }
}