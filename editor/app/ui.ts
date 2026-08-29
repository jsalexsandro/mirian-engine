export type Child = Node | string | null | undefined | false

export interface Attrs {
  class?: string
  id?: string
  text?: string
  onclick?: (e: MouseEvent) => void
  oninput?: (e: Event) => void
  onchange?: (e: Event) => void
  onkeydown?: (e: KeyboardEvent) => void
  onkeyup?: (e: KeyboardEvent) => void
  onwheel?: (e: WheelEvent) => void
  onpointerdown?: (e: PointerEvent) => void
  onpointermove?: (e: PointerEvent) => void
  onpointerup?: (e: PointerEvent) => void
  onpointerleave?: (e: PointerEvent) => void
  ondblclick?: (e: MouseEvent) => void
  oncontextmenu?: (e: MouseEvent) => void
  [key: string]: unknown
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue
    if (key === 'class') node.className = String(value)
    else if (key === 'text') node.textContent = String(value)
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2), value as EventListener)
    } else if (value === true) {
      node.setAttribute(key, '')
    } else {
      node.setAttribute(key, String(value))
    }
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child)
  }
  return node
}

export function cls(...parts: Array<string | null | undefined | false>): string {
  return parts.filter((p): p is string => Boolean(p)).join(' ')
}

function addChild(parent: Node, child: Child): void {
  if (child === null || child === undefined || child === false) return
  parent.appendChild(typeof child === 'string' ? document.createTextNode(child) : child)
}

/* ---------- ícones (inline SVG) ---------- */

const ICONS: Record<string, string> = {
  project:
    '<path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.6l1.6 2h6.8a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 14.5 13H3.5A1.5 1.5 0 0 1 2 11.5z"/>',
  folder: '<path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.6l1.6 2h6.8a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 14.5 13H3.5A1.5 1.5 0 0 1 2 11.5z"/>',
  home: '<path d="M2.5 7.5L8 2.5l5.5 5M4 7v6h8V7"/>',
  file: '<path d="M4 2h5.5L13 5.5V14H4zM9.5 2v3.5H13"/>',
  sprite:
    '<path d="M3 2.5h2.5v2.5H3zM10.5 2.5H13v2.5h-2.5zM3 11h2.5v2.5H3zM10.5 11H13v2.5h-2.5z"/>',
  map: '<path d="M2 4.5L6 3l4 1.5L14 3v8.5l-4 1.5-4-1.5L2 12.5zM6 3v9M10 4.5v9"/>',
  particle:
    '<path d="M8 2l1.4 3.1 3.4.3-2.6 2.2.8 3.3L8 9.2 5 10.9l.8-3.3L3.2 5.4l3.4-.3z"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  new: '<path d="M8 3v10M3 8h10"/>',
  open: '<path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.6l1.6 2h6.8a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 14.5 13H3.5A1.5 1.5 0 0 1 2 11.5zM8 5.5V10M8 10l-2.2-2.2M8 10l2.2-2.2"/>',
  save: '<path d="M3 2.5h8l2.5 2.5v8.5h-11zM5 2.5V6h6V2.5M5 13.5v-4h6v4"/>',
  run: '<path d="M4.5 2.5l9 5.5-9 5.5z"/>',
  stop: '<path d="M4 4h8v8H4z"/>',
  undo: '<path d="M6 12a4 4 0 1 0 0-8H3M6 6.5L3 4l3-2.5"/>',
  redo: '<path d="M10 12a4 4 0 1 1 0-8h3M10 6.5L13 4l-3-2.5"/>',
  'zoom-in':
    '<path d="M7 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M14.5 14.5l-4.4-4.4M7 6v3M5.5 7.5h3"/>',
  'zoom-out':
    '<path d="M7 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M14.5 14.5l-4.4-4.4M5.5 7.5h3"/>',
  'zoom-fit':
    '<path d="M4.5 2H3a1 1 0 0 0-1 1v1.5M11.5 2H13a1 1 0 0 1 1 1v1.5M4.5 14H3a1 1 0 0 1-1-1v-1.5M11.5 14H13a1 1 0 0 0 1-1v-1.5"/>',
  grid: '<path d="M2 5h12M2 11h12M5 2v12M11 2v12"/>',
  brush: '<path d="M13 2.5l.5.5-8 8a2.2 2.2 0 0 1-1.4.6L3 11.8l1-1a2.2 2.2 0 0 1 .6-1.5zM6.5 9.5l1.5 1.5"/>',
  eraser:
    '<path d="M6 14l6.5-6.5a1.4 1.4 0 0 0 0-2l-2-2a1.4 1.4 0 0 0-2 0L2 10M6 14H2.5M6 14l1.5-1.5"/>',
  eyedropper:
    '<path d="M13.8 2.2l.5.5-6 6a2 2 0 0 1-2.8 0l-.9-.9-3.1 3.1L1.5 14l3.1-.5 3.1-3.1-.9-.9a2 2 0 0 1 0-2.8zM8.3 8.3l2 2"/>',
  move: '<path d="M8 2.5v11M2.5 8h11M8 2.5L5 5.5M8 2.5L11 5.5M8 13.5L5 10.5M8 13.5l3-3M2.5 8l3 3M2.5 8l3-3M13.5 8l-3 3M13.5 8l-3-3"/>',
  layers: '<path d="M8 2.5L14 5.5 8 8.5 2 5.5zM2 10l6 3 6-3"/>',
  'chevron-down': '<path d="M4 6l4 4 4-4"/>',
  'chevron-right': '<path d="M6 4l4 4-4 4"/>',
  'chevron-left': '<path d="M10 4l-4 4 4 4"/>',
  trash: '<path d="M3 4h10M6 4V2.5h4V4M5 4l.6 9.5h4.8L11 4M9 7v4M7 7v4"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
  check: '<path d="M2.5 8.5l3.5 3.5 7-8"/>',
  gear: '<path d="M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.2 3.2l1.1 1.1M11.7 11.7l1.1 1.1M12.8 3.2l-1.1 1.1M4.3 11.7l-1.1 1.1"/>',
  theme:
    '<path d="M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.3 3.3l1 1M11.7 11.7l1 1M12.7 3.3l-1 1M4.3 11.7l-1 1"/>',
  history:
    '<path d="M8 3.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M8 6v2.5L10 10"/>',
  cursor: '<path d="M4 2l8.5 7.2-3.6.7L11 14l-2.6 1L6.9 10.4 4 12.5z"/>',
  panel:
    '<path d="M3 2.5h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1M6 2.5v10"/>',
  image:
    '<path d="M2.5 3.5h11v9h-11zM2.5 11l3.5-3 3 2.5L11 8.5l2.5 2"/>',
}

export function icon(name: string, size = 16, className = ''): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.5')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  if (className) svg.setAttribute('class', className)
  svg.innerHTML = ICONS[name] ?? ICONS.close ?? ''
  return svg
}

/* ---------- botões ---------- */

export type BtnVariant = 'primary' | 'default' | 'ghost' | 'danger'

export interface BtnOpts {
  label?: Child
  icon?: string
  variant?: BtnVariant
  title?: string
  disabled?: boolean
  compact?: boolean
  class?: string
  onclick?: (e: MouseEvent) => void
}

export function btn(opts: BtnOpts): HTMLButtonElement {
  const node = h('button', {
    class: cls(
      'ds-btn',
      opts.variant && opts.variant !== 'default' && `ds-btn--${opts.variant}`,
      opts.compact && 'ds-btn--compact',
      opts.class
    ),
    type: 'button',
    title: opts.title,
    disabled: opts.disabled ? '' : null,
    onclick: opts.onclick,
  })
  if (opts.icon) node.appendChild(icon(opts.icon, opts.compact ? 13 : 14))
  addChild(node, opts.label)
  return node
}

export interface BtnIconOpts {
  title?: string
  onclick?: (e: MouseEvent) => void
  active?: boolean
  disabled?: boolean
  class?: string
}

export function btnIcon(name: string, opts: BtnIconOpts = {}): HTMLButtonElement {
  return h(
    'button',
    {
      class: cls('ds-btn-icon', opts.active && 'ds-btn-icon--active', opts.class),
      type: 'button',
      title: opts.title,
      'aria-label': opts.title,
      disabled: opts.disabled ? '' : null,
      onclick: opts.onclick,
    },
    icon(name)
  )
}

/* ---------- campos ---------- */

export interface TextInputOpts {
  value?: string
  placeholder?: string
  oninput?: (e: Event) => void
  onkeydown?: (e: KeyboardEvent) => void
  autofocus?: boolean
  spellcheck?: boolean
  class?: string
}

export function textInput(opts: TextInputOpts = {}): HTMLInputElement {
  return h('input', {
    class: cls('ds-input', opts.class),
    type: 'text',
    value: opts.value,
    placeholder: opts.placeholder,
    autofocus: opts.autofocus ? '' : null,
    spellcheck: opts.spellcheck ? '' : null,
    oninput: opts.oninput,
    onkeydown: opts.onkeydown,
  })
}

export interface NumberInputOpts {
  value?: number
  min?: number
  max?: number
  oninput?: (e: Event) => void
  onchange?: (e: Event) => void
  class?: string
}

export function numberInput(opts: NumberInputOpts = {}): HTMLInputElement {
  return h('input', {
    class: cls('ds-input ds-input--number', opts.class),
    type: 'number',
    value: opts.value !== undefined ? String(opts.value) : undefined,
    min: opts.min !== undefined ? String(opts.min) : undefined,
    max: opts.max !== undefined ? String(opts.max) : undefined,
    step: '1',
    oninput: opts.oninput,
    onchange: opts.onchange,
  })
}

export interface SelectOpts<T extends string> {
  options: Array<{ value: T; label: string }>
  value?: T
  onchange?: (e: Event) => void
  class?: string
}

export function selectInput<T extends string>(opts: SelectOpts<T>): HTMLSelectElement {
  const node = h(
    'select',
    { class: cls('ds-input', opts.class), onchange: opts.onchange },
    ...opts.options.map((o) => h('option', { value: o.value }, o.label))
  )
  if (opts.value !== undefined) node.value = opts.value
  return node
}

export interface ColorInputOpts {
  value?: string
  title?: string
  oninput?: (e: Event) => void
  onchange?: (e: Event) => void
  class?: string
}

/** Seletor de cor nativo (valor sempre `#rrggbb`). */
export function colorInput(opts: ColorInputOpts = {}): HTMLInputElement {
  return h('input', {
    class: cls('ds-input ds-input--color', opts.class),
    type: 'color',
    value: opts.value,
    title: opts.title,
    oninput: opts.oninput,
    onchange: opts.onchange,
  })
}

export function field(opts: { label: string; control: Node; hint?: Child }): HTMLElement {
  return h(
    'label',
    { class: 'ds-field' },
    h('span', { class: 'ds-field__label', text: opts.label }),
    opts.control,
    opts.hint ? h('span', { class: 'ds-field__hint' }, opts.hint) : null
  )
}

/* ---------- toggle ---------- */

export function toggle(opts: {
  label?: string
  checked?: boolean
  title?: string
  onchange?: (checked: boolean) => void
}): HTMLElement {
  const input = h('input', { type: 'checkbox', class: 'ds-toggle__input' })
  input.checked = opts.checked ?? false
  input.addEventListener('change', () => opts.onchange?.(input.checked))
  return h(
    'label',
    { class: 'ds-toggle', title: opts.title },
    h(
      'span',
      { class: 'ds-toggle__track' },
      input,
      h('span', { class: 'ds-toggle__thumb' })
    ),
    opts.label ? h('span', { class: 'ds-toggle__label', text: opts.label }) : null
  )
}

/* ---------- tabs ---------- */

export interface TabDef {
  id: string
  label: string
  icon?: string
}

export function tabbar(opts: {
  tabs: TabDef[]
  active: string
  onChange: (id: string) => void
}): HTMLElement {
  return h(
    'div',
    { class: 'ds-tabbar', role: 'tablist' },
    ...opts.tabs.map((t) =>
      h(
        'button',
        {
          class: cls('ds-tab', t.id === opts.active && 'ds-tab--active'),
          type: 'button',
          role: 'tab',
          'aria-selected': t.id === opts.active ? 'true' : 'false',
          onclick: () => opts.onChange(t.id),
        },
        t.icon ? icon(t.icon, 13) : null,
        h('span', { text: t.label })
      )
    )
  )
}

/* ---------- painéis / listas ---------- */

export function panel(opts: {
  title?: string
  icon?: string
  actions?: Node[]
  class?: string
  children?: Child[]
}): HTMLElement {
  return h(
    'section',
    { class: cls('ds-panel', opts.class) },
    opts.title !== undefined
      ? h(
          'header',
          { class: 'ds-panel__head' },
          h(
            'span',
            { class: 'ds-panel__title' },
            opts.icon ? icon(opts.icon, 13) : null,
            h('span', { text: opts.title })
          ),
          h('span', { class: 'ds-panel__actions' }, ...(opts.actions ?? []))
        )
      : null,
    h('div', { class: 'ds-panel__body' }, ...(opts.children ?? []))
  )
}

export interface ListItemOpts {
  icon?: string
  primary: string
  secondary?: string
  active?: boolean
  indent?: number
  onclick?: () => void
  actions?: Node[]
}

export function listItem(opts: ListItemOpts): HTMLElement {
  return h(
    'div',
    {
      class: cls('ds-list-item', opts.active && 'ds-list-item--active'),
      role: 'button',
      tabindex: '0',
      style: opts.indent
        ? `padding-left: ${8 + opts.indent * 12}px`
        : undefined,
      onclick: opts.onclick,
      onkeydown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          opts.onclick?.()
        }
      },
    },
    opts.icon ? icon(opts.icon, 14) : null,
    h(
      'span',
      { class: 'ds-list-item__text' },
      h('span', { class: 'ds-list-item__primary', text: opts.primary }),
      opts.secondary
        ? h('span', { class: 'ds-list-item__secondary', text: opts.secondary })
        : null
    ),
    opts.actions ? h('span', { class: 'ds-list-item__actions' }, ...opts.actions) : null
  )
}

/* ---------- estado vazio ---------- */

export function emptyState(opts: {
  icon?: string
  title: string
  hint?: string
  action?: Node
}): HTMLElement {
  return h(
    'div',
    { class: 'ds-empty' },
    opts.icon ? h('div', { class: 'ds-empty__icon' }, icon(opts.icon, 28)) : null,
    h('div', { class: 'ds-empty__title', text: opts.title }),
    opts.hint ? h('div', { class: 'ds-empty__hint', text: opts.hint }) : null,
    opts.action ?? null
  )
}

/* ---------- dialog / toast / kbd ---------- */

export interface DialogHandle {
  root: HTMLElement
  close: () => void
}

export function dialog(opts: {
  title?: string
  icon?: string
  width?: number
  children?: Child[]
  actions?: Node[]
  onClose?: () => void
}): DialogHandle {
  const backdrop = h('div', {
    class: 'ds-dialog-backdrop',
    role: 'dialog',
    'aria-modal': 'true',
  })
  let close: () => void = () => undefined
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close()
  }
  window.addEventListener('keydown', onKey)
  close = () => {
    window.removeEventListener('keydown', onKey)
    backdrop.remove()
    opts.onClose?.()
  }
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close()
  })
  const box = h(
    'div',
    {
      class: 'ds-dialog',
      style: opts.width ? `width: ${opts.width}px` : undefined,
      onclick: (e) => e.stopPropagation(),
    },
    opts.title !== undefined
      ? h(
          'header',
          { class: 'ds-dialog__head' },
          h(
            'span',
            { class: 'ds-dialog__title' },
            opts.icon ? icon(opts.icon, 15) : null,
            h('span', { text: opts.title })
          ),
          btnIcon('close', { title: 'Fechar', onclick: close })
        )
      : null,
    h('div', { class: 'ds-dialog__body' }, ...(opts.children ?? [])),
    opts.actions
      ? h('footer', { class: 'ds-dialog__actions' }, ...opts.actions)
      : null
  )
  backdrop.appendChild(box)
  document.body.appendChild(backdrop)
  return { root: backdrop, close }
}

export type ToastKind = 'success' | 'danger' | 'info'

export function toast(message: string, kind: ToastKind = 'success'): HTMLDivElement {
  const node = h('div', {
    class: cls('ds-toast', `ds-toast--${kind}`),
    role: 'status',
    text: message,
  })
  document.body.appendChild(node)
  window.setTimeout(() => {
    node.classList.add('ds-toast--out')
    window.setTimeout(() => node.remove(), 220)
  }, 2400)
  return node
}

export function kbd(key: string): HTMLElement {
  return h('kbd', { class: 'ds-kbd', text: key })
}