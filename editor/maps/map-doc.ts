import {
  assertValidMap,
  type MapData,
  type ObjectData,
  type PropValue,
  type Props,
  type Spawns,
  type TileDef,
  type TilePalette,
  type ZoneData,
} from '../../src/core/map/map-data.ts'
import { MapSerializer } from '../../src/core/map/map-serializer.ts'
import type { PixelSpriteData } from '../../src/core/sprite/sprite-data.ts'

export type MapDoc = MapData

function cloneLayer(l: MapData['layers'][number]): MapData['layers'][number] {
  return { name: l.name, z: l.z, cols: l.cols, rows: l.rows, data: [...l.data] }
}

function cloneObject(o: ObjectData): ObjectData {
  const c: ObjectData = { id: o.id, type: o.type, x: o.x, y: o.y }
  if (o.w !== undefined) c.w = o.w
  if (o.h !== undefined) c.h = o.h
  if (o.props) c.props = cloneProps(o.props)
  return c
}

function cloneZone(z: ZoneData): ZoneData {
  const c: ZoneData = { id: z.id, name: z.name, x: z.x, y: z.y, w: z.w, h: z.h }
  if (z.props) c.props = cloneProps(z.props)
  return c
}

function cloneValue(v: PropValue): PropValue {
  if (v === null || typeof v !== 'object') return v
  if (Array.isArray(v)) return v.map(cloneValue)
  const out: { [key: string]: PropValue } = {}
  for (const [k, val] of Object.entries(v as Record<string, PropValue>)) out[k] = cloneValue(val)
  return out
}

function cloneProps(p: Props): Props {
  const out: Props = {}
  for (const [k, v] of Object.entries(p)) out[k] = cloneValue(v)
  return out
}

/** Clone profundo de um `PixelSpriteData` (seguro p/ embutir no mapa). */
function cloneSpriteData(s: PixelSpriteData): PixelSpriteData {
  const palette: PixelSpriteData['palette'] = {}
  for (const [k, v] of Object.entries(s.palette)) palette[k] = v
  const out: PixelSpriteData = {
    version: s.version,
    name: s.name,
    palette,
    frames: s.frames.map((f) => ({ rows: [...f.rows] })),
  }
  if (s.animations) {
    const anims: PixelSpriteData['animations'] = {}
    for (const [k, v] of Object.entries(s.animations)) {
      anims[k] = { frames: [...v.frames], ...(v.fps !== undefined && { fps: v.fps }), ...(v.loop !== undefined && { loop: v.loop }) }
    }
    out.animations = anims
  }
  return out
}

/** Clone profundo da coleção `MapData.sprites`. */
function cloneSprites(sprites: Record<string, PixelSpriteData>): Record<string, PixelSpriteData> {
  const out: Record<string, PixelSpriteData> = {}
  for (const [k, v] of Object.entries(sprites)) out[k] = cloneSpriteData(v)
  return out
}

/** Clone profundo seguro do doc (imutabilidade). */
export function cloneMap(map: MapDoc): MapDoc {
  const palette: MapData['palette'] = {}
  for (const [k, v] of Object.entries(map.palette)) palette[Number(k)] = { ...v }
  const c: MapDoc = {
    version: map.version,
    name: map.name,
    size: { x: map.size.x, y: map.size.y },
    background: map.background,
    palette,
    layers: map.layers.map(cloneLayer),
    objects: map.objects.map(cloneObject),
    zones: map.zones.map(cloneZone),
  }
  if (map.tileSize !== undefined) c.tileSize = map.tileSize
  if (map.spawns) c.spawns = { ...map.spawns } as Spawns
  if (map.sprites) c.sprites = cloneSprites(map.sprites)
  return c
}

/** Mapa placeholder válido (grade de tiles padrão + 1 tile da palette). */
export function newMap(name: string, cols = 16, rows = 9, tileSize = 40): MapDoc {
  return {
    version: 1,
    name,
    size: { x: cols * tileSize, y: rows * tileSize },
    background: '#151a25',
    tileSize,
    palette: { 1: { color: '#4a5a78', solid: true } },
    layers: [
      {
        name: 'world',
        z: 0,
        cols,
        rows,
        data: new Array<number>(cols * rows).fill(0),
      },
    ],
    objects: [],
    zones: [],
  }
}

export function layerCount(map: MapDoc): number {
  return map.layers.length
}

export function layerAt(map: MapDoc, index: number): MapData['layers'][number] | null {
  return map.layers[index] ?? null
}

export function tileAt(map: MapDoc, layerIndex: number, col: number, row: number): number {
  const layer = map.layers[layerIndex]
  if (!layer) return 0
  if (col < 0 || row < 0 || col >= layer.cols || row >= layer.rows) return 0
  return layer.data[row * layer.cols + col] ?? 0
}

/** Define (ou apaga, tileId=0) uma célula. Produz novo doc. */
export function setTile(map: MapDoc, layerIndex: number, col: number, row: number, tileId: number): MapDoc {
  const layer = map.layers[layerIndex]
  if (!layer) throw new Error(`Camada ${layerIndex} não existe.`)
  if (tileId !== 0 && !(tileId in map.palette)) {
    throw new Error(`Tile "${tileId}" não está na palette.`)
  }
  if (col < 0 || row < 0 || col >= layer.cols || row >= layer.rows) {
    throw new Error('Coordenada fora da camada.')
  }
  const data = [...layer.data]
  const i = row * layer.cols + col
  if (data[i] === tileId) return map
  data[i] = tileId
  const layers = map.layers.map((l, idx) => (idx === layerIndex ? { ...cloneLayer(l), data } : cloneLayer(l)))
  return { ...cloneMap(map), layers }
}

export function setLayer(
  map: MapDoc,
  layerIndex: number,
  opts: Partial<Pick<MapData['layers'][number], 'name' | 'z' | 'cols' | 'rows'>>
): MapDoc {
  const layer = map.layers[layerIndex]
  if (!layer) throw new Error(`Camada ${layerIndex} não existe.`)
  const next = cloneLayer(layer)
  if (opts.name !== undefined) next.name = opts.name
  if (opts.z !== undefined) next.z = opts.z
  if (opts.cols !== undefined || opts.rows !== undefined) {
    const cols = opts.cols ?? next.cols
    const rows = opts.rows ?? next.rows
    if (cols <= 0 || rows <= 0) throw new Error('Dimensões da camada precisam ser > 0.')
    const data = new Array<number>(cols * rows).fill(0)
    for (let r = 0; r < Math.min(rows, layer.rows); r++) {
      for (let c = 0; c < Math.min(cols, layer.cols); c++) {
        data[r * cols + c] = layer.data[r * layer.cols + c] ?? 0
      }
    }
    next.cols = cols
    next.rows = rows
    next.data = data
  }
  const layers = map.layers.map((l, idx) => (idx === layerIndex ? next : cloneLayer(l)))
  return { ...cloneMap(map), layers }
}

export function addLayer(map: MapDoc, name: string, z = 0, cols?: number, rows?: number): MapDoc {
  const layer = map.layers[0]
  const c = cols ?? layer?.cols ?? 16
  const r = rows ?? layer?.rows ?? 9
  const data = new Array<number>(c * r).fill(0)
  return { ...cloneMap(map), layers: [...map.layers.map(cloneLayer), { name: name || `layer${map.layers.length}`, z, cols: c, rows: r, data }] }
}

export function removeLayer(map: MapDoc, layerIndex: number): MapDoc {
  if (map.layers.length <= 1) throw new Error('Um mapa precisa de ao menos 1 camada.')
  if (!map.layers[layerIndex]) throw new Error(`Camada ${layerIndex} não existe.`)
  const layers = map.layers.filter((_, i) => i !== layerIndex).map(cloneLayer)
  return { ...cloneMap(map), layers }
}

function objectById(map: MapDoc, id: string): ObjectData | undefined {
  return map.objects.find((o) => o.id === id)
}

export function addObject(map: MapDoc, obj: ObjectData): MapDoc {
  if (!obj.id) throw new Error('Objeto precisa de um id.')
  if (objectById(map, obj.id)) throw new Error(`Objeto "${obj.id}" já existe.`)
  return { ...cloneMap(map), objects: [...map.objects.map(cloneObject), cloneObject(obj)] }
}

export function moveObject(map: MapDoc, id: string, x: number, y: number): MapDoc {
  const obj = objectById(map, id)
  if (!obj) throw new Error(`Objeto "${id}" não existe.`)
  const objects = map.objects.map((o) => (o.id === id ? { ...cloneObject(o), x, y } : cloneObject(o)))
  return { ...cloneMap(map), objects }
}

export function setObjectSize(map: MapDoc, id: string, w: number, h: number): MapDoc {
  const obj = objectById(map, id)
  if (!obj) throw new Error(`Objeto "${id}" não existe.`)
  const objects = map.objects.map((o) => {
    if (o.id !== id) return cloneObject(o)
    const c: ObjectData = { id: o.id, type: o.type, x: o.x, y: o.y }
    if (w > 0) c.w = w
    if (h > 0) c.h = h
    if (o.props) c.props = cloneProps(o.props)
    return c
  })
  return { ...cloneMap(map), objects }
}

export function setObjectProps(map: MapDoc, id: string, props: Props): MapDoc {
  const obj = objectById(map, id)
  if (!obj) throw new Error(`Objeto "${id}" não existe.`)
  const objects = map.objects.map((o) =>
    o.id === id ? { ...cloneObject(o), props: cloneProps(props) } : cloneObject(o)
  )
  return { ...cloneMap(map), objects }
}

export function removeObject(map: MapDoc, id: string): MapDoc {
  if (!objectById(map, id)) throw new Error(`Objeto "${id}" não existe.`)
  const objects = map.objects.filter((o) => o.id !== id).map(cloneObject)
  return { ...cloneMap(map), objects }
}

function zoneById(map: MapDoc, id: string): ZoneData | undefined {
  return map.zones.find((z) => z.id === id)
}

export function addZone(map: MapDoc, zone: ZoneData): MapDoc {
  if (!zone.id) throw new Error('Zona precisa de um id.')
  if (zoneById(map, zone.id)) throw new Error(`Zona "${zone.id}" já existe.`)
  return { ...cloneMap(map), zones: [...map.zones.map(cloneZone), cloneZone(zone)] }
}

export function moveZone(map: MapDoc, id: string, x: number, y: number): MapDoc {
  const zone = zoneById(map, id)
  if (!zone) throw new Error(`Zona "${id}" não existe.`)
  const zones = map.zones.map((z) => (z.id === id ? { ...cloneZone(z), x, y } : cloneZone(z)))
  return { ...cloneMap(map), zones }
}

export function resizeZone(map: MapDoc, id: string, w: number, h: number): MapDoc {
  const zone = zoneById(map, id)
  if (!zone) throw new Error(`Zona "${id}" não existe.`)
  const zones = map.zones.map((z) =>
    z.id === id ? { ...cloneZone(z), w: w > 0 ? w : z.w, h: h > 0 ? h : z.h } : cloneZone(z)
  )
  return { ...cloneMap(map), zones }
}

export function removeZone(map: MapDoc, id: string): MapDoc {
  if (!zoneById(map, id)) throw new Error(`Zona "${id}" não existe.`)
  const zones = map.zones.filter((z) => z.id !== id).map(cloneZone)
  return { ...cloneMap(map), zones }
}

function cloneSpawns(s: Spawns): Spawns {
  const out: Spawns = {}
  for (const [k, v] of Object.entries(s)) out[k] = [v?.[0] ?? 0, v?.[1] ?? 0]
  return out
}

export function setSpawn(map: MapDoc, name: string, x: number, y: number): MapDoc {
  const spawns = cloneSpawns(map.spawns ?? {})
  spawns[name] = [x, y]
  return { ...cloneMap(map), spawns }
}

export function removeSpawn(map: MapDoc, name: string): MapDoc {
  if (!map.spawns || !(name in map.spawns)) return map
  const spawns = cloneSpawns(map.spawns)
  delete spawns[name]
  const c = cloneMap(map)
  if (Object.keys(spawns).length > 0) c.spawns = spawns
  else delete c.spawns
  return c
}

export function setSize(map: MapDoc, x: number, y: number): MapDoc {
  if (x <= 0 || y <= 0) throw new Error('size precisa ser > 0.')
  return { ...cloneMap(map), size: { x, y } }
}

export function setBackground(map: MapDoc, background: string): MapDoc {
  if (typeof background !== 'string' || !background.startsWith('#')) {
    throw new Error('background precisa ser uma cor hex.')
  }
  return { ...cloneMap(map), background }
}

export function setTileSize(map: MapDoc, tileSize: number): MapDoc {
  if (!Number.isFinite(tileSize) || tileSize <= 0) throw new Error('tileSize precisa ser > 0.')
  return { ...cloneMap(map), tileSize }
}

export function setTileDef(map: MapDoc, index: number, def: TileDef): MapDoc {
  if (index <= 0) throw new Error('Índice de tile precisa ser > 0.')
  if (!def || typeof def.color !== 'string') throw new Error('TileDef precisa de color.')
  const palette = { ...map.palette }
  palette[index] = { ...def }
  return { ...cloneMap(map), palette }
}

/**
 * Associa um sprite do projeto a um tile: grava `TileDef.sprite = spriteName`
 * e embute uma cópia do `PixelSpriteData` em `doc.sprites[spriteName]`, para o
 * mapa ficar autocontido (mesmo contrato do core: `sprites` referenciados por
 * `TileDef.sprite`). Passar `pixelData = null` remove a textura (tile vira cor).
 */
export function setTileSprite(
  map: MapDoc,
  index: number,
  spriteName: string | null,
  pixelData: PixelSpriteData | null
): MapDoc {
  if (index <= 0) throw new Error('Índice de tile precisa ser > 0.')
  if (!(index in map.palette)) throw new Error(`Tile "${index}" não existe.`)
  const palette: TilePalette = {}
  for (const [k, v] of Object.entries(map.palette)) palette[Number(k)] = { ...v }
  const def = palette[index]!
  if (spriteName && pixelData) {
    def.sprite = spriteName
  } else {
    delete def.sprite
  }
  const sprites = cloneSprites(map.sprites ?? {})
  if (spriteName && pixelData) {
    sprites[spriteName] = cloneSpriteData(pixelData)
  }
  // remove sprites que não são mais referenciados pela palette
  const used = new Set<string>()
  for (const other of Object.values(palette)) if (other.sprite) used.add(other.sprite)
  for (const k of Object.keys(sprites)) if (!used.has(k)) delete sprites[k]
  const next: MapDoc = { ...cloneMap(map), palette }
  if (Object.keys(sprites).length > 0) next.sprites = sprites
  else delete next.sprites
  return next
}

/** Nome do sprite texturizando um tile (se houver). */
export function tileSpriteName(map: MapDoc, index: number): string | null {
  return map.palette[index]?.sprite ?? null
}

export interface TileSpriteOption {
  name: string
  sprite: PixelSpriteData
  /** Já está embutido no próprio mapa (fluente apenas deste doc). */
  embedded: boolean
}

/**
 * Opções de sprite para texturizar um tile: os sprites do projeto (arquivos
 * `sprites/*.mirian.ts`) em primeiro lugar, mais os que já estão **embutidos
 * no doc** (`MapData.sprites`) — mapa autocontido não perde a textura ao ser
 * reaberto só porque o sprite não é um arquivo do projeto. Projeto vence em
 * caso de nome duplicado.
 */
export function tileSpriteOptions(
  map: MapDoc,
  projectSprites: Array<{ name: string; sprite: PixelSpriteData }>
): TileSpriteOption[] {
  const out: TileSpriteOption[] = []
  const seen = new Set<string>()
  for (const s of projectSprites) {
    out.push({ name: s.name, sprite: s.sprite, embedded: false })
    seen.add(s.name)
  }
  for (const [name, sprite] of Object.entries(map.sprites ?? {})) {
    if (!seen.has(name)) out.push({ name, sprite, embedded: true })
  }
  return out
}

export function addTile(map: MapDoc, color: string = '#4a5a78'): MapDoc {
  const index = nextTileIndex(map)
  if (index === null) throw new Error('Palette lotada.')
  return setTileDef(map, index, { color, solid: true })
}

export function removeTile(map: MapDoc, index: number): MapDoc {
  if (index <= 0) throw new Error('Índice inválido.')
  if (!(index in map.palette)) throw new Error(`Tile "${index}" não existe.`)
  if (Object.keys(map.palette).length <= 1) throw new Error('A palette precisa de ao menos um tile.')
  const palette: TilePalette = {}
  for (const [k, v] of Object.entries(map.palette)) {
    if (Number(k) !== index) palette[Number(k)] = v
  }
  // apaga os tiles removidos das camadas
  const layers = map.layers.map((l) => {
    const data = l.data.map((c) => (c === index ? 0 : c))
    return { ...cloneLayer(l), data }
  })
  // remove sprites de tiles que não são mais referenciados
  const used = new Set<string>()
  for (const def of Object.values(palette)) if (def.sprite) used.add(def.sprite)
  const sprites: Record<string, PixelSpriteData> | undefined = map.sprites
    ? cloneSprites(Object.fromEntries(Object.entries(map.sprites).filter(([k]) => used.has(k))))
    : undefined
  const next: MapDoc = { ...cloneMap(map), palette, layers }
  if (sprites && Object.keys(sprites).length > 0) next.sprites = sprites
  else delete next.sprites
  return next
}

function nextTileIndex(map: MapDoc): number | null {
  for (let i = 1; i <= 999; i++) {
    if (!(i in map.palette)) return i
  }
  return null
}

/* ---------- serialize / parse ---------- */

export function toScript(map: MapDoc, importSpecifier = 'mirian-engine'): string {
  return new MapSerializer().toScript(map, { importSpecifier })
}

/**
 * Extrai o literal `{ ... }` do `const level = { ... }` (scanning balanceado
 * de chaves, respeitando strings) — mesmo contrato do `parseSpriteScript`.
 */
function findObjectLiteral(text: string): string | null {
  const constIdx = text.indexOf('const ')
  if (constIdx === -1) return null
  const eqIdx = text.indexOf('=', constIdx + 'const '.length)
  if (eqIdx === -1) return null
  let i = eqIdx + 1
  while (i < text.length && ' \t\r\n'.includes(text[i]!)) i++
  if (text[i] !== '{') return null
  const start = i
  let depth = 0
  let quote: string | null = null
  for (; i < text.length; i++) {
    const c = text[i]!
    if (quote !== null) {
      if (c === '\\') {
        i++
        continue
      }
      if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      continue
    }
    if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) return text.slice(start, i + 1)
    }
  }
  return null
}

function objectLiteralToJson(literal: string): string {
  let out = ''
  let i = 0
  while (i < literal.length) {
    const c = literal[i]!
    if (c === '"' || c === "'") {
      const quote = c
      let end = i + 1
      while (end < literal.length) {
        if (literal[end] === '\\') end += 2
        else if (literal[end] === quote) {
          end++
          break
        } else end++
      }
      const raw = literal.slice(i, end)
      out += quote === '"' ? raw : JSON.stringify(raw.slice(1, -1))
      i = end
      continue
    }
    if (c === ',') {
      let k = i + 1
      while (k < literal.length && ' \t\r\n'.includes(literal[k]!)) k++
      if (literal[k] === '}' || literal[k] === ']') {
        i++
        continue
      }
      out += c
      i++
      continue
    }
    if (/[A-Za-z_$]/.test(c)) {
      let end = i
      while (end < literal.length && /[A-Za-z0-9_$]/.test(literal[end]!)) end++
      let j = end
      while (j < literal.length && ' \t\r\n'.includes(literal[j]!)) j++
      if (literal[j] === ':') {
        out += JSON.stringify(literal.slice(i, end))
        out += ':'
        i = j + 1
      } else {
        out += literal.slice(i, end)
        i = end
      }
      continue
    }
    out += c
    i++
  }
  return out
}

/** Abre um `.mirian.ts`: extrai o mapa e valida (round-trip do core). */
export function parseMapScript(text: string): MapDoc {
  const literal = findObjectLiteral(text)
  if (literal === null) {
    throw new Error('Não encontrei o mapa no arquivo (esperava `const … = { … }`).')
  }

  // O editor é centrado em dados: desenha tiles como cor sólida e não carrega
  // imagens de sprite. Se o parse estrito falhar (ex.: `sprites: { ground }`
  // com `import ground` externo), tentamos uma variante "dados" que remove a
  // coleção `sprites` e as referências sprite/auto da palette — mantendo o
  // mapa editável sem perder o resto da estrutura.
  const candidates: string[] = [objectLiteralToJson(literal)]
  try {
    candidates.push(sanitizeSpriteDeps(objectLiteralToJson(literal)))
  } catch {
    /* variante opcional: se já quebrou aqui, usamos só a estrita */
  }

  let lastErr = 'O objeto do mapa não é um literal de dados válido.'
  for (const json of candidates) {
    let value: unknown
    try {
      value = JSON.parse(json)
    } catch {
      continue
    }
    try {
      assertValidMap(value as MapData)
      return value as MapDoc
    } catch (err) {
      lastErr = `Mapa inválido: ${err instanceof Error ? err.message : 'dados não reconhecidos'}`
    }
  }
  throw new Error(lastErr)
}

/**
 * Variante "dados" de um mapa que referencia sprites externos (ex.:
 * `sprites: { ground }` com `import ground`): remove a coleção `sprites` e os
 * campos `"sprite"`/`"auto"` da palette, para o JSON ficar válido e editável.
 * Opera sobre o JSON já convertido (chaves com aspas) para não confundir
 * objetos aninhados com defs da palette.
 */
function sanitizeSpriteDeps(json: string): string {
  let out = json
  out = removeJsonMember(out, 'sprites')
  out = removeJsonKeys(out, ['sprite', 'auto'])
  // normaliza vírgulas remanescentes (duplas ou antes de fechamento)
  out = out.replace(/,\s*,/g, ',')
  out = out.replace(/,\s*}/g, '}')
  return out
}

/** Remove um membro `"key": <valor>` do nível superior do JSON. */
function removeJsonMember(json: string, key: string): string {
  const needle = `"${key}"`
  const idx = json.indexOf(needle)
  if (idx === -1) return json
  // confirma que é um nome de chave (antes só espaço/`{`/`,`)
  const before = json[idx - 1]
  if (before !== undefined && before !== '{' && before !== ',' && !/\s/.test(before)) {
    return json
  }
  // acha o `:` e o valor; remove valor até a vírgula de fecho (ou chave seguinte)
  let i = idx + needle.length
  while (i < json.length && /\s/.test(json[i]!)) i++
  if (json[i] !== ':') return json
  i++
  while (i < json.length && /\s/.test(json[i]!)) i++
  const end = skipJsonValue(json, i)
  return json.slice(0, idx) + json.slice(end)
}

/** Pula um valor JSON a partir de `start`; devolve o índice após ele. */
function skipJsonValue(json: string, start: number): number {
  const c = json[start]!
  if (c === '{' || c === '[') {
    let depth = 0
    let quote: string | null = null
    for (let i = start; i < json.length; i++) {
      const ch = json[i]!
      if (quote !== null) {
        if (ch === '\\') i++
        else if (ch === quote) quote = null
        continue
      }
      if (ch === '"') {
        quote = ch
        continue
      }
      if (ch === '{' || ch === '[') depth++
      else if (ch === '}' || ch === ']') {
        depth--
        if (depth === 0) return i + 1
      }
    }
    return json.length
  }
  // valor escalar: até a vírgula ou fecha
  let i = start
  while (i < json.length) {
    const ch = json[i]!
    if (ch === ',' || ch === '}' || ch === ']') break
    i++
  }
  return i
}

/** Remove os campos `"sprite": …` / `"auto": …` (sempre string) do JSON. */
function removeJsonKeys(json: string, keys: string[]): string {
  let out = json
  for (const k of keys) {
    out = out.replace(new RegExp(`,\\s*"${k}"\\s*:\\s*"[^"]*"`, 'g'), '')
    out = out.replace(new RegExp(`"${k}"\\s*:\\s*"[^"]*",?`, 'g'), '')
  }
  return out
}


