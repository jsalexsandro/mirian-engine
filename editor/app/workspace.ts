import {
  btn as button,
  btnIcon,
  cls,
  dialog,
  emptyState,
  field,
  h,
  icon,
  listItem,
  numberInput,
  panel,
  textInput,
  toast,
} from './ui.ts'
import type { Theme } from './theme.ts'
import type { StoredProject, ProjectFile } from '../projects/store.ts'
import { projectStore } from '../projects/store.ts'
import { slugify } from '../projects/manifest.ts'
import { mount } from './dom.ts'
import { createSpriteEditor } from '../sprites/sprite-editor.ts'
import { newSprite, parseSpriteScript, toScript } from '../sprites/sprite-doc.ts'
import { createMapEditor, type MapEditorSprite } from '../maps/map-editor.ts'
import { newMap, parseMapScript, toScript as mapToScript } from '../maps/map-doc.ts'

export interface WorkspaceApi {
  onHome: () => void
  onRun: () => void
  onToggleTheme: () => void
  onOpenMap: (path: string) => void
  onRefresh: () => Promise<void>
}

type ActivityId = 'project' | 'sprites' | 'maps'

function fileIcon(path: string): string {
  if (path === 'project.mirian.json') return 'project'
  if (path.startsWith('sprites/')) return 'sprite'
  if (path.startsWith('maps/')) return 'map'
  if (path.startsWith('prefabs/')) return 'layers'
  return 'file'
}

function stat(key: string, value: string): HTMLElement {
  return h(
    'div',
    { class: 'work__stat' },
    h('span', { class: 'work__stat-key', text: key }),
    h('span', { class: 'work__stat-value', text: value })
  )
}

function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : 'Erro inesperado.'
}

export function buildWorkspace(
  project: StoredProject,
  api: WorkspaceApi,
  theme: Theme
): HTMLElement {
  const m = project.manifest

  const sidebar = h('aside', { class: 'ds-sidebar work__sidebar' })
  const main = h('main', { class: 'work__main' })

  function filesOf(kind: 'sprites' | 'maps' | null): ProjectFile[] {
    if (kind === 'sprites') return project.files.filter((f) => f.path.startsWith('sprites/'))
    if (kind === 'maps') return project.files.filter((f) => f.path.startsWith('maps/'))
    return project.files
  }

  /** Sprites do projeto parsados, para o editor de mapa texturizar tiles. */
  function mapEditorSprites(): MapEditorSprite[] {
    const out: MapEditorSprite[] = []
    for (const f of filesOf('sprites')) {
      try {
        const sprite = parseSpriteScript(f.content)
        const base = f.path.split('/').pop()?.replace(/\.mirian\.ts$/, '') ?? ''
        if (base) out.push({ name: base, sprite })
      } catch {
        /* sprite inválido: não bloqueia o mapa */
      }
    }
    return out
  }

  async function openSprite(path: string): Promise<void> {
    const file = await projectStore.readFile(m.slug, path)
    if (!file) {
      toast('Arquivo não encontrado.', 'danger')
      return
    }
    let doc
    try {
      doc = parseSpriteScript(file.content)
    } catch (err) {
      toast(errMsg(err), 'danger')
      return
    }
    const editor = createSpriteEditor(doc, {
      onSave: (content) => void saveSprite(path, content),
      onDirty: () => undefined,
      message: (msg, kind) => toast(msg, kind),
    })
    setActiveActivity('sprites')
    mount(main, editor)
  }

  async function saveSprite(path: string, content: string): Promise<void> {
    try {
      await projectStore.saveFile(m.slug, { path, content })
      const now = new Date().toISOString()
      await projectStore.saveFile(m.slug, {
        path: 'project.mirian.json',
        content: JSON.stringify({ ...project.manifest, updatedAt: now }, null, 2) + '\n',
      })
    } catch (err) {
      toast(errMsg(err), 'danger')
    }
  }

  async function openMap(path: string): Promise<void> {
    const file = await projectStore.readFile(m.slug, path)
    if (!file) {
      toast('Arquivo não encontrado.', 'danger')
      return
    }
    let doc
    try {
      doc = parseMapScript(file.content)
    } catch (err) {
      toast(errMsg(err), 'danger')
      return
    }
    const editor = createMapEditor(doc, {
      onSave: (content) => void saveMap(path, content),
      onDirty: () => undefined,
      message: (msg, kind) => toast(msg, kind),
      sprites: mapEditorSprites(),
    })
    setActiveActivity('maps')
    mount(main, editor)
  }

  async function saveMap(path: string, content: string): Promise<void> {
    try {
      await projectStore.saveFile(m.slug, { path, content })
      const now = new Date().toISOString()
      await projectStore.saveFile(m.slug, {
        path: 'project.mirian.json',
        content: JSON.stringify({ ...project.manifest, updatedAt: now }, null, 2) + '\n',
      })
    } catch (err) {
      toast(errMsg(err), 'danger')
    }
  }

  function newMapFlow(): void {
    let handle: { close: () => void } = { close: () => undefined }
    const nameInput = textInput({ placeholder: 'ex.: level1', autofocus: true })
    const widthInput = numberInput({ value: 16, min: 1 })
    const heightInput = numberInput({ value: 9, min: 1 })
    const tileSizeInput = numberInput({ value: 40, min: 1 })
    handle = dialog({
      title: 'Novo mapa',
      icon: 'map',
      children: [
        field({
          label: 'Nome do mapa',
          control: nameInput,
          hint: 'O arquivo entra em maps/ e vira asset no manifesto.',
        }),
        h(
          'div',
          { class: 'work__dims' },
          field({ label: 'Largura (colunas)', control: widthInput }),
          field({ label: 'Altura (linhas)', control: heightInput }),
          field({ label: 'Tamanho do tile (px)', control: tileSizeInput })
        ),
      ],
      actions: [
        button({ label: 'Cancelar', onclick: () => handle.close() }),
        button({
          variant: 'primary',
          icon: 'map',
          label: 'Criar',
          onclick: () => {
            const name = nameInput.value.trim() || 'mapa'
            const nameSlug = slugify(name)
            const cols = Math.max(1, Math.round(Number(widthInput.value) || 16))
            const rows = Math.max(1, Math.round(Number(heightInput.value) || 9))
            const tileSize = Math.max(1, Math.round(Number(tileSizeInput.value) || 40))
            void (async () => {
              try {
                const path = `maps/${nameSlug}.mirian.ts`
                await projectStore.saveFile(m.slug, {
                  path,
                  content: mapToScript(newMap(name, cols, rows, tileSize)) + '\n',
                })
                const now = new Date().toISOString()
                await projectStore.saveFile(m.slug, {
                  path: 'project.mirian.json',
                  content:
                    JSON.stringify(
                      { ...project.manifest, assets: [...project.manifest.assets, path], updatedAt: now },
                      null,
                      2
                    ) + '\n',
                })
                handle.close()
                toast('Mapa criado.')
                await api.onRefresh()
                void openMap(path)
              } catch (err) {
                toast(errMsg(err), 'danger')
              }
            })()
          },
        }),
      ],
    })
    nameInput.focus()
  }

  function newSpriteFlow(): void {
    let handle: { close: () => void } = { close: () => undefined }
    const nameInput = textInput({ placeholder: 'ex.: player', autofocus: true })
    const widthInput = numberInput({ value: 16, min: 1, max: 64 })
    const heightInput = numberInput({ value: 16, min: 1, max: 64 })
    const clampDim = (v: string, fallback: number): number => {
      const n = Math.round(Number(v))
      if (!Number.isFinite(n)) return fallback
      return Math.max(1, Math.min(64, n))
    }
    handle = dialog({
      title: 'Novo sprite',
      icon: 'sprite',
      children: [
        field({
          label: 'Nome do sprite',
          control: nameInput,
          hint: 'O arquivo entra em sprites/ e vira asset no manifesto.',
        }),
        h(
          'div',
          { class: 'work__dims' },
          field({ label: 'Largura (px)', control: widthInput }),
          field({ label: 'Altura (px)', control: heightInput })
        ),
      ],
      actions: [
        button({ label: 'Cancelar', onclick: () => handle.close() }),
        button({
          variant: 'primary',
          icon: 'sprite',
          label: 'Criar',
          onclick: () => {
            const name = nameInput.value.trim() || 'sprite'
            const nameSlug = slugify(name)
            const width = clampDim(widthInput.value, 16)
            const height = clampDim(heightInput.value, 16)
            void (async () => {
              try {
                const path = `sprites/${nameSlug}.mirian.ts`
                await projectStore.saveFile(m.slug, {
                  path,
                  content: toScript(newSprite(name, width, height)) + '\n',
                })
                const now = new Date().toISOString()
                await projectStore.saveFile(m.slug, {
                  path: 'project.mirian.json',
                  content:
                    JSON.stringify(
                      { ...project.manifest, assets: [...project.manifest.assets, path], updatedAt: now },
                      null,
                      2
                    ) + '\n',
                })
                handle.close()
                toast('Sprite criado.')
                await api.onRefresh()
                void openSprite(path)
              } catch (err) {
                toast(errMsg(err), 'danger')
              }
            })()
          },
        }),
      ],
    })
    nameInput.focus()
  }

  function renderProject(): void {
    sidebar.replaceChildren(
      panel({
        title: 'Projeto',
        icon: 'project',
        children: [
          listItem({ icon: 'file', primary: m.slug, secondary: 'pasta raiz' }),
          ...project.files.map((f) =>
            listItem({
              icon: fileIcon(f.path),
              primary: f.path,
              onclick:
                f.path.startsWith('sprites/')
                  ? () => void openSprite(f.path)
                  : f.path.startsWith('maps/')
                    ? () => void openMap(f.path)
                    : undefined,
            })
          ),
        ],
      })
    )
    main.replaceChildren(
      h(
        'div',
        { class: 'work__stage' },
        panel({
          title: 'Visão geral',
          icon: 'project',
          class: 'work__overview',
          children: [
            h(
              'div',
              { class: 'work__stats' },
              stat('Assets', String(m.assets.length)),
              stat('Arquivos', String(project.files.length)),
              stat('Template', m.template),
              stat('Atualizado', new Date(m.updatedAt).toLocaleString('pt-BR'))
            ),
            emptyState({
              icon: 'map',
              title: `${m.name} está pronto para crescer`,
              hint: 'Abra um sprite na aba Sprites para desenhar (grade, frames e animação); Mapas entram na Rodada R3. Usar a engine via código já é possível.',
              action: button({ variant: 'primary', icon: 'run', label: 'Rodar projeto', onclick: api.onRun }),
            }),
          ],
        })
      )
    )
  }

  function renderSprites(): void {
    sidebar.replaceChildren(
      panel({
        title: 'Sprites',
        icon: 'sprite',
        actions: [btnIcon('plus', { title: 'Novo sprite', onclick: newSpriteFlow })],
        children:
          filesOf('sprites').length > 0
            ? filesOf('sprites').map((f) =>
                listItem({
                  icon: 'sprite',
                  primary: f.path,
                  onclick: () => void openSprite(f.path),
                })
              )
            : [h('div', { class: 'work__file-none', text: 'Sem sprites ainda — crie um.' })],
      })
    )
    main.replaceChildren(
      h(
        'div',
        { class: 'work__stage' },
        emptyState({
          icon: 'sprite',
          title: 'Sprite Editor',
          hint: 'Clique num sprite da lista (ou crie um novo) para abrir a grade de desenho: pincel, borracha, balde e conta-gotas, frames, clipe de animação e salvar direto em content/<slug>/sprites/.',
        })
      )
    )
  }

  function renderMaps(): void {
    sidebar.replaceChildren(
      panel({
        title: 'Mapas',
        icon: 'map',
        actions: [btnIcon('plus', { title: 'Novo mapa', onclick: newMapFlow })],
        children:
          filesOf('maps').length > 0
            ? filesOf('maps').map((f) =>
                listItem({ icon: 'map', primary: f.path, onclick: () => void openMap(f.path) })
              )
            : [h('div', { class: 'work__file-none', text: 'Sem mapas ainda — crie um.' })],
      })
    )
    main.replaceChildren(
      h(
        'div',
        { class: 'work__stage' },
        emptyState({
          icon: 'map',
          title: 'Map Editor',
          hint: 'Clique num mapa (ou crie um novo) para abrir a grade de tiles, camadas, objetos, zonas, spawns e o playtest dentro do editor.',
          action: button({ variant: 'primary', icon: 'plus', label: 'Novo mapa', onclick: newMapFlow }),
        })
      )
    )
  }

  const activities: Array<{ id: ActivityId; icon: string; title: string }> = [
    { id: 'project', icon: 'project', title: 'Projeto' },
    { id: 'sprites', icon: 'sprite', title: 'Sprites' },
    { id: 'maps', icon: 'map', title: 'Mapas' },
  ]

  const activityBar = h(
    'nav',
    { class: 'ds-activitybar' },
    ...activities.map((a) =>
      h(
        'button',
        {
          class: cls('ds-activity__btn', a.id === 'project' && 'ds-activity__btn--active'),
          type: 'button',
          title: a.title,
          'aria-label': a.title,
          'data-activity': a.id,
          onclick: () => show(a.id),
        },
        icon(a.icon)
      )
    )
  )

  function setActiveActivity(id: ActivityId): void {
    for (const a of activities) {
      const idBtn = activityBar.querySelector(`[data-activity="${a.id}"]`)
      idBtn?.classList.toggle('ds-activity__btn--active', a.id === id)
    }
  }

  function show(id: ActivityId): void {
    setActiveActivity(id)
    if (id === 'sprites') renderSprites()
    else if (id === 'maps') renderMaps()
    else renderProject()
  }

  renderProject()

  const titlebar = h(
    'header',
    { class: 'ds-titlebar' },
    h(
      'div',
      { class: 'ds-titlebar__brand' },
      icon('project', 15),
      h('span', { text: m.name }),
      h('span', { class: 'ds-titlebar__slug', text: m.slug })
    ),
    h(
      'div',
      { class: 'ds-titlebar__actions' },
      btnIcon('run', { title: 'Rodar projeto', onclick: api.onRun }),
      btnIcon('home', { title: 'Voltar para a home de projetos', onclick: api.onHome }),
      btnIcon('theme', { title: 'Alternar tema', onclick: api.onToggleTheme })
    )
  )

  const statusbar = h(
    'footer',
    { class: 'ds-statusbar' },
    h('span', { class: 'ds-status', text: `${project.files.length} arquivos` }),
    h('span', { class: 'ds-status ds-status--spacer' }),
    h('span', { class: 'ds-status', text: `template ${m.template}` }),
    h('span', { class: 'ds-status', text: `engine v${m.engine}` }),
    h('span', { class: 'ds-status', text: theme })
  )

  return h(
    'div',
    { class: 'work' },
    titlebar,
    h('div', { class: 'work__body' }, activityBar, sidebar, main),
    statusbar
  )
}