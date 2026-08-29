import type { Game } from './game.ts'
import type { Color, Renderer } from './platform.ts'
import type { Scene } from './scene.ts'
import { hexToRgba } from './sprite/sprite-raster.ts'
import { Easings, Tween } from './tween.ts'

/**
 * Sessão da partida: lista de níveis, nível atual e vitórias.
 * Primitiva avulsa (sem Component) — viva entre cenas, fora do Game.
 */
export class Session {
  readonly levels: readonly string[]
  /** Índice do nível atual na lista. */
  index = 0

  private done = new Set<string>()

  constructor(levels: readonly string[]) {
    if (levels.length === 0) {
      throw new Error('Session: precisa de ao menos um nível')
    }
    this.levels = levels
  }

  get current(): string {
    return this.levels[this.index] as string
  }

  get hasNext(): boolean {
    return this.index < this.levels.length - 1
  }

  get completed(): readonly string[] {
    return [...this.done]
  }

  get wins(): number {
    return this.done.size
  }

  isCompleted(level: string): boolean {
    return this.done.has(level)
  }

  /** Marca o nível atual como vencido. */
  markCurrentCompleted(): void {
    this.done.add(this.current)
  }

  /** Muda para o nível com este nome; devolve se achou. */
  goTo(level: string): boolean {
    const idx = this.levels.indexOf(level)
    if (idx === -1) return false
    this.index = idx
    return true
  }

  /** Avança para o próximo nível da lista; devolve se conseguiu. */
  next(): boolean {
    if (!this.hasNext) return false
    this.index += 1
    return true
  }

  /** Volta para o primeiro nível. */
  reset(): void {
    this.index = 0
    this.done.clear()
  }
}

export interface FadeOverlayOptions {
  /** Cor do fade (hex). Default: `#0b0e14`. */
  color?: Color
  /** Área coberta (espaço lógico). Default: 640x480. */
  width?: number
  height?: number
  /** Duração padrão do fade (s). */
  duration?: number
}

export interface FadeOptions {
  duration?: number
  /** Chamado quando o fade termina de verdade (sem interrupção). */
  onDone?: () => void
}

/**
 * Overlay de transição: desvanece o alpha entre 0 e 1 num `Tween`.
 * Primitiva avulsa (sem Component) — vive no nível do Game, fora das cenas.
 */
export class FadeOverlay {
  readonly width: number
  readonly height: number
  readonly defaultDuration: number
  color: Color

  alpha = 0
  private tween: Tween | null = null
  private pendingDone: (() => void) | null = null

  constructor(options: FadeOverlayOptions = {}) {
    this.color = options.color ?? '#0b0e14'
    this.width = options.width ?? 640
    this.height = options.height ?? 480
    this.defaultDuration = options.duration ?? 0.35
  }

  get covering(): boolean {
    return this.alpha >= 0.999
  }

  get active(): boolean {
    return this.alpha > 0.001
  }

  /** Desvanece o alpha até `target` (0..1). Interrompe um fade em andamento. */
  fadeTo(target: number, options: FadeOptions = {}): void {
    const duration = Math.max(0.001, options.duration ?? this.defaultDuration)
    this.pendingDone = options.onDone ?? null
    this.tween = new Tween(this.alpha, target, duration, {
      easing: Easings.easeInOutQuad,
    })
  }

  /** Pula direto para `alpha` (sem transição). */
  set(target: number, onDone?: () => void): void {
    this.alpha = Math.min(1, Math.max(0, target))
    this.tween = null
    this.pendingDone = onDone ?? null
  }

  update(dt: number): void {
    const tween = this.tween
    if (!tween) return
    tween.update(dt)
    this.alpha = tween.value
    if (!tween.done) return
    this.alpha = tween.to
    this.tween = null
    const done = this.pendingDone
    this.pendingDone = null
    done?.()
  }

  render(renderer: Renderer): void {
    if (!this.active) return
    const [r, g, b] = hexToRgba(this.color)
    const a = Math.min(1, Math.max(0, this.alpha))
    renderer.fillRect(0, 0, this.width, this.height, `rgba(${r},${g},${b},${a})`)
  }
}

export type GameFlowPhase = 'menu' | 'level' | 'transition'

export interface GameFlowOptions {
  session: Session
  /** Constrói a cena de um nível pelo nome. */
  loadLevel: (name: string) => Scene
  /** Constrói a cena do menu. */
  loadMenu: () => Scene
  /** Duração padrão do fade (s). Default: 0.35. */
  fadeDuration?: number
  color?: Color
  width?: number
  height?: number
}

/**
 * Fluxo entre cenas no nível do Game (fora de qualquer cena):
 * mantém o `Session`, desvanece com o `FadeOverlay` e troca de cena no
 * auge do fade. Subscribe nos eventos de frame do Game (padrão HUD).
 */
export class GameFlow {
  readonly game: Game
  readonly session: Session
  readonly overlay: FadeOverlay
  /** Nível atual (null = menu). */
  current: string | null = null
  phase: GameFlowPhase = 'menu'

  private started = false
  private busy = false
  private unsubscribeStart: (() => void) | null = null
  private unsubscribeEnd: (() => void) | null = null

  constructor(game: Game, options: GameFlowOptions) {
    this.game = game
    this.session = options.session
    this.overlay = new FadeOverlay({
      color: options.color,
      width: options.width,
      height: options.height,
      duration: options.fadeDuration,
    })
    this.loadLevel = options.loadLevel
    this.loadMenu = options.loadMenu
  }

  private readonly loadLevel: (name: string) => Scene
  private readonly loadMenu: () => Scene

  get inLevel(): boolean {
    return this.phase === 'level'
  }

  /** Liga no Game e começa no menu (fade-in do preto). */
  start(): void {
    if (this.started) return
    this.started = true
    this.unsubscribeStart = this.game.events.on('frameStart', ({ dt }) =>
      this.overlay.update(dt)
    )
    this.unsubscribeEnd = this.game.events.on('frameEnd', () => {
      const renderer = this.game.renderer
      if (renderer) this.overlay.render(renderer)
    })
    this.overlay.set(1)
    this.go(null)
  }

  stop(): void {
    if (!this.started) return
    this.started = false
    this.unsubscribeStart?.()
    this.unsubscribeEnd?.()
    this.unsubscribeStart = null
    this.unsubscribeEnd = null
  }

  toMenu(): void {
    this.go(null)
  }

  toLevel(index: number): void {
    if (this.busy) return
    const level = this.session.levels[index]
    if (level) {
      this.session.index = index
      this.go(level)
    }
  }

  /** Nível atual vencido → marca na sessão e volta ao menu. */
  completeLevel(): void {
    this.session.markCurrentCompleted()
    this.go(null)
  }

  /** Reconstrói o nível atual do zero. */
  restartLevel(): void {
    if (this.current !== null) this.go(this.current)
  }

  private go(name: string | null): void {
    if (this.busy) return
    this.busy = true
    this.phase = 'transition'
    const scene = name === null ? this.loadMenu() : this.loadLevel(name)
    this.overlay.fadeTo(1, {
      onDone: () => {
        this.game.loadScene(scene)
        this.current = name
        this.phase = name === null ? 'menu' : 'level'
        this.overlay.fadeTo(0, {
          onDone: () => {
            this.busy = false
          },
        })
      },
    })
  }
}