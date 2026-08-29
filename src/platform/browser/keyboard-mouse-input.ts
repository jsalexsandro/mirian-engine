import type { InputSource } from '../../core/platform.ts'
import { Vec2 } from '../../core/vec2.ts'

function normalizeKey(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key
}

export class KeyboardMouseInput implements InputSource {
  private down = new Set<string>()
  private pressed = new Set<string>()
  private mousePos = new Vec2()

  constructor(target: EventTarget = window) {
    target.addEventListener('keydown', (e) => {
      const ev = e as KeyboardEvent
      if (ev.repeat) return
      const key = normalizeKey(ev.key)
      this.down.add(key)
      this.pressed.add(key)
    })
    target.addEventListener('keyup', (e) => {
      this.down.delete(normalizeKey((e as KeyboardEvent).key))
    })
    target.addEventListener('mousemove', (e) => {
      const ev = e as MouseEvent
      this.mousePos.set(ev.clientX, ev.clientY)
    })
    target.addEventListener('mousedown', (e) => {
      const key = `mouse${(e as MouseEvent).button}`
      this.down.add(key)
      this.pressed.add(key)
    })
    target.addEventListener('mouseup', (e) => {
      this.down.delete(`mouse${(e as MouseEvent).button}`)
    })
  }

  isDown(key: string): boolean {
    return this.down.has(normalizeKey(key))
  }

  isPressed(key: string): boolean {
    return this.pressed.has(normalizeKey(key))
  }

  flushFrame(): void {
    this.pressed.clear()
  }

  get mouse(): Vec2 {
    return this.mousePos
  }
}