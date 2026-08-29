import { buildHome } from './projects/home.ts'
import { openWizard } from './projects/wizard.ts'
import { buildProject } from './projects/templates.ts'
import { projectStore } from './projects/store.ts'
import type { StoredProject } from './projects/store.ts'
import { buildWorkspace } from './app/workspace.ts'
import { initTheme, toggleTheme, type Theme } from './app/theme.ts'
import { btn, dialog, h, toast } from './app/ui.ts'
import { mount } from './app/dom.ts'

const appEl = document.getElementById('app')
if (!appEl) throw new Error('Elemento #app não encontrado.')
const app: HTMLElement = appEl

let theme: Theme = initTheme()
let activeSlug: string | null = null

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Erro inesperado.'
}

function toStored(set: ReturnType<typeof buildProject>): StoredProject {
  return {
    manifest: set.manifest,
    files: set.files,
    updatedAt: set.manifest.updatedAt,
  }
}

function renderHome(): Promise<void> {
  return projectStore.list().then((projects) => {
    mount(
      app,
      buildHome(projects, {
        theme,
        onNew,
        onOpen: (slug) => void renderWorkspace(slug),
        onDuplicate: (slug) => void duplicateProject(slug),
        onRemove: (slug) => void confirmRemove(slug),
        onToggleTheme: () => void toggleThemeThen(renderHome),
      })
    )
  })
}

function toggleThemeThen(next: () => Promise<void>): Promise<void> {
  theme = toggleTheme()
  return next()
}

async function renderWorkspace(slug: string): Promise<void> {
  const project = await projectStore.get(slug)
  if (!project) {
    toast('Projeto não encontrado.', 'danger')
    await renderHome()
    return
  }
  activeSlug = slug
  mount(
    app,
    buildWorkspace(project, workspaceApi, theme)
  )
}

const workspaceApi = {
  onHome: () => void renderHome(),
  onRun: () => toast('Rodar o projeto chega junto do Map Editor (R3).', 'info'),
  onToggleTheme: () => {
    theme = toggleTheme()
    if (activeSlug) void renderWorkspace(activeSlug)
  },
  onOpenMap: (path: string) =>
    toast(`Map Editor (R3) ainda não abre "${path}".`, 'info'),
  onRefresh: () => (activeSlug ? renderWorkspace(activeSlug) : renderHome()),
}

function onNew(): void {
  openWizard({
    onCreate: async (input) => {
      try {
        const project = toStored(buildProject(input))
        await projectStore.create(project)
        toast(`Projeto "${project.manifest.name}" criado.`)
        await renderWorkspace(project.manifest.slug)
      } catch (err) {
        toast(errorMessage(err), 'danger')
      }
    },
  })
}

async function duplicateProject(slug: string): Promise<void> {
  try {
    const project = await projectStore.get(slug)
    if (!project) return
    const taken = new Set((await projectStore.list()).map((p) => p.manifest.slug))
    let base = `${slug}-copia`
    let n = 2
    let newSlug = base
    while (taken.has(newSlug)) newSlug = `${base}${n++}`
    const now = new Date().toISOString()
    const copyManifest: StoredProject['manifest'] = {
      ...project.manifest,
      name: `${project.manifest.name} (cópia)`,
      slug: newSlug,
      createdAt: now,
      updatedAt: now,
    }
    const copy: StoredProject = {
      manifest: copyManifest,
      files: project.files.map((f) =>
        f.path === 'project.mirian.json'
          ? { ...f, content: JSON.stringify(copyManifest, null, 2) + '\n' }
          : { ...f }
      ),
      updatedAt: now,
    }
    await projectStore.create(copy)
    toast('Projeto duplicado.')
    await renderHome()
  } catch (err) {
    toast(errorMessage(err), 'danger')
  }
}

function confirmRemove(slug: string): void {
  void (async () => {
    const project = await projectStore.get(slug)
    if (!project) return
    let handle: { close: () => void } = { close: () => undefined }
    handle = dialog({
      title: 'Excluir projeto',
      icon: 'trash',
      width: 420,
      children: [
        h('p', {
          class: 'ds-dialog__text',
          text: `Excluir "${project.manifest.name}"? Os arquivos não poderão ser recuperados.`,
        }),
      ],
      actions: [
        btn({ label: 'Cancelar', onclick: () => handle.close() }),
        btn({
          variant: 'danger',
          icon: 'trash',
          label: 'Excluir',
          onclick: () => {
            void (async () => {
              try {
                await projectStore.remove(slug)
                handle.close()
                toast('Projeto excluído.', 'info')
                await renderHome()
              } catch (err) {
                toast(errorMessage(err), 'danger')
              }
            })()
          },
        }),
      ],
    })
  })()
}

void renderHome()