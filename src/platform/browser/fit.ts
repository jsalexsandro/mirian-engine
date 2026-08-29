import { Component } from '../../core/component.ts'
import type { Camera2D } from '../../core/camera.ts'
import { CanvasRenderer } from './canvas-renderer.ts'

export type FitMode = 'contain' | 'fill'

export interface FitResult {
  scale: number
  width: number
  height: number
  logicalWidth: number
  logicalHeight: number
}

export function computeFit(
  availWidth: number,
  availHeight: number,
  logicalWidth: number,
  logicalHeight: number,
  mode: FitMode = 'contain'
): FitResult {
  if (mode === 'fill') {
    const scale = availWidth / logicalWidth
    return {
      scale,
      width: Math.round(availWidth),
      height: Math.round(availHeight),
      logicalWidth,
      logicalHeight: availHeight / scale,
    }
  }
  const scale = Math.min(availWidth / logicalWidth, availHeight / logicalHeight)
  return {
    scale,
    width: Math.round(logicalWidth * scale),
    height: Math.round(logicalHeight * scale),
    logicalWidth,
    logicalHeight,
  }
}

export interface CanvasFitterOptions {
  width?: number
  height?: number
  maxDpr?: number
  mode?: FitMode
  camera?: Camera2D
}

export class CanvasFitter extends Component {
  readonly logicalWidth: number
  readonly logicalHeight: number
  readonly maxDpr: number
  readonly mode: FitMode
  private readonly camera: Camera2D | null

  constructor(options: CanvasFitterOptions = {}) {
    super()
    this.logicalWidth = options.width ?? 640
    this.logicalHeight = options.height ?? 480
    this.maxDpr = options.maxDpr ?? 2
    this.mode = options.mode ?? 'contain'
    this.camera = options.camera ?? null
  }

  private renderer: CanvasRenderer | null = null
  private onResize = (): void => this.apply()

  override onAttach(): void {
    const renderer = this.game.renderer
    if (!(renderer instanceof CanvasRenderer)) return
    this.renderer = renderer
    window.addEventListener('resize', this.onResize)
    this.apply()
  }

  override onDestroy(): void {
    if (!this.renderer) return
    window.removeEventListener('resize', this.onResize)
    this.renderer = null
  }

  apply(): void {
    const renderer = this.renderer
    if (!renderer) return
    const fit = computeFit(
      window.innerWidth,
      window.innerHeight,
      this.logicalWidth,
      this.logicalHeight,
      this.mode
    )
    const dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr)
    renderer.resize(fit.width, fit.height, dpr, fit.scale)
    if (this.camera) {
      this.camera.setViewport(this.logicalWidth, fit.logicalHeight)
    }
  }
}