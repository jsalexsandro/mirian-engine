import { SpriteAnimator } from '../../src/index.ts'
import { History } from '../app/history.ts'
import { cls, h, colorInput, btn, btnIcon, field, icon, toggle as toggleUI } from '../app/ui.ts'
import {
  TRANSPARENT,
  addFrame,
  addPaletteChar,
  charAt,
  cloneSprite,
  defaultClip,
  docSize,
  dupFrame,
  floodFill,
  moveFrame,
  nextPaletteChar,
  normalizeHex,
  removeFrame,
  removePaletteChar,
  setPaletteColor,
  setPixel,
  toScript,
  type SpriteDoc,
} from './sprite-doc.ts'
import {
  colorInputValue,
  drawGrid,
  drawScaled,
  fitCell,
  frameSurface,
  surfaceCanvas,
} from './sprite-canvas.ts'

export type SpriteToast = 'success' | 'danger' | 'info'

export interface SpriteEditorIO {
  /** Salvar: o dono persiste o conteúdo no projeto (server + manifesto). */
  onSave(content: string): void
  /** Notifica sujeira (não salvo). */
  onDirty(dirty: boolean): void
  message(msg: string, kind?: SpriteToast): void
}

type Tool = 'brush' | 'eraser' | 'fill' | 'pick'

const ZOOMS = [1, 2, 4, 6, 8, 12, 16, 24, 32]

const TOOLS: Array<{ id: Tool; icon: string; title: string }> = [
  { id: 'brush', icon: 'brush', title: 'Pincel (B)' },
  { id: 'eraser', icon: 'eraser', title: 'Borracha (E)' },
  { id: 'fill', icon: 'move', title: 'Balde (G)' },
  { id: 'pick', icon: 'eyedropper', title: 'Conta-gotas (I)' },
]

export function createSpriteEditor(data: SpriteDoc, io: SpriteEditorIO): HTMLElement {
  let doc: SpriteDoc = defaultClip(cloneSprite(data), 12, true)
  const history = new History(doc)

  let tool: Tool = 'brush'
  let activeChar: string = Object.keys(doc.palette)[0] ?? TRANSPARENT
  let frameIdx = 0
  let cols = 0
  let rows = 0
  let cell = 8
  let showGrid = true
  let playing = false
  let dirty = false
  let fps = 12
  let loop = true
  let animator: SpriteAnimator | null = null
  let rafId = 0
  let lastTs = 0

  function measure(): void {
    const size = docSize(doc, frameIdx)
    cols = size.width
    rows = size.height
  }

  measure()

  /* ---------- refs ---------- */

  const canvas = h('canvas', { class: 'spr-canvas', role: 'img' })
  let ctx2d: CanvasRenderingContext2D | null = null

  const zoomLabel = h('span', { class: 'spr-zoom__label', text: '—' })
  const saveBtn = btn({ icon: 'save', variant: 'primary', compact: true, label: 'Salvar', onclick: save })
  const statusEl = h('span', { class: 'spr-status', text: '' })
  const thumbsEl = h('div', { class: 'spr-thumbs' })
  const paletteGrid = h('div', { class: 'spr-palette__grid' })
  const activeColorInput = colorInput({ value: '#f6c445', title: 'Cor do char ativo', oninput: onActiveColor })
  const newColorBtn = btnIcon('plus', { title: 'Adicionar cor à palette', onclick: addColor })
  const removeColorBtn = btnIcon('trash', { title: 'Remover cor ativa da palette', onclick: removeColor })
  const frameLabel = h('span', { class: 'spr-status spr-status--frame', text: '' })

  /* ---------- core ---------- */

  function apply(next: SpriteDoc | null): void {
    if (!next || next === doc) return
    const staged = defaultClip(next, fps, loop)
    history.push(staged)
    doc = history.current
    if (frameIdx >= doc.frames.length) frameIdx = Math.max(0, doc.frames.length - 1)
    if (playing) animator = new SpriteAnimator(doc)
    markDirty()
    renderDoc()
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
    io.message('Sprite salvo.');
  }

  function undo(): void {
    const prev = history.undo()
    if (prev === null) return
    doc = history.current
    if (playing) animator = new SpriteAnimator(doc)
    markDirty()
    renderDoc()
  }

  function redo(): void {
    const next = history.redo()
    if (next === null) return
    doc = history.current
    if (playing) animator = new SpriteAnimator(doc)
    markDirty()
    renderDoc()
  }

  /* ---------- canvas ---------- */

  function setCell(desired: number): void {
    const clamped = Math.max(ZOOMS[0]!, Math.min(ZOOMS[ZOOMS.length - 1]!, desired))
    let best = ZOOMS[0]!
    for (const z of ZOOMS) {
      if (Math.abs(z - clamped) < Math.abs(best - clamped)) best = z
    }
    cell = best
    renderDoc()
  }

  function zoomFit(): void {
    const wrap = canvas.parentElement
    if (!wrap) return
    const avail = wrap.clientWidth - 24
    const availH = wrap.clientHeight - 24
    const fitted = fitCell(avail, availH, cols, rows)
    if (fitted !== cell) {
      cell = fitted
      renderDoc()
    }
  }

  function drawStage(frameIndex: number): void {
    if (!ctx2d) return
    ctx2d.clearRect(0, 0, canvas.width, canvas.height)
    const surface = frameSurface(doc, frameIndex)
    drawScaled(ctx2d, surface, cols * cell, rows * cell)
    if (showGrid) drawGrid(ctx2d, cols, rows, cell)
  }

  function cellAt(ev: PointerEvent): { x: number; y: number } | null {
    const rect = canvas.getBoundingClientRect()
    const px = Math.floor((ev.clientX - rect.left) / cell)
    const py = Math.floor((ev.clientY - rect.top) / cell)
    if (px < 0 || py < 0 || px >= cols || py >= rows) return null
    return { x: px, y: py }
  }

  function paintAt(ev: PointerEvent): void {
    const at = cellAt(ev)
    if (!at) return
    if (tool === 'fill') {
      apply(floodFill(doc, frameIdx, at.x, at.y, activeChar))
      return
    }
    if (tool === 'pick') {
      pick(at.x, at.y)
      return
    }
    const target = tool === 'eraser' ? TRANSPARENT : activeChar
    if (charAt(doc, frameIdx, at.x, at.y) !== target) {
      apply(setPixel(doc, frameIdx, at.x, at.y, target))
    }
  }

  function pick(x: number, y: number): void {
    const c = charAt(doc, frameIdx, x, y)
    if (c === TRANSPARENT) {
      tool = 'eraser'
    } else {
      activeChar = c
      tool = 'brush'
    }
    renderToolbar()
    syncActiveColor()
    if (playing) stop()
    renderDoc()
  }

  /* ---------- playback ---------- */

  // O clipe a tocar no preview do stage: prioriza o `default` (que o editor
  // sincroniza com todos os frames), depois `idle`, depois o primeiro. Sem
  // isso o `SpriteAnimator` começaria no 1º clipe declarado no arquivo (ex.
  // `fall`, um frame só) e o play pareceria travado.
  function setupAnimator(): SpriteAnimator {
    const animator = new SpriteAnimator(doc)
    const anims = doc.animations ?? {}
    const keys = Object.keys(anims)
    if (anims.default) animator.play('default')
    else if (anims.idle) animator.play('idle')
    else if (keys.length > 0) animator.play(keys[0]!)
    return animator
  }

  function play(): void {
    if (playing) return
    if (doc.frames.length < 2) {
      io.message('Adicione mais de um frame para animar.', 'info')
      return
    }
    animator = setupAnimator()
    playing = true
    lastTs = 0
    frameIdx = animator.frame
    renderTransport()
    renderDoc()
    rafId = requestAnimationFrame(tick)
  }

  function stop(): void {
    playing = false
    cancelAnimationFrame(rafId)
    renderTransport()
    renderDoc()
  }

  function tick(ts: number): void {
    if (!playing) return
    if (lastTs === 0) lastTs = ts
    const dt = Math.min((ts - lastTs) / 1000, 0.05)
    lastTs = ts
    animator?.update(dt)
    const f = animator?.frame ?? frameIdx
    if (f !== frameIdx) {
      frameIdx = f
      updateFrameLabel()
      renderThumbs()
    }
    drawStage(frameIdx)
    rafId = requestAnimationFrame(tick)
  }

  function setFps(value: number): void {
    fps = Math.max(5, Math.min(24, Math.round(value)))
    apply(defaultClip(doc, fps, loop))
  }

  /* ---------- UI builds ---------- */

  function renderDoc(): void {
    measure()
    if (doc.frames.length > 0 && frameIdx >= doc.frames.length) frameIdx = doc.frames.length - 1
    canvas.width = cols * cell
    canvas.height = rows * cell
    canvas.style.width = `${cols * cell}px`
    canvas.style.height = `${rows * cell}px`
    if (!ctx2d) ctx2d = canvas.getContext('2d')
    drawStage(frameIdx)
    const pct = Math.round((cell / 16) * 100)
    zoomLabel.textContent = `${pct}%`
    renderThumbs()
    renderPalette()
    updateFrameLabel()
    statusEl.textContent = `${cols}×${rows}px · ${doc.frames.length} frame${doc.frames.length === 1 ? '' : 's'}`
  }

  function updateFrameLabel(): void {
    frameLabel.textContent = `Frame ${frameIdx + 1}/${doc.frames.length}`
  }

  function renderToolbar(): void {
    for (const b of toolbarBtns) {
      b.classList.toggle('spr-tool--active', b.dataset.tool === tool)
    }
  }

  const toolbarBtns: HTMLButtonElement[] = []

  function renderThumbs(): void {
    thumbsEl.replaceChildren()
    for (let i = 0; i < doc.frames.length; i++) {
      const index = i
      const thumbCell = Math.max(2, Math.min(8, Math.floor(32 / cols)))
      const surface = frameSurface(doc, index)
      const mini = surfaceCanvas(surface)
      const tw = cols * thumbCell
      const th = rows * thumbCell
      const thumb = h('canvas', { class: 'spr-thumb__canvas' })
      thumb.width = tw
      thumb.height = th
      thumb.style.width = `${tw}px`
      thumb.style.height = `${th}px`
      const tctx = thumb.getContext('2d')
      if (tctx) {
        tctx.imageSmoothingEnabled = false
        tctx.drawImage(mini, 0, 0, tw, th)
      }
      thumbsEl.appendChild(
        h(
          'button',
          {
            class: cls('spr-thumb', index === frameIdx && 'spr-thumb--active'),
            type: 'button',
            title: `Frame ${index + 1} (clique para editar)`,
            onclick: () => {
              if (playing) stop()
              frameIdx = index
              renderDoc()
            },
          },
          thumb,
          h('span', { class: 'spr-thumb__idx', text: String(index + 1) })
        )
      )
    }
  }

  function renderPalette(): void {
    paletteGrid.replaceChildren()
    for (const [ch, hex] of Object.entries(doc.palette)) {
      const swatch = h(
        'button',
        {
          class: cls('spr-swatch', ch === activeChar && 'spr-swatch--active'),
          type: 'button',
          title: `${ch} — ${normalizeHex(hex)}`,
          style: `--swatch: ${colorInputValue(hex)}`,
          onclick: () => {
            activeChar = ch
            renderPalette()
            syncActiveColor()
          },
        },
        h('span', { class: 'spr-swatch__char', text: ch })
      )
      paletteGrid.appendChild(swatch)
    }
  }

  function syncActiveColor(): void {
    const hex = doc.palette[activeChar]
    activeColorInput.value = hex ? colorInputValue(hex) : '#000000'
    activeCharLabel.textContent = activeChar === TRANSPARENT ? 'transparente (borracha)' : `char "${activeChar}"`
  }

  const activeCharLabel = h('span', { class: 'spr-palette__active', text: '' })

  function onActiveColor(): void {
    if (activeChar === TRANSPARENT) return
    const hex = activeColorInput.value
    if (doc.palette[activeChar] === undefined) return
    apply(setPaletteColor(doc, activeChar, normalizeHex(hex)))
  }

  function addColor(): void {
    const ch = nextPaletteChar(doc)
    if (ch === null) {
      io.message('Palette lotada — remova um char para adicionar outro.', 'info')
      return
    }
    apply(addPaletteChar(doc, ch, '#f6c445'))
    activeChar = ch
  }

  function removeColor(): void {
    if (activeChar === TRANSPARENT) return
    try {
      apply(removePaletteChar(doc, activeChar))
      const next = Object.keys(doc.palette)[0] ?? TRANSPARENT
      activeChar = next
    } catch (err) {
      io.message(err instanceof Error ? err.message : 'Não deu para remover.', 'danger')
    }
  }

  /* ---------- transport UI ---------- */

  function renderTransport(): void {
    playBtn.classList.toggle('spr-transport__play--on', playing)
    playBtn.title = playing ? 'Parar' : 'Tocar animação'
    playBtn.replaceChildren(icon(playing ? 'stop' : 'run', 15))
  }

  const playBtn = btnIcon('run', { title: 'Tocar animação', onclick: togglePlay })
  const fpsInput = h('input', {
    class: 'ds-input spr-transport__fps',
    type: 'number',
    min: '5',
    max: '24',
    step: '1',
    value: String(fps),
    title: 'Frames por segundo (5–24)',
    onchange: (e) => setFps(Number((e.target as HTMLInputElement).value)),
  })
  const loopToggle = toggleUI({
    label: 'Loop',
    checked: loop,
    title: 'Repetir a animação',
    onchange: (v) => {
      loop = v
      apply(defaultClip(doc, fps, loop))
    },
  })

  function togglePlay(): void {
    if (playing) stop()
    else play()
  }

  /* ---------- assemblage ---------- */

  const toolbar = h(
    'nav',
    { class: 'ds-panel spr-tools', 'aria-label': 'Ferramentas' },
    h(
      'div',
      { class: 'ds-panel__head' },
      h('span', { class: 'ds-panel__title' }, icon('brush', 13), h('span', { text: 'Ferramentas' }))
    ),
    h(
      'div',
      { class: 'ds-panel__body spr-tools__body' },
      ...TOOLS.map((t) => {
        const b = btnIcon(t.icon, {
          title: t.title,
          class: 'spr-tool',
          onclick: () => {
            tool = t.id
            renderToolbar()
          },
        })
        b.dataset.tool = t.id
        b.addEventListener('pointerdown', (e) => e.stopPropagation())
        toolbarBtns.push(b)
        return b
      }),
      h('hr', { class: 'spr-tools__sep' }),
      btnIcon('undo', { title: 'Desfazer (Ctrl+Z)', class: 'spr-tool', onclick: undo }),
      btnIcon('redo', { title: 'Refazer (Ctrl+Y)', class: 'spr-tool', onclick: redo })
    )
  )
  renderToolbar()
  syncActiveColor()

  const zoomBtns = [
    btnIcon('zoom-out', { title: 'Diminuir zoom', onclick: () => setCell(cell / 2) }),
    btnIcon('zoom-in', { title: 'Aumentar zoom', onclick: () => setCell(cell * 2) }),
    btnIcon('zoom-fit', { title: 'Ajustar à área', onclick: zoomFit }),
    btnIcon('grid', { title: 'Mostrar grade', active: showGrid, onclick: () => {
      showGrid = !showGrid
      drawStage(frameIdx)
    } }),
  ]
  for (const b of zoomBtns) b.classList.add('spr-zoom__btn')

  const stage = h(
    'section',
    { class: 'spr-stage' },
    h(
      'div',
      { class: 'spr-stage__top' },
      h('div', { class: 'spr-zoom' }, ...zoomBtns, zoomLabel),
      h('div', { class: 'spr-stage__top-right' }, frameLabel, statusEl, saveBtn)
    ),
    h(
      'div',
      { class: 'spr-stage__wrap' },
      canvas
    ),
    h(
      'div',
      { class: 'spr-transport' },
      playBtn,
      field({
        label: 'fps',
        control: fpsInput,
      }),
      loopToggle,
      h('span', { class: 'spr-transport__clip', text: 'clipe default (todos os frames)' })
    )
  )

  const palette = h(
    'aside',
    { class: 'ds-panel spr-palette' },
    h(
      'div',
      { class: 'ds-panel__head' },
      h('span', { class: 'ds-panel__title' }, icon('brush', 13), h('span', { text: 'Palette' }))
    ),
    h(
      'div',
      { class: 'ds-panel__body spr-palette__body' },
      paletteGrid,
      h('div', { class: 'spr-palette__controls' }, newColorBtn, removeColorBtn),
      field({ label: 'Ativa', control: activeCharLabel }),
      field({ label: 'Cor', control: activeColorInput })
    )
  )

  const films = h(
    'section',
    { class: 'ds-panel spr-films' },
    h(
      'div',
      { class: 'ds-panel__head' },
      h('span', { class: 'ds-panel__title' }, icon('layers', 13), h('span', { text: 'Frames' })),
      h(
        'span',
        { class: 'ds-panel__actions' },
        btn({ compact: true, icon: 'plus', label: 'Frame', onclick: () => apply(addFrame(doc)) }),
        btn({ compact: true, icon: 'file', label: 'Duplicar', title: 'Duplicar frame atual', onclick: () => apply(dupFrame(doc, frameIdx)) }),
        btn({ compact: true, icon: 'chevron-left', title: 'Mover frame para a esquerda', onclick: () => apply(moveFrame(doc, frameIdx, -1)) }),
        btn({ compact: true, icon: 'chevron-right', title: 'Mover frame para a direita', onclick: () => apply(moveFrame(doc, frameIdx, 1)) }),
        btn({ compact: true, icon: 'trash', title: 'Excluir frame atual', onclick: () => {
          try {
            apply(removeFrame(doc, frameIdx))
          } catch (err) {
            io.message(err instanceof Error ? err.message : 'Não deu para excluir.', 'danger')
          }
        } })
      )
    ),
    h('div', { class: 'ds-panel__body spr-films__body' }, thumbsEl)
  )

  const root = h(
    'div',
    {
      class: 'spr-editor',
      tabindex: '0',
      onkeydown: (e) => {
        const mod = e.ctrlKey || e.metaKey
        if (mod && e.key.toLowerCase() === 's') {
          e.preventDefault()
          save()
        } else if (mod && e.key.toLowerCase() === 'z') {
          e.preventDefault()
          if (e.shiftKey) redo()
          else undo()
        } else if (mod && e.key.toLowerCase() === 'y') {
          e.preventDefault()
          redo()
        }
      },
    },
    h(
      'div',
      { class: 'spr-editor__grid' },
      toolbar,
      stage,
      palette,
      films
    )
  )

  renderDoc()

  const wrap = canvas.parentElement
  if (wrap) {
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      root.focus({ preventScroll: true })
      if (playing) stop()
      canvas.setPointerCapture(e.pointerId)
      paintAt(e)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (e.buttons !== 1 || playing) return
      paintAt(e)
    })
    canvas.addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      setCell(cell * (e.deltaY < 0 ? 2 : 0.5))
    }, { passive: false })
    // Ajusta o zoom inicial à área disponível (uma vez).
    setTimeout(zoomFit, 0)
    window.addEventListener('resize', () => {
      if (!playing) zoomFit()
    })
  }

  return root
}