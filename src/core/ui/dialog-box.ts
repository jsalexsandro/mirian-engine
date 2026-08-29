import { Component } from '../component.ts'
import type { Color, Renderer } from '../platform.ts'

export interface DialogChoice {
  label: string
  /** Índice da linha a abrir ao escolher. Ausente = fim do diálogo. */
  next?: number
}

export interface DialogLine {
  text: string
  /** Falante exibido no topo da caixa (opcional). */
  speaker?: string
  /** Escolhas mostradas ao fim da linha. */
  choices?: DialogChoice[]
}

export interface DialogBoxOptions {
  x?: number
  y?: number
  width?: number
  height?: number
  padding?: number
  /** Tamanho da fonte do corpo do texto. */
  size?: number
  /** Caracteres revelados por segundo pelo efeito máquina de escrever. */
  charsPerSec?: number
  background?: Color
  border?: Color | null
  textColor?: Color
  speakerColor?: Color
  choiceColor?: Color
  cursorColor?: Color
  promptColor?: Color
  /** Chamado quando o diálogo termina naturalmente (fim das linhas). */
  onEnd?: () => void
}

export type DialogPhase = 'idle' | 'typing' | 'waiting' | 'choice'

/** Fator de largura de caractere monoespaçado (igual ao TextLabel). */
const CHAR_WIDTH = 0.6

/**
 * Caixa de diálogo com máquina de escrever, fila de linhas e escolhas.
 * Estado + render pure: o host (ou o teste) chama `start`, `tick`, `advance`
 * e `choose`; o desenho é via `render` (espaço da tela). Primitiva avulsa
 * + Component — plugin como componente ou use os métodos direto.
 */
export class DialogBox extends Component {
  x: number
  y: number
  width: number
  height: number
  padding: number
  size: number
  charsPerSec: number
  background: Color
  border: Color | null
  textColor: Color
  speakerColor: Color
  choiceColor: Color
  cursorColor: Color
  promptColor: Color
  onEnd: (() => void) | null

  private queue: DialogLine[] = []
  private index = 0
  private phase: DialogPhase = 'idle'
  private revealed = 0
  private cursor = 0
  private pulse = 0
  private autoWrap: string[] = []

  constructor(options: DialogBoxOptions = {}) {
    super()
    this.x = options.x ?? 16
    this.y = options.y ?? 320
    this.width = options.width ?? 608
    this.height = options.height ?? 148
    this.padding = options.padding ?? 16
    this.size = options.size ?? 18
    this.charsPerSec = options.charsPerSec ?? 45
    this.background = options.background ?? '#141b2a'
    this.border = options.border ?? '#0d1018'
    this.textColor = options.textColor ?? '#f2f5fa'
    this.speakerColor = options.speakerColor ?? '#f6c445'
    this.choiceColor = options.choiceColor ?? '#cfd8e6'
    this.cursorColor = options.cursorColor ?? '#4fc3f7'
    this.promptColor = options.promptColor ?? '#8ea2bf'
    this.onEnd = options.onEnd ?? null
  }

  get active(): boolean {
    return this.phase !== 'idle'
  }

  get currentPhase(): DialogPhase {
    return this.phase
  }

  get line(): DialogLine | null {
    return this.queue[this.index] ?? null
  }

  get lineIndex(): number {
    return this.index
  }

  get choices(): DialogChoice[] {
    return this.line?.choices ?? []
  }

  get choiceCursor(): number {
    return this.cursor
  }

  get isTyping(): boolean {
    return this.phase === 'typing'
  }

  /** Linhas já reveladas (quebradas), prontas para render por linha. */
  get visibleLines(): string[] {
    return visibleFragments(this.autoWrap, this.revealed)
  }

  /** Texto completo da linha atual, sem quebra de linha automática. */
  get fullLine(): string {
    return this.line?.text ?? ''
  }

  /** O usuário pode prosseguir (revelou tudo e não há escolha pendente). */
  get canAdvance(): boolean {
    return this.active && this.phase === 'waiting'
  }

  start(lines: DialogLine[]): void {
    if (!lines || lines.length === 0) return
    this.queue = lines
    this.index = 0
    this.cursor = 0
    this.pulse = 0
    this.openLine()
  }

  /** Cancela o diálogo. Não dispara `onEnd`. */
  close(): void {
    this.queue = []
    this.index = 0
    this.phase = 'idle'
    this.revealed = 0
    this.autoWrap = []
  }

  /** Avança o typewriter ou passa para a próxima linha; fecha no fim. */
  advance(): boolean {
    if (!this.active) return false
    if (this.isTyping) {
      this.revealed = this.maxReveal()
      this.phase = this.choices.length > 0 ? 'choice' : 'waiting'
      return true
    }
    if (this.phase !== 'waiting') return false
    if (this.index < this.queue.length - 1) {
      this.index += 1
      this.cursor = 0
      this.openLine()
      return true
    }
    this.finish()
    return true
  }

  /** Move o cursor das escolhas (cíclico). */
  moveChoice(step: number): void {
    if (this.phase !== 'choice') return
    const n = this.choices.length
    this.cursor = ((this.cursor + step) % n + n) % n
  }

  /** Confirma a escolha `i` e segue ou termina o diálogo. */
  choose(index: number): boolean {
    if (this.phase !== 'choice') return false
    const choices = this.choices
    if (index < 0 || index >= choices.length) return false
    const choice = choices[index]
    if (!choice) return false
    const next = choice.next
    if (next !== undefined && next >= 0 && next < this.queue.length) {
      this.index = next
      this.cursor = 0
      this.openLine()
    } else {
      this.finish()
    }
    return true
  }

  /** Relógio do typewriter e do piscar do prompt. Chamar por frame. */
  tick(dt: number): void {
    if (!this.active) return
    this.pulse += dt
    if (!this.isTyping) return
    this.revealed = Math.min(this.maxReveal(), this.revealed + this.charsPerSec * dt)
    if (this.revealed >= this.maxReveal()) {
      this.phase = this.choices.length > 0 ? 'choice' : 'waiting'
    }
  }

  /** Prompt de pular linha (pisca a cada 0.5s). */
  get promptShown(): boolean {
    return Math.floor(this.pulse / 0.5) % 2 === 0
  }

  render(renderer: Renderer): void {
    if (!this.active) return
    renderer.fillRect(this.x, this.y, this.width, this.height, this.background)
    if (this.border) {
      renderer.strokeRect(this.x, this.y, this.width, this.height, this.border)
    }

    const speaker = this.line?.speaker
    if (speaker) {
      renderer.fillText(
        speaker,
        this.x + this.padding,
        this.y + this.padding,
        this.size - 2,
        this.speakerColor
      )
    }

    const textTop = this.textTop()
    const lines = this.visibleLines
    for (let i = 0; i < lines.length; i++) {
      renderer.fillText(
        lines[i]!,
        this.x + this.padding,
        textTop + i * this.lineHeight(),
        this.size,
        this.textColor
      )
    }

    if (this.phase === 'choice') this.renderChoices(renderer)
    if (this.phase === 'waiting' && this.promptShown) {
      renderer.fillText(
        '▼',
        this.x + this.width - this.padding,
        this.y + this.height - this.padding - this.size,
        this.size,
        this.promptColor
      )
    }
  }

  private renderChoices(renderer: Renderer): void {
    const choices = this.choices
    const rowH = this.size + 6
    const top = this.y + this.height - this.padding - choices.length * rowH
    choices.forEach((choice, i) => {
      const selected = i === this.cursor
      renderer.fillText(
        `${selected ? '> ' : '  '}${choice.label}`,
        this.x + this.padding + this.size,
        top + i * rowH,
        this.size - 2,
        selected ? this.cursorColor : this.choiceColor
      )
    })
  }

  private openLine(): void {
    this.revealed = 0
    this.pulse = 0
    this.autoWrap = wrapForWidth(
      this.fullLine,
      Math.max(1, Math.floor((this.width - this.padding * 2) / (this.size * CHAR_WIDTH)))
    )
    this.phase = 'typing'
  }

  private finish(): void {
    this.phase = 'idle'
    this.autoWrap = []
    if (this.queue.length > 0) {
      this.queue = []
      this.index = 0
    }
    this.onEnd?.()
  }

  private maxReveal(): number {
    let total = 0
    for (const line of this.autoWrap) total += line.length
    return total
  }

  private lineHeight(): number {
    return this.size + 6
  }

  private textTop(): number {
    return this.y + this.padding + (this.line?.speaker ? this.size - 2 : 0)
  }
}

/** Quebra o texto em linhas que cabem em `maxChars` (rsp, por palavra). */
export function wrapForWidth(text: string, maxChars: number): string[] {
  const out: string[] = []
  let current = ''
  const flush = () => {
    if (current.length > 0) {
      out.push(current)
      current = ''
    }
  }
  for (const word of text.split(' ')) {
    if (word.length === 0) continue
    let remaining = word
    while (remaining.length > maxChars) {
      const head = remaining.slice(0, maxChars - (current.length > 0 ? 1 : 0))
      if (current.length > 0) {
        flush()
      }
      out.push(head)
      remaining = remaining.slice(head.length)
    }
    if (current.length > 0 && current.length + 1 + remaining.length > maxChars) {
      flush()
    }
    current += current.length > 0 ? ' ' : ''
    current += remaining
  }
  flush()
  return out.length > 0 ? out : ['']
}

/** Fatias das linhas quebradas até `revealed` caracteres do typewriter. */
export function visibleFragments(wrapped: string[], revealed: number): string[] {
  const out: string[] = []
  let left = revealed
  for (const line of wrapped) {
    if (left <= 0) break
    if (line.length <= left) {
      out.push(line)
      left -= line.length
    } else {
      out.push(line.slice(0, left))
      left = 0
    }
  }
  return out
}