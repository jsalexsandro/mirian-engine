/**
 * Modelo matemático puro de zoom/pan de um canvas de trabalho (R2/R3).
 * Coordenadas do mundo em unidades lógicas; coordenadas de tela em CSS px.
 * Sem DOM — testável em Node.
 */
export class ZoomPan {
  scale: number
  panX: number
  panY: number

  constructor(scale = 1, panX = 0, panY = 0) {
    this.scale = scale
    this.panX = panX
    this.panY = panY
  }

  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return { x: (sx - this.panX) / this.scale, y: (sy - this.panY) / this.scale }
  }

  worldToScreen(wx: number, wy: number): { x: number; y: number } {
    return { x: wx * this.scale + this.panX, y: wy * this.scale + this.panY }
  }

  /** Desloca o viewport em deltas de tela (CSS px). */
  panBy(dx: number, dy: number): void {
    this.panX += dx
    this.panY += dy
  }

  /** Centraliza em um ponto de mundo. */
  centerOn(wx: number, wy: number, viewportW: number, viewportH: number): void {
    this.panX = viewportW / 2 - wx * this.scale
    this.panY = viewportH / 2 - wy * this.scale
  }

  /**
   * Aplica zoom sobre um ponto da tela mantendo esse ponto fixo.
   * Factor > 1 aproxima; < 1 afasta. Respeita min/max de escala.
   */
  zoomAt(sx: number, sy: number, factor: number, min = 0.05, max = 64): void {
    const next = Math.min(max, Math.max(min, this.scale * factor))
    if (next === this.scale) return
    const world = this.screenToWorld(sx, sy)
    this.scale = next
    this.panX = sx - world.x * this.scale
    this.panY = sy - world.y * this.scale
  }

  /** Ajusta escala e centro para caber um alvo de mundo no viewport. */
  fit(targetW: number, targetH: number, viewportW: number, viewportH: number): void {
    const s = Math.min(
      viewportW / Math.max(1, targetW),
      viewportH / Math.max(1, targetH)
    )
    this.scale = s
    this.centerOn(targetW / 2, targetH / 2, viewportW, viewportH)
  }
}

export type WheelGesture = { horizontal: boolean; factor: number }

/** Convenção: factor < 1 afasta (scroll para cima), > 1 aproxima. */
export function wheelZoomFactor(deltaY: number, deltaX = 0): number {
  const d = Math.abs(deltaY) >= Math.abs(deltaX) ? deltaY : deltaX
  return d < 0 ? 1.1 : 1 / 1.1
}

export function isWheelHorizontal(e: { deltaX: number; deltaY: number; shiftKey: boolean }): boolean {
  return Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey
}