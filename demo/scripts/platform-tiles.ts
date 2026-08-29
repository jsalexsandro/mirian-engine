import { Component } from '../../src/core/component.ts'
import { AABBCollider, PhysicsWorld } from '../../src/core/physics.ts'
import type { Sprite } from '../../src/core/platform.ts'

export interface PlatformTilesDrawOptions {
  tile?: number
  fallback?: string
}

type Cell = { x: number; y: number; frame: number }

/**
 * Estiliza as plataformas com o auto-tile de `ground.mirian.ts`:
 * cada célula (tile) escolhe o frame pela máscara de vizinhos presentes
 * (bit: cima=1, direita=2, baixo=4, esquerda=8) — mesma convenção do sprite.
 * Sem sheet (headless), cai num preenchimento sólido do colider.
 */
export class PlatformTilesDraw extends Component {
  readonly sheet: Sprite | null
  readonly tile: number
  readonly fallback: string

  private stamps: Cell[] | null = null

  constructor(sheet: Sprite | null, options: PlatformTilesDrawOptions = {}) {
    super()
    this.sheet = sheet
    this.tile = options.tile ?? 20
    this.fallback = options.fallback ?? '#48597a'
  }

  private compute(): Cell[] {
    const scene = this.entity.scene
    if (!scene) return []
    const all = new Map<string, boolean>()
    const own: string[] = []
    const solids = PhysicsWorld.solidsOf(scene)
    for (const c of solids) {
      const b = c.getAABB()
      const x0 = Math.floor(b.x / this.tile)
      const y0 = Math.floor(b.y / this.tile)
      const x1 = Math.floor((b.right - 0.5) / this.tile)
      const y1 = Math.floor((b.bottom - 0.5) / this.tile)
      const mine = c.entity === this.entity
      for (let cy = y0; cy <= y1; cy++) {
        for (let cx = x0; cx <= x1; cx++) {
          all.set(`${cx},${cy}`, true)
          if (mine) own.push(`${cx},${cy}`)
        }
      }
    }
    const stamps: Cell[] = []
    for (const k of own) {
      const [cx, cy] = k.split(',').map(Number) as [number, number]
      let mask = 0
      if (all.has(`${cx},${cy - 1}`)) mask |= 1
      if (all.has(`${cx + 1},${cy}`)) mask |= 2
      if (all.has(`${cx},${cy + 1}`)) mask |= 4
      if (all.has(`${cx - 1},${cy}`)) mask |= 8
      stamps.push({ x: cx * this.tile, y: cy * this.tile, frame: mask })
    }
    return stamps
  }

  override onDraw(): void {
    const renderer = this.game.renderer
    if (!renderer) return
    if (!this.sheet) {
      const box = this.entity.getComponent(AABBCollider)
      if (!box) return
      const b = box.getAABB()
      renderer.fillRect(b.x, b.y, b.width, b.height, this.fallback)
      return
    }
    if (!this.stamps) this.stamps = this.compute()
    for (const s of this.stamps) {
      this.sheet.draw(renderer, s.x, s.y, this.tile, this.tile, s.frame)
    }
  }
}