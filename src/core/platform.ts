import type { Vec2 } from './vec2.ts'

export type Color = string

export interface Clock {
  readonly now: number
  tick(): number
}

export interface Sprite {
  readonly width: number
  readonly height: number
  draw(renderer: Renderer, x: number, y: number, w: number, h: number, frame?: number): void
}

export interface Renderer {
  readonly width: number
  readonly height: number
  clear(color: Color): void
  fillRect(x: number, y: number, w: number, h: number, color: Color): void
  strokeRect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: Color,
    lineWidth?: number
  ): void
  fillCircle(cx: number, cy: number, radius: number, color: Color): void
  fillText(text: string, x: number, y: number, size: number, color: Color): void
  drawSprite(sprite: Sprite, x: number, y: number, w: number, h: number, frame?: number): void
  pushTransform(
    x: number,
    y: number,
    rotation: number,
    scaleX: number,
    scaleY: number
  ): void
  popTransform(): void
}

export interface InputSource {
  isDown(key: string): boolean
  isPressed(key: string): boolean
  flushFrame?(): void
  readonly mouse: Vec2
}

export interface AssetSource {
  loadSprite(path: string): Promise<Sprite>
}