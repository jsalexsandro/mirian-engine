import type { InputSource } from '../../core/platform.ts'
import { Vec2 } from '../../core/vec2.ts'

export class HeadlessInput implements InputSource {
  readonly mouse = Vec2.ZERO

  private down = new Set<string>()
  private pressed = new Set<string>()

  isDown(key: string): boolean {
    return this.down.has(key)
  }

  isPressed(key: string): boolean {
    return this.pressed.has(key)
  }

  press(key: string): void {
    this.down.add(key)
    this.pressed.add(key)
  }

  release(key: string): void {
    this.down.delete(key)
  }

  tap(key: string): void {
    this.pressed.add(key)
  }

  moveMouse(x: number, y: number): void {
    this.mouse.set(x, y)
  }

  flushFrame(): void {
    this.pressed.clear()
  }
}