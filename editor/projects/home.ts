import { btn, btnIcon, cls, emptyState, h, icon } from '../app/ui.ts'
import type { Theme } from '../app/theme.ts'
import type { StoredProject } from './store.ts'

export interface HomeApi {
  theme: Theme
  onNew: () => void
  onOpen: (slug: string) => void
  onDuplicate: (slug: string) => void
  onRemove: (slug: string) => void
  onToggleTheme: () => void
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'agora mesmo'
  if (min < 60) return `${min} min atrás`
  const hours = Math.floor(min / 60)
  if (hours < 24) return `${hours} h atrás`
  const days = Math.floor(hours / 24)
  return `${days} dia${days === 1 ? '' : 's'} atrás`
}

function projectCard(p: StoredProject, api: HomeApi): HTMLElement {
  const m = p.manifest
  return h(
    'article',
    { class: 'project-card' },
    h(
      'div',
      { class: 'project-card__head' },
      h('div', { class: 'project-card__icon' }, icon('project', 18)),
      h(
        'div',
        { class: 'project-card__titles' },
        h('div', { class: 'project-card__name', text: m.name }),
        h(
          'div',
          {
            class: 'project-card__meta',
            text: `${m.slug} · ${m.template} · ${relativeTime(p.updatedAt)}`,
          }
        )
      )
    ),
    h(
      'div',
      { class: 'project-card__actions' },
      btn({
        variant: 'primary',
        compact: true,
        icon: 'open',
        label: 'Abrir',
        onclick: () => api.onOpen(m.slug),
      }),
      btn({
        compact: true,
        icon: 'plus',
        label: 'Duplicar',
        onclick: () => api.onDuplicate(m.slug),
      }),
      btnIcon('trash', { title: 'Excluir projeto', onclick: () => api.onRemove(m.slug) })
    )
  )
}

export function buildHome(projects: StoredProject[], api: HomeApi): HTMLElement {
  const sections: Array<Node> = [
    h(
      'header',
      { class: 'home__topbar' },
      h(
        'div',
        { class: 'home__brand' },
        icon('project', 20),
        h('span', { text: 'Mirian GameEditor' })
      ),
      h(
        'div',
        { class: 'home__topbar-actions' },
        btnIcon('theme', { title: 'Alternar tema', onclick: api.onToggleTheme })
      )
    ),
    h(
      'section',
      { class: 'home__hero' },
      h('h1', {
        class: 'home__title',
        text: 'Crie seu jogo, bonito por construção.',
      }),
      h('p', {
        class: 'home__subtitle',
        text: 'Sprite, mapa e código nascem como scripts Mirian — o editor edita os mesmos dados que a engine roda.',
      }),
      btn({
        variant: 'primary',
        icon: 'plus',
        label: 'Novo projeto',
        onclick: api.onNew,
      })
    ),
  ]

  const gridSection = h('section', { class: 'home__projects' })
  sections.push(gridSection)

  if (projects.length === 0) {
    gridSection.append(
      h('div', { class: 'home__h2', text: 'Seus projetos' }),
      emptyState({
        icon: 'project',
        title: 'Nenhum projeto ainda',
        hint: 'Crie o primeiro: você escolhe nome, slug e template — o resto nasce da API da engine.',
        action: btn({
          variant: 'primary',
          icon: 'plus',
          label: 'Criar primeiro projeto',
          onclick: api.onNew,
        }),
      })
    )
  } else {
    gridSection.append(
      h('div', { class: 'home__h2', text: 'Seus projetos' }),
      h('div', { class: 'home__grid' }, ...projects.map((p) => projectCard(p, api)))
    )
  }

  return h('main', { class: cls('home') }, ...sections)
}