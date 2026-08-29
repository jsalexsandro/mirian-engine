import { Animation } from '../animation.ts'
import type { PixelSpriteData, SpriteAnimation } from './sprite-data.ts'
import { assertValidSprite } from './sprite-data.ts'

export interface SpriteAnimatorPlayOptions {
  /** Sempre reiniciar o `elapsed` do clipe alvo ao entrar. Padrão: só reinicia se for outro clipe. */
  restart?: boolean
}

function clipOf(sprite: PixelSpriteData, name: string): SpriteAnimation {
  const clip = sprite.animations?.[name]
  return clip ?? { frames: sprite.frames.map((_, i) => i) }
}

/**
 * Toca animações declaradas no script do sprite (`animations`), resolvendo o
 * frame real por clipe. Núcleo puro (sem DOM) — aqui o jogo decide
 * `play('run')` quando a coisa X acontece.
 */
export class SpriteAnimator {
  readonly sprite: PixelSpriteData

  /** Clipe atual (primeiro declarado, ou `'default'` quando não há `animations`). */
  private currentName: string
  private timeline: Animation

  constructor(sprite: PixelSpriteData) {
    assertValidSprite(sprite)
    this.sprite = sprite
    const first = Object.keys(sprite.animations ?? {})[0] ?? 'default'
    this.currentName = first
    this.timeline = this.build(first)
  }

  get clip(): string {
    return this.currentName
  }

  /** Nomes dos clipes declarados no sprite (vazio quando não há `animations`). */
  get animations(): string[] {
    return Object.keys(this.sprite.animations ?? {})
  }

  /** Índice real no array `frames` do sprite, para o frame corrente do clipe. */
  get frame(): number {
    return this.clipOf(this.currentName).frames[this.timeline.index] ?? 0
  }

  get finished(): boolean {
    return this.timeline.finished
  }

  has(name: string): boolean {
    if (this.sprite.animations) return name in this.sprite.animations
    return name === 'default'
  }

  play(name: string, options: SpriteAnimatorPlayOptions = {}): this {
    if (!this.has(name)) throw new Error(`Animação "${name}" não existe`)
    if (name === this.currentName && !options.restart) return this
    this.currentName = name
    this.timeline = this.build(name)
    return this
  }

  update(dt: number): void {
    this.timeline.update(dt)
  }

  private clipOf(name: string): SpriteAnimation {
    return clipOf(this.sprite, name)
  }

  private build(name: string): Animation {
    const clip = this.clipOf(name)
    return new Animation(clip.frames.length, {
      fps: clip.fps,
      loop: clip.loop ?? true,
    })
  }
}