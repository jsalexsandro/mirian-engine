import type { MapData } from '../../src/core/map/map-data.ts'
import { renderMapSurface } from './map-canvas.ts'
import {
  ZoomPan,
  isWheelHorizontal,
  wheelZoomFactor,
} from '../app/canvas-zoom.ts'

export interface MapClick {
  wx: number
  wy: number
  col: number
  row: number
  objectId: string | null
  zoneId: string | null
}

export interface MapViewHandlers {
  /** Clique simples (o editor decide pela tool ativa). */
  onClick(click: MapClick): void
  /** Arrasto de um objeto selecionado (tool select sobre um objeto). */
  onDragObject(id: string, x: number, y: number): void
}

export interface MapViewState {
  doc: MapData
  categories: Record<string, string>
  selectedObject: string | null
  selectedZone: string | null
}

/** Viewport de mapa com pan/zoom e hit-tests de célula/mundo/objeto. */
export class MapView {
  readonly canvas: HTMLCanvasElement
  readonly zoom = new ZoomPan()
  private ctx: CanvasRenderingContext2D | null
  private offscreen: HTMLCanvasElement = document.createElement('canvas')
  private handlers: MapViewHandlers
  private state: MapViewState
  private panning = false
  private panLastX = 0
  private panLastY = 0
  private draggingObject: string | null = null
  /** Escala do surface offscreen (≤1; <1 para mapas grandes). */
  private offscreenScale = 1

  constructor(state: MapViewState, handlers: MapViewHandlers) {
    this.state = state
    this.handlers = handlers
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'map-canvas'
    this.ctx = this.canvas.getContext('2d')

    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e))
    this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e))
    this.canvas.addEventListener('pointerup', () => this.onPointerUp())
    this.canvas.addEventListener('pointercancel', () => this.onPointerUp())
    this.canvas.addEventListener('wheel', (e) => this.onWheel(e), { passive: false })
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  }

  setState(state: MapViewState): void {
    this.state = state
    this.rebuildOffscreen()
  }

  render(): void {
    this.paint()
  }

  rebuildOffscreen(): void {
    const doc = this.state.doc
    const worldW = doc.size?.x ?? 640
    const worldH = doc.size?.y ?? 360
    // capa a área do surface offscreen p/ mapas grandes (mundo aberto): em
    // vez de alocar um canvas mundo×mundo, rasteriza num fator ≤1 e estica.
    const MAX_AREA = 4_000_000
    this.offscreenScale = Math.min(1, Math.sqrt(MAX_AREA / Math.max(1, worldW * worldH)))
    this.offscreen = renderMapSurface(
      {
        doc,
        spawns: doc.spawns,
        selectedObject: this.state.selectedObject,
        selectedZone: this.state.selectedZone,
        categories: this.state.categories,
      },
      worldW,
      worldH,
      this.offscreenScale
    )
    this.paint()
  }

  fit(): void {
    const wrap = this.canvas.parentElement
    if (!wrap) return
    const doc = this.state.doc
    const worldW = doc.size?.x ?? 640
    const worldH = doc.size?.y ?? 360
    this.zoom.fit(worldW, worldH, wrap.clientWidth, wrap.clientHeight)
    this.render()
  }

  private paint(): void {
    const ctx = this.ctx
    if (!ctx) return
    const canvas = this.canvas
    const wrap = this.canvas.parentElement
    const availW = Math.max(1, wrap?.clientWidth ?? 640)
    const availH = Math.max(1, wrap?.clientHeight ?? 360)
    if (canvas.width !== availW || canvas.height !== availH) {
      canvas.width = availW
      canvas.height = availH
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.setTransform(this.zoom.scale, 0, 0, this.zoom.scale, this.zoom.panX, this.zoom.panY)
    ctx.imageSmoothingEnabled = false
    const doc = this.state.doc
    const worldW = doc.size?.x ?? 640
    const worldH = doc.size?.y ?? 360
    if (this.offscreenScale >= 1) {
      ctx.drawImage(this.offscreen, 0, 0)
    } else {
      ctx.drawImage(this.offscreen, 0, 0, this.offscreen.width, this.offscreen.height, 0, 0, worldW, worldH)
    }
    // contorno do mundo
    if (doc.size) {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'
      ctx.lineWidth = 1 / this.zoom.scale
      ctx.strokeRect(0, 0, doc.size.x, doc.size.y)
    }
    ctx.restore()
  }

  private toWorld(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect()
    return this.zoom.screenToWorld(e.clientX - rect.left, e.clientY - rect.top)
  }

  private hitObject(wx: number, wy: number): string | null {
    for (const obj of this.state.doc.objects) {
      const w = obj.w ?? 48
      const h = obj.h ?? 48
      if (Math.abs(wx - obj.x) <= w / 2 && Math.abs(wy - obj.y) <= h / 2) return obj.id
    }
    return null
  }

  private hitZone(wx: number, wy: number): string | null {
    for (const zone of this.state.doc.zones) {
      if (
        wx >= zone.x - zone.w / 2 &&
        wx <= zone.x + zone.w / 2 &&
        wy >= zone.y - zone.h / 2 &&
        wy <= zone.y + zone.h / 2
      ) return zone.id
    }
    return null
  }

  private makeClick(wx: number, wy: number): MapClick {
    const tileSize = this.state.doc.tileSize ?? 32
    return {
      wx,
      wy,
      col: Math.floor(wx / tileSize),
      row: Math.floor(wy / tileSize),
      objectId: this.hitObject(wx, wy),
      zoneId: this.hitZone(wx, wy),
    }
  }

  private onPointerDown(e: PointerEvent): void {
    if (e.button === 1 || e.button === 2) {
      this.panning = true
      this.panLastX = e.clientX
      this.panLastY = e.clientY
      this.canvas.setPointerCapture(e.pointerId)
      return
    }
    if (e.button !== 0) return
    const world = this.toWorld(e)
    const objectId = this.hitObject(world.x, world.y)
    if (objectId) {
      // inicia drag do objeto em qualquer ferramenta (o editor filtra)
      this.draggingObject = objectId
      this.canvas.setPointerCapture(e.pointerId)
      this.handlers.onClick(this.makeClick(world.x, world.y))
      return
    }
    this.handlers.onClick(this.makeClick(world.x, world.y))
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.panning) {
      const dx = e.clientX - this.panLastX
      const dy = e.clientY - this.panLastY
      this.panLastX = e.clientX
      this.panLastY = e.clientY
      this.zoom.panBy(dx, dy)
      this.render()
      return
    }
    if (this.draggingObject) {
      const world = this.toWorld(e)
      this.handlers.onDragObject(this.draggingObject, world.x, world.y)
    }
  }

  private onPointerUp(): void {
    this.panning = false
    this.draggingObject = null
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault()
    if (e.ctrlKey || e.metaKey) {
      const rect = this.canvas.getBoundingClientRect()
      this.zoom.zoomAt(e.clientX - rect.left, e.clientY - rect.top, wheelZoomFactor(e.deltaY, e.deltaX))
      this.render()
      return
    }
    this.zoom.panBy(isWheelHorizontal(e) ? -e.deltaX : 0, isWheelHorizontal(e) ? 0 : -e.deltaY)
    this.render()
  }
}
