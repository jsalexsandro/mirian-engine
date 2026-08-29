import { History } from '../app/history.ts'
import {
  btn,
  btnIcon,
  cls,
  field,
  h,
  icon,
  numberInput,
  selectInput,
  toggle as toggleUI,
} from '../app/ui.ts'
import type { MapData, ObjectData, ZoneData } from '../../src/core/map/map-data.ts'
import {
  addLayer,
  addObject,
  addTile,
  addZone,
  cloneMap,
  layerAt,
  moveObject,
  moveZone,
  newMap,
  parseMapScript,
  removeLayer,
  removeObject,
  removeSpawn,
  removeTile,
  removeZone,
  resizeZone,
  setObjectProps,
  setObjectSize,
  setSize,
  setSpawn,
  setTile,
  setTileSize,
  setTileSprite,
  tileAt,
  tileSpriteName,
  tileSpriteOptions,
  toScript,
  type MapDoc,
} from './map-doc.ts'
import { MapView, type MapViewState } from './map-view.ts'
import { makeEditorPrefabRegistry } from './prefabs.ts'
import { buildPlaytestScene } from './map-playtest.ts'
import { createBrowserGame } from '../../src/platform/browser/create-game.ts'
import { Camera2D } from '../../src/core/camera.ts'
import { PixelSpriteSheet } from '../../src/platform/browser/pixel-sprite.ts'
import type { PixelSpriteData } from '../../src/core/sprite/sprite-data.ts'

export type MapToast = 'success' | 'danger' | 'info'

export interface MapEditorSprite {
  name: string
  sprite: PixelSpriteData
}

export interface MapEditorIO {
  onSave(content: string): void
  onDirty(dirty: boolean): void
  message(msg: string, kind?: MapToast): void
  /** Sprites do projeto (sprites/*.mirian.ts), para texturizar tiles. */
  sprites?: MapEditorSprite[]
}

type Tool = 'brush' | 'eraser' | 'pick' | 'select' | 'spawn' | 'object' | 'zone'

const TOOLS: Array<{ id: Tool; icon: string; title: string }> = [
  { id: 'select', icon: 'move', title: 'Selecionar/mover (V)' },
  { id: 'brush', icon: 'brush', title: 'Pincel de tile (B)' },
  { id: 'eraser', icon: 'eraser', title: 'Borracha de tile (E)' },
  { id: 'pick', icon: 'eyedropper', title: 'Conta-gotas de tile (I)' },
  { id: 'spawn', icon: 'flag', title: 'Definir spawn do player' },
  { id: 'object', icon: 'layers', title: 'Inserir objeto' },
  { id: 'zone', icon: 'map', title: 'Inserir zona' },
]

export function createMapEditor(data: MapData, io: MapEditorIO): HTMLElement {
  let doc: MapDoc = cloneMap(data) || newMap(data.name)
  if (!doc || Object.keys(doc.palette).length === 0) doc = newMap(data.name)
  let history = new History<MapDoc>(doc)
  history.reset(doc)

  const registry = makeEditorPrefabRegistry()

  const projectSprites = io.sprites ?? []

  let tool: Tool = 'select'
  let activeLayer = 0
  let activeTile = nextTile(doc)
  let activeObjectType = registry.all()[0]?.type ?? 'platform'
  let selectedObject: string | null = null
  let selectedZone: string | null = null
  let showGrid = false
  let dirty = false
  let playtestRunning = false
  let rafId = 0
  let lastGame: ReturnType<typeof createBrowserGame> | null = null
  let playtestCleanup: Array<() => void> = []

  function categories(): Record<string, string> {
    const out: Record<string, string> = {}
    for (const def of registry.all()) out[def.type] = def.category
    return out
  }

  function nextTileId(): number {
    for (let i = 1; i <= 999; i++) if (!(i in doc.palette)) return i
    return -1
  }

  function nextId(prefix: string): string {
    let n = 1
    const taken = new Set<string>([...doc.objects.map((o) => o.id), ...doc.zones.map((z) => z.id)])
    let id = `${prefix}${n}`
    while (taken.has(id)) id = `${prefix}${++n}`
    return id
  }

  /* ---------- mutation ---------- */

  function apply(next: MapDoc | null): void {
    if (!next || next === doc) return
    history.push(next)
    doc = history.current
    markDirty()
    refresh()
  }

  function markDirty(): void {
    if (dirty) return
    dirty = true
    io.onDirty(true)
    saveBtn.textContent = 'Salvar'
    saveBtn.classList.remove('ds-btn--primary')
  }

  function save(): void {
    io.onSave(toScript(doc) + '\n')
    dirty = false
    io.onDirty(false)
    saveBtn.textContent = 'Salvo'
    saveBtn.classList.add('ds-btn--primary')
    io.message('Mapa salvo.')
  }

  function undo(): void {
    const prev = history.undo()
    if (prev === null) return
    doc = history.current
    markDirty()
    refresh()
  }

  function redo(): void {
    const next = history.redo()
    if (next === null) return
    doc = history.current
    markDirty()
    refresh()
  }

  function refresh(): void {
    view.setState(viewState())
    view.render()
    renderLayers()
    renderPalette()
    renderPaletteSprite()
    renderObjects()
    renderSpawns()
    renderMapProps()
    renderInspector()
    statusEl.textContent = `${doc.size.x}×${doc.size.y}px · ${doc.layers.length} camada${doc.layers.length === 1 ? '' : 's'}`
  }

  function viewState(): MapViewState {
    return {
      doc,
      categories: categories(),
      selectedObject,
      selectedZone,
    }
  }

  /* ---------- view handlers ---------- */

  const handlers = {
    onClick(c: { wx: number; wy: number; col: number; row: number; objectId: string | null; zoneId: string | null }): void {
      if (tool === 'select') {
        if (c.objectId && c.objectId !== selectedObject) {
          selectedObject = c.objectId
          selectedZone = null
          refresh()
          return
        }
        if (c.zoneId && c.zoneId !== selectedZone) {
          selectedZone = c.zoneId
          selectedObject = null
          refresh()
          return
        }
        if (!c.objectId && !c.zoneId) {
          selectedObject = null
          selectedZone = null
          refresh()
        }
        return
      }
      if (tool === 'brush') {
        const layer = layerAt(doc, activeLayer)
        if (!layer) return
        if (c.col < 0 || c.row < 0 || c.col >= layer.cols || c.row >= layer.rows) return
        if (tileAt(doc, activeLayer, c.col, c.row) !== activeTile) {
          apply(setTile(doc, activeLayer, c.col, c.row, activeTile))
        }
        return
      }
      if (tool === 'eraser') {
        if (tileAt(doc, activeLayer, c.col, c.row) !== 0) {
          apply(setTile(doc, activeLayer, c.col, c.row, 0))
        }
        return
      }
      if (tool === 'pick') {
        const t = tileAt(doc, activeLayer, c.col, c.row)
        if (t > 0 && t in doc.palette) activeTile = t
        tool = 'brush'
        renderToolbar()
        refresh()
        return
      }
      if (tool === 'spawn') {
        apply(setSpawn(doc, 'player', Math.round(c.wx), Math.round(c.wy)))
        return
      }
      if (tool === 'object') {
        const obj: ObjectData = {
          id: nextId('obj'),
          type: activeObjectType,
          x: Math.round(c.wx),
          y: Math.round(c.wy),
        }
        apply(addObject(doc, obj))
        return
      }
      if (tool === 'zone') {
        const zone: ZoneData = {
          id: nextId('zone'),
          name: `zona${doc.zones.length + 1}`,
          x: Math.round(c.wx),
          y: Math.round(c.wy),
          w: 120,
          h: 80,
        }
        apply(addZone(doc, zone))
        return
      }
    },
    onDragObject(id: string, x: number, y: number): void {
      if (tool !== 'select') return
      apply(moveObject(doc, id, Math.round(x), Math.round(y)))
    },
  }

  const view = new MapView(viewState(), handlers)

  /* ---------- refs ---------- */

  const editHolder = h('div', { class: 'map-stage__wrap' })
  editHolder.appendChild(view.canvas)

  const saveBtn = btn({ icon: 'save', variant: 'primary', compact: true, label: 'Salvar', onclick: save })
  const statusEl = h('span', { class: 'map-status', text: '' })
  const playBtn = btnIcon('run', { title: 'Playtest (T)', onclick: togglePlaytest })
  const layersEl = h('div', { class: 'map-layers' })
  const paletteEl = h('div', { class: 'map-palette__grid' })
  const paletteSpriteEl = h('div', { class: 'map-palette__sprite' })
  const objectsEl = h('div', { class: 'map-objects' })
  const spawnsEl = h('div', { class: 'map-spawns' })
  const inspectorEl = h('div', { class: 'map-inspector' })
  const mapPropsEl = h('div', { class: 'map-props' })
  const gridToggle = toggleUI({
    label: 'Grade',
    checked: showGrid,
    title: 'Mostrar grade',
    onchange: (v) => {
      showGrid = v
      view.render()
    },
  })

  /* ---------- playtest ---------- */

  function togglePlaytest(): void {
    if (playtestRunning) stopPlaytest()
    else startPlaytest()
  }

  function startPlaytest(): void {
    playtestRunning = true
    playBtn.replaceChildren(icon('stop', 16))
    playBtn.title = 'Parar playtest (T)'
    const wrap = h('div', { class: 'map-playtest' })
    const canvas = h('canvas', { class: 'map-playtest__canvas' }) as HTMLCanvasElement
    // viewport segue a área disponível (não o tamanho do mundo), então mapas
    // grandes (mundo aberto) funcionam com a câmera acompanhando o player
    const vw = Math.max(320, Math.min(1280, Math.round(stageWrap.clientWidth || 800)))
    const vh = Math.max(180, Math.min(720, Math.round(stageWrap.clientHeight || 450)))
    canvas.width = vw
    canvas.height = vh
    wrap.appendChild(canvas)
    stageWrap.replaceChildren(wrap)

    const game = createBrowserGame(canvas, { assets: null })
    lastGame = game
    const camera = new Camera2D(vw, vh)
    // canvas de rascunho para as sheets (o PixelSpriteSheet usa o contexto do
    // canvas passado como scratch de draw — não pode ser o canvas do jogo)
    const sheetCanvas = document.createElement('canvas')
    const scene = buildPlaytestScene(doc, {
      camera,
      spriteSheet: doc.sprites && Object.keys(doc.sprites).length > 0
        ? (sprite) => new PixelSpriteSheet(sprite, sheetCanvas)
        : null,
    })
    game.loadScene(scene)
    const r = game.renderer
    if (r && 'resize' in r) {
      ;(r as { resize(c: number, h: number, dpr: number): void }).resize(vw, vh, 1)
    }
    const step = (): void => {
      if (!playtestRunning) return
      game.step()
      rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
  }

  function stopPlaytest(): void {
    playtestRunning = false
    cancelAnimationFrame(rafId)
    lastGame?.unloadScene?.()
    lastGame = null
    playBtn.replaceChildren(icon('run', 16))
    playBtn.title = 'Playtest (T)'
    // restaura o stage de edição
    stageWrap.replaceChildren(editHolder)
    requestAnimationFrame(() => view.fit())
  }

  /* ---------- renders ---------- */

  const toolbarBtns: HTMLButtonElement[] = []

  function renderToolbar(): void {
    for (const b of toolbarBtns) b.classList.toggle('map-tool--active', b.dataset.tool === tool)
  }

  function renderLayers(): void {
    layersEl.replaceChildren()
    doc.layers.forEach((layer, i) => {
      layersEl.appendChild(
        h(
          'button',
          {
            class: cls('map-layer', i === activeLayer && 'map-layer--active'),
            type: 'button',
            onclick: () => {
              activeLayer = i
              renderLayers()
              statusEl.textContent = `Camada ${i}: ${layer.name}`
            },
          },
          h('span', { class: 'map-layer__name', text: layer.name }),
          h('span', { class: 'map-layer__z', text: `z${layer.z}` })
        )
      )
    })
  }

  function renderPalette(): void {
    paletteEl.replaceChildren()
    for (const [idxStr, def] of Object.entries(doc.palette)) {
      const idx = Number(idxStr)
      const swatch = h(
        'button',
        {
          class: cls('map-swatch', idx === activeTile && 'map-swatch--active'),
          type: 'button',
          style: `--map-swatch: ${def.color}`,
          title: `Tile ${idx} — ${def.color}${def.solid ? ' · sólido' : ''}`,
          onclick: () => {
            activeTile = idx
            renderPalette()
          },
        },
        h('span', { class: 'map-swatch__idx', text: String(idx) })
      )
      paletteEl.appendChild(swatch)
    }
  }

  function renderPaletteSprite(): void {
    const current = tileSpriteName(doc, activeTile)
    const options = tileSpriteOptions(doc, projectSprites)
    const sel = selectInput({
      options: [
        { value: '', label: 'Nenhum (cor sólida)' },
        ...options.map((o) => ({ value: o.name, label: o.embedded ? `${o.name} (embutido)` : o.name })),
      ],
      value: current ?? '',
      onchange: (e) => {
        const name = (e.target as HTMLSelectElement).value
        const found = options.find((o) => o.name === name)
        apply(setTileSprite(doc, activeTile, name ? name : null, found ? found.sprite : null))
      },
    })
    paletteSpriteEl.replaceChildren(field({ label: 'Sprite do tile', control: sel }))
  }

  function renderObjects(): void {
    objectsEl.replaceChildren()
    for (const def of registry.all()) {
      objectsEl.appendChild(
        h(
          'button',
          {
            class: cls('map-object', def.type === activeObjectType && 'map-object--active'),
            type: 'button',
            title: def.label ?? def.type,
            onclick: () => {
              activeObjectType = def.type
              tool = 'object'
              renderToolbar()
              renderObjects()
            },
          },
          icon(def.icon ?? 'layers', 13),
          h('span', { text: def.label ?? def.type })
        )
      )
    }
  }

  function renderSpawns(): void {
    spawnsEl.replaceChildren()
    const spawns = doc.spawns ?? {}
    if (Object.keys(spawns).length === 0) {
      spawnsEl.appendChild(h('div', { class: 'map-empty', text: 'Sem spawns — use a ferramenta Spawn.' }))
      return
    }
    for (const [name, pos] of Object.entries(spawns)) {
      spawnsEl.appendChild(
        h(
          'div',
          { class: 'map-spawn' },
          h('span', { class: 'map-spawn__name', text: name }),
          h('span', { class: 'map-spawn__pos', text: `${Math.round(pos[0])},${Math.round(pos[1])}` }),
          btnIcon('trash', {
            title: 'Remover spawn',
            onclick: () => apply(removeSpawn(doc, name)),
          })
        )
      )
    }
  }

  function renderMapProps(): void {
    mapPropsEl.replaceChildren(
      h(
        'div',
        { class: 'map-props__dims' },
        field({
          label: 'Largura (px)',
          control: numberInput({
            value: Math.round(doc.size.x),
            min: 1,
            onchange: (e) => apply(setSize(doc, Number((e.target as HTMLInputElement).value), doc.size.y)),
          }),
        }),
        field({
          label: 'Altura (px)',
          control: numberInput({
            value: Math.round(doc.size.y),
            min: 1,
            onchange: (e) => apply(setSize(doc, doc.size.x, Number((e.target as HTMLInputElement).value))),
          }),
        })
      ),
      field({
        label: 'Tamanho do tile (px)',
        control: numberInput({
          value: doc.tileSize ?? 40,
          min: 1,
          onchange: (e) => apply(setTileSize(doc, Number((e.target as HTMLInputElement).value) || 40)),
        }),
        hint: 'O size (px) define a área do mundo; o tileSize a grade por célula.',
      })
    )
  }

  function renderInspector(): void {
    inspectorEl.replaceChildren()
    if (selectedObject) {
      const obj = doc.objects.find((o) => o.id === selectedObject)
      if (obj) renderObjectInspector(obj)
      return
    }
    if (selectedZone) {
      const zone = doc.zones.find((z) => z.id === selectedZone)
      if (zone) renderZoneInspector(zone)
      return
    }
    inspectorEl.appendChild(h('div', { class: 'map-empty', text: 'Selecione um objeto ou zona (ferramenta Selecionar).' }))
  }

  function renderObjectInspector(obj: ObjectData): void {
    const xInput = numberInput({
      value: Math.round(obj.x),
      onchange: (e) => apply(moveObject(doc, obj.id, Number((e.target as HTMLInputElement).value), obj.y)),
    })
    const yInput = numberInput({
      value: Math.round(obj.y),
      onchange: (e) => apply(moveObject(doc, obj.id, obj.x, Number((e.target as HTMLInputElement).value))),
    })
    const wInput = numberInput({
      value: Math.round(obj.w ?? 48),
      min: 1,
      onchange: (e) => apply(setObjectSize(doc, obj.id, Number((e.target as HTMLInputElement).value), obj.h ?? 48)),
    })
    const hInput = numberInput({
      value: Math.round(obj.h ?? 48),
      min: 1,
      onchange: (e) => apply(setObjectSize(doc, obj.id, obj.w ?? 48, Number((e.target as HTMLInputElement).value))),
    })
    const def = registry.get(obj.type)
    const propsFields: HTMLElement[] = []
    if (def?.props) {
      for (const p of def.props) {
        const value = obj.props?.[p.key]
        if (p.type === 'boolean') {
          propsFields.push(
            toggleUI({
              label: p.label ?? p.key,
              checked: value === true,
              onchange: (v) => apply(setObjectProps(doc, obj.id, { ...(obj.props ?? {}), [p.key]: v })),
            })
          )
        } else if (p.type === 'number') {
          propsFields.push(
            field({
              label: p.label ?? p.key,
              control: numberInput({
                value: typeof value === 'number' ? value : (p.default as number) ?? 0,
                min: p.min,
                max: p.max,
                onchange: (e) =>
                  apply(setObjectProps(doc, obj.id, { ...(obj.props ?? {}), [p.key]: Number((e.target as HTMLInputElement).value) })),
              }),
            })
          )
        } else if (p.type === 'string') {
          propsFields.push(
            field({
              label: p.label ?? p.key,
              control: h('input', {
                class: 'ds-input',
                value: typeof value === 'string' ? value : (p.default as string) ?? '',
                onchange: (e) =>
                  apply(setObjectProps(doc, obj.id, { ...(obj.props ?? {}), [p.key]: (e.target as HTMLInputElement).value })),
              }),
            })
          )
        }
      }
    }
    inspectorEl.append(
      h('div', { class: 'map-inspector__title' }, h('b', { text: obj.type }), h('span', { class: 'map-inspector__id', text: obj.id })),
      h('div', { class: 'map-inspector__dims' }, field({ label: 'x', control: xInput }), field({ label: 'y', control: yInput })),
      h('div', { class: 'map-inspector__dims' }, field({ label: 'w', control: wInput }), field({ label: 'h', control: hInput })),
      ...propsFields,
      h('div', { class: 'map-inspector__actions' }, btn({ variant: 'danger', compact: true, icon: 'trash', label: 'Excluir', onclick: () => {
        try {
          apply(removeObject(doc, obj.id))
          selectedObject = null
        } catch (err) {
          io.message(err instanceof Error ? err.message : 'Não deu para excluir.', 'danger')
        }
      } }))
    )
  }

  function renderZoneInspector(zone: ZoneData): void {
    const nameInput = h('input', {
      class: 'ds-input',
      value: zone.name,
      onchange: (e) => {
        const next = cloneMap(doc)
        const z = next.zones.find((zz) => zz.id === zone.id)
        if (z) z.name = (e.target as HTMLInputElement).value || z.name
        apply(next)
      },
    })
    const xInput = numberInput({ value: Math.round(zone.x), onchange: (e) => apply(moveZone(doc, zone.id, Number((e.target as HTMLInputElement).value), zone.y)) })
    const yInput = numberInput({ value: Math.round(zone.y), onchange: (e) => apply(moveZone(doc, zone.id, zone.x, Number((e.target as HTMLInputElement).value))) })
    const wInput = numberInput({ value: Math.round(zone.w), min: 1, onchange: (e) => apply(resizeZone(doc, zone.id, Number((e.target as HTMLInputElement).value), zone.h)) })
    const hInput = numberInput({ value: Math.round(zone.h), min: 1, onchange: (e) => apply(resizeZone(doc, zone.id, zone.w, Number((e.target as HTMLInputElement).value))) })
    inspectorEl.append(
      h('div', { class: 'map-inspector__title' }, h('b', { text: 'Zona' }), h('span', { class: 'map-inspector__id', text: zone.id })),
      field({ label: 'Nome', control: nameInput }),
      h('div', { class: 'map-inspector__dims' }, field({ label: 'x', control: xInput }), field({ label: 'y', control: yInput })),
      h('div', { class: 'map-inspector__dims' }, field({ label: 'w', control: wInput }), field({ label: 'h', control: hInput })),
      h('div', { class: 'map-inspector__actions' }, btn({ variant: 'danger', compact: true, icon: 'trash', label: 'Excluir', onclick: () => {
        try {
          apply(removeZone(doc, zone.id))
          selectedZone = null
        } catch (err) {
          io.message(err instanceof Error ? err.message : 'Não deu para excluir.', 'danger')
        }
      } }))
    )
  }

  /* ---------- panels ---------- */

  const toolPanel = h(
    'aside',
    { class: 'ds-panel map-tools' },
    h('div', { class: 'ds-panel__head' }, h('span', { class: 'ds-panel__title' }, icon('brush', 13), h('span', { text: 'Ferramentas' }))),
    h(
      'div',
      { class: 'ds-panel__body map-tools__body' },
      ...TOOLS.map((t) => {
        const b = btnIcon(t.icon, { title: t.title, class: 'map-tool', onclick: () => { tool = t.id; renderToolbar() } })
        b.dataset.tool = t.id
        toolbarBtns.push(b)
        return b
      }),
      h('hr', { class: 'map-tools__sep' }),
      btnIcon('undo', { title: 'Desfazer (Ctrl+Z)', class: 'map-tool', onclick: undo }),
      btnIcon('redo', { title: 'Refazer (Ctrl+Y)', class: 'map-tool', onclick: redo }),
      h('hr', { class: 'map-tools__sep' }),
      gridToggle
    )
  )

  const layerPanel = h(
    'aside',
    { class: 'ds-panel map-layers-panel' },
    h(
      'div',
      { class: 'ds-panel__head' },
      h('span', { class: 'ds-panel__title' }, icon('layers', 13), h('span', { text: 'Camadas' })),
      h(
        'span',
        { class: 'ds-panel__actions' },
        btnIcon('plus', { title: 'Adicionar camada', onclick: () => apply(addLayer(doc, `layer${doc.layers.length}`)) }),
        btnIcon('trash', { title: 'Excluir camada ativa', onclick: () => {
          try { apply(removeLayer(doc, activeLayer)) ; if (activeLayer >= doc.layers.length) activeLayer = doc.layers.length - 1 }
          catch (err) { io.message(err instanceof Error ? err.message : 'Não deu.', 'danger') }
        } })
      )
    ),
    h('div', { class: 'ds-panel__body' }, layersEl)
  )

  const palettePanel = h(
    'aside',
    { class: 'ds-panel map-palette' },
    h(
      'div',
      { class: 'ds-panel__head' },
      h('span', { class: 'ds-panel__title' }, icon('brush', 13), h('span', { text: 'Tiles' })),
      h(
        'span',
        { class: 'ds-panel__actions' },
        btnIcon('plus', { title: 'Adicionar tile', onclick: () => { const id = nextTileId(); if (id < 0) { io.message('Palette lotada.', 'info'); return } apply(addTile(doc)); activeTile = id } }),
        btnIcon('trash', { title: 'Excluir tile ativo', onclick: () => {
          try { apply(removeTile(doc, activeTile)); activeTile = nextTile(doc) } catch (err) { io.message(err instanceof Error ? err.message : 'Não deu.', 'danger') }
        } })
      )
    ),
    h('div', { class: 'ds-panel__body' }, paletteSpriteEl, paletteEl)
  )

  const objectPanel = h(
    'aside',
    { class: 'ds-panel map-objects-panel' },
    h('div', { class: 'ds-panel__head' }, h('span', { class: 'ds-panel__title' }, icon('layers', 13), h('span', { text: 'Objetos' }))),
    h('div', { class: 'ds-panel__body' }, objectsEl)
  )

  const spawnPanel = h(
    'aside',
    { class: 'ds-panel map-spawns-panel' },
    h('div', { class: 'ds-panel__head' }, h('span', { class: 'ds-panel__title' }, icon('flag', 13), h('span', { text: 'Spawns' }))),
    h('div', { class: 'ds-panel__body' }, spawnsEl)
  )

  const mapPropsPanel = h(
    'aside',
    { class: 'ds-panel map-props-panel' },
    h('div', { class: 'ds-panel__head' }, h('span', { class: 'ds-panel__title' }, icon('grid', 13), h('span', { text: 'Mapa' }))),
    h('div', { class: 'ds-panel__body' }, mapPropsEl)
  )

  const inspectorPanel = h(
    'aside',
    { class: 'ds-panel map-inspector-panel' },
    h('div', { class: 'ds-panel__head' }, h('span', { class: 'ds-panel__title' }, icon('info', 13), h('span', { text: 'Inspetor' }))),
    h('div', { class: 'ds-panel__body' }, inspectorEl)
  )

  const stageWrap = h('div', { class: 'map-stage__wrap' })
  stageWrap.appendChild(editHolder)

  const stage = h(
    'section',
    { class: 'ds-panel map-stage' },
    h(
      'div',
      { class: 'ds-panel__head map-stage__head' },
      h('span', { class: 'ds-panel__title' }, icon('map', 13), h('span', { text: doc.name })),
      h(
        'span',
        { class: 'ds-panel__actions' },
        playBtn,
        statusEl,
        saveBtn
      )
    ),
    h('div', { class: 'map-stage__body' }, stageWrap)
  )

  const root = h(
    'div',
    {
      class: 'map-editor',
      tabindex: '0',
      onkeydown: (e) => {
        const mod = e.ctrlKey || e.metaKey
        if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); save() }
        else if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo() }
        else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
        else if (e.key.toLowerCase() === 't') togglePlaytest()
        else if (e.key.toLowerCase() === 'b' && !mod) { tool = 'brush'; renderToolbar() }
        else if (e.key.toLowerCase() === 'e' && !mod) { tool = 'eraser'; renderToolbar() }
        else if (e.key.toLowerCase() === 'i' && !mod) { tool = 'pick'; renderToolbar() }
        else if (e.key.toLowerCase() === 'v' && !mod) { tool = 'select'; renderToolbar() }
      },
    },
    h(
      'div',
      { class: 'map-editor__grid' },
      toolPanel,
      h(
        'div',
        { class: 'map-editor__mid' },
        layerPanel,
        palettePanel,
        objectPanel,
        spawnPanel,
        mapPropsPanel
      ),
      stage,
      inspectorPanel
    )
  )

  renderToolbar()
  refresh()

  setTimeout(() => view.fit(), 0)
  window.addEventListener('resize', () => view.render())

  return root
}

/** Próximo índice de tile existente na palette (para o pincel ativo inicial). */
function nextTile(doc: MapDoc): number {
  const keys = Object.keys(doc.palette).map(Number).sort((a, b) => a - b)
  return keys[0] ?? 1
}

// reexporto para clareza de uso no workspace (evita import circular)
export { parseMapScript }
export type { MapDoc }
export { cloneMap }
