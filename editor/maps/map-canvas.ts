import type { MapData, ObjectData, ZoneData } from '../../src/core/map/map-data.ts'
import type { PixelSpriteData } from '../../src/core/sprite/sprite-data.ts'
import { drawGrid, frameSurface, surfaceCanvas } from '../sprites/sprite-canvas.ts'
import { hexToRgbaCss } from '../sprites/sprite-canvas.ts'

export interface MapViewMetrics {
  scale: number
  tileSize: number
  cols: number
  rows: number
}

/**
 * Desenha o fundo do mundo (cor de `background`) preenchendo a área visível.
 * `s` = px de canvas por px de mundo.
 */
export function drawWorldBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  background: string
): void {
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)
}

/** Desenha todos os tiles de uma camada (textura do sprite embutida, ou cor). */
export function drawLayerTiles(
  ctx: CanvasRenderingContext2D,
  doc: MapData,
  layerIndex: number,
  s: number
): void {
  const layer = doc.layers[layerIndex]
  if (!layer) return
  const tile = doc.tileSize ?? 32
  const size = tile * s
  // cache de frames por sprite (canvas 1:1 escalado por drawImage)
  const frameCanvases = new Map<string, HTMLCanvasElement>()

  function frameCanvas(name: string, frame: number): HTMLCanvasElement | null {
    const key = `${name}#${frame}`
    const hit = frameCanvases.get(key)
    if (hit) return hit
    const sprite: PixelSpriteData | undefined = doc.sprites?.[name]
    if (!sprite) return null
    const n = sprite.frames.length
    if (n === 0) return null
    const canvas = surfaceCanvas(frameSurface(sprite, ((frame % n) + n) % n))
    frameCanvases.set(key, canvas)
    return canvas
  }

  for (let r = 0; r < layer.rows; r++) {
    for (let c = 0; c < layer.cols; c++) {
      const idx = layer.data[r * layer.cols + c] ?? 0
      if (idx === 0) continue
      const def = doc.palette[idx]
      if (!def) continue
      const sx = c * size
      const sy = r * size
      const sheet = def.sprite ? frameCanvas(def.sprite, r + c) : null
      if (sheet) {
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(sheet, 0, 0, sheet.width, sheet.height, sx, sy, size, size)
        continue
      }
      ctx.fillStyle = def.color
      ctx.fillRect(sx, sy, size, size)
    }
  }
}

/** Desenha a grade por célula sobre a camada. `s` = escala; `tile` = tileSize. */
export function drawMapGrid(
  ctx: CanvasRenderingContext2D,
  cols: number,
  rows: number,
  cellPx: number
): void {
  drawGrid(ctx, cols, rows, cellPx)
}

export interface GizmoStyle {
  fill: string
  stroke: string
  label: string
}

const OBJECT_COLORS: Record<string, string> = {
  enemy: '#f2545d',
  item: '#f6c445',
  trigger: '#58a6ff',
  world: '#8ea2bf',
  fx: '#d2a8ff',
  misc: '#b9c2d0',
}

/** Desenha o gizmo de um objeto no centro (x,y). `s` = escala. */
export function drawObjectGizmo(
  ctx: CanvasRenderingContext2D,
  obj: ObjectData,
  category: string | undefined,
  s: number,
  selected: boolean
): void {
  const w = (obj.w ?? 32) * s
  const h = (obj.h ?? 32) * s
  const x = obj.x * s - w / 2
  const y = obj.y * s - h / 2
  const color = category ? OBJECT_COLORS[category] ?? '#b9c2d0' : '#b9c2d0'
  ctx.fillStyle = hexToRgbaCss(color)
  ctx.globalAlpha = 0.25
  ctx.fillRect(x, y, w, h)
  ctx.globalAlpha = 1
  ctx.strokeStyle = selected ? '#3ecb77' : color
  ctx.lineWidth = selected ? 2 : 1
  ctx.strokeRect(x, y, w, h)
  // marca central
  ctx.beginPath()
  ctx.arc(obj.x * s, obj.y * s, 3, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

/** Desenha o gizmo de uma zona (região nomeada). `s` = escala. */
export function drawZoneGizmo(
  ctx: CanvasRenderingContext2D,
  zone: ZoneData,
  s: number,
  selected: boolean
): void {
  const x = zone.x * s - (zone.w * s) / 2
  const y = zone.y * s - (zone.h * s) / 2
  ctx.fillStyle = 'rgba(88,166,255,0.12)'
  ctx.fillRect(x, y, zone.w * s, zone.h * s)
  ctx.strokeStyle = selected ? '#3ecb77' : '#58a6ff'
  ctx.lineWidth = selected ? 2 : 1
  ctx.setLineDash([4, 3])
  ctx.strokeRect(x, y, zone.w * s, zone.h * s)
  ctx.setLineDash([])
  ctx.fillStyle = '#58a6ff'
  ctx.font = `${Math.max(9, 12 * s)}px ${ctx.font.split(' ').slice(-1)[0]}`
  ctx.textBaseline = 'top'
  ctx.fillText(zone.name, x + 2, y + 2)
}

/** Desenha o gizmo de um spawn (marcador + nome). `s` = escala. */
export function drawSpawnGizmo(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  s: number
): void {
  const cx = x * s
  const cy = y * s
  ctx.fillStyle = '#3ecb77'
  ctx.beginPath()
  ctx.arc(cx, cy, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#3ecb77'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(cx, cy, 8, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#3ecb77'
  ctx.font = `10px ${ctx.font.split(' ').slice(-1)[0]}`
  ctx.fillText(name, cx + 10, cy - 4)
}

export interface MapSurfaceInput {
  doc: MapData
  spawns?: Record<string, [number, number]>
  selectedObject?: string | null
  selectedZone?: string | null
  categories: Record<string, string>
}

/** Renderiza o mapa inteiro num canvas no tamanho mundo × escala. */
export function renderMapSurface(
  input: MapSurfaceInput,
  worldW: number,
  worldH: number,
  s: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(worldW * s))
  canvas.height = Math.max(1, Math.ceil(worldH * s))
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  drawWorldBackground(ctx, canvas.width, canvas.height, input.doc.background)

  // camadas em ordem de z crescente
  const ordered = [...input.doc.layers].sort((a, b) => a.z - b.z)
  for (let i = 0; i < input.doc.layers.length; i++) {
    const layerIndex = input.doc.layers.indexOf(ordered[i]!)
    drawLayerTiles(ctx, input.doc, layerIndex, s)
  }

  for (const obj of input.doc.objects) {
    drawObjectGizmo(ctx, obj, input.categories[obj.type], s, obj.id === input.selectedObject)
  }
  for (const zone of input.doc.zones) {
    drawZoneGizmo(ctx, zone, s, zone.id === input.selectedZone)
  }
  const spawns = input.spawns ?? input.doc.spawns ?? {}
  for (const [name, pos] of Object.entries(spawns)) {
    drawSpawnGizmo(ctx, name, pos[0], pos[1], s)
  }
  return canvas
}
