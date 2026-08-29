export interface CellRect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * Índice espacial por célula (hash grid): inserir/remover/consultar itens
 * por retângulo. Base para mundos grandes (aberto/RPG) e para o hit-test
 * do futuro editor.
 */
export class CellIndex<T> {
  private readonly cell: number
  private readonly buckets = new Map<string, T[]>()
  private readonly rects = new Map<T, CellRect>()

  constructor(cell = 64) {
    this.cell = cell
  }

  get size(): number {
    return this.rects.size
  }

  clear(): void {
    this.buckets.clear()
    this.rects.clear()
  }

  insert(item: T, rect: CellRect): void {
    this.remove(item)
    this.rects.set(item, rect)
    const { c0, c1, r0, r1 } = this.cellsOf(rect)
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const key = this.key(c, r)
        const bucket = this.buckets.get(key)
        if (bucket) bucket.push(item)
        else this.buckets.set(key, [item])
      }
    }
  }

  remove(item: T): boolean {
    const rect = this.rects.get(item)
    if (!rect) return false
    this.rects.delete(item)
    const { c0, c1, r0, r1 } = this.cellsOf(rect)
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const key = this.key(c, r)
        const bucket = this.buckets.get(key)
        if (!bucket) continue
        const idx = bucket.indexOf(item)
        if (idx !== -1) bucket.splice(idx, 1)
        if (bucket.length === 0) this.buckets.delete(key)
      }
    }
    return true
  }

  query(rect: CellRect): T[] {
    const result: T[] = []
    const seen = new Set<T>()
    const { c0, c1, r0, r1 } = this.cellsOf(rect)
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const bucket = this.buckets.get(this.key(c, r))
        if (!bucket) continue
        for (const item of bucket) {
          if (seen.has(item)) continue
          seen.add(item)
          const itemRect = this.rects.get(item)
          if (itemRect && intersects(itemRect, rect)) result.push(item)
        }
      }
    }
    return result
  }

  private cellsOf(rect: CellRect): { c0: number; c1: number; r0: number; r1: number } {
    const c0 = Math.floor(rect.x / this.cell)
    const c1 = Math.floor((rect.x + rect.w) / this.cell)
    const r0 = Math.floor(rect.y / this.cell)
    const r1 = Math.floor((rect.y + rect.h) / this.cell)
    return { c0, c1, r0, r1 }
  }

  private key(c: number, r: number): string {
    return `${c},${r}`
  }
}

function intersects(a: CellRect, b: CellRect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  )
}