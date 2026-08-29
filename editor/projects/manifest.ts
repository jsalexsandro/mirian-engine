export const MANIFEST_VERSION = 1 as const
export const ENGINE_VERSION = '0.1.0'

export const PROJECT_TEMPLATES = ['platformer', 'empty'] as const
export type ProjectTemplate = (typeof PROJECT_TEMPLATES)[number]

export interface ProjectManifest {
  version: 1
  name: string
  slug: string
  template: ProjectTemplate
  engine: string
  entry: string
  assets: string[]
  createdAt: string
  updatedAt: string
}

const SLUG_RX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || 'projeto'
}

export function validateProjectName(name: string): string | null {
  if (!name.trim()) return 'Dê um nome ao projeto.'
  if (name.trim().length > 60) return 'Nome muito longo (máx. 60 caracteres).'
  return null
}

export function validateSlug(slug: string): string | null {
  if (!slug) return 'Informe o slug.'
  if (slug.length > 40) return 'Slug muito longo (máx. 40 caracteres).'
  if (!SLUG_RX.test(slug)) return 'Slug: minúsculas, números e hífens (ex.: meu-jogo).'
  return null
}

export function createManifest(input: {
  name: string
  slug: string
  template: ProjectTemplate
}): ProjectManifest {
  const now = new Date().toISOString()
  return {
    version: MANIFEST_VERSION,
    name: input.name.trim(),
    slug: input.slug.trim().toLowerCase(),
    template: input.template,
    engine: ENGINE_VERSION,
    entry: 'main.ts',
    assets: [],
    createdAt: now,
    updatedAt: now,
  }
}

export function parseManifest(json: unknown): ProjectManifest {
  if (typeof json !== 'object' || json === null) throw new Error('Manifesto inválido.')
  const raw = json as Record<string, unknown>
  const { version, name, slug, template, engine, entry, assets, createdAt, updatedAt } = raw
  if (version !== MANIFEST_VERSION) {
    throw new Error(`Manifesto de versão não suportada (${String(version)}).`)
  }
  if (typeof name !== 'string' || !name.trim()) throw new Error('Manifesto sem nome.')
  if (typeof slug !== 'string' || validateSlug(slug)) {
    throw new Error('Manifesto com slug inválido.')
  }
  if (template !== 'platformer' && template !== 'empty') {
    throw new Error('Manifesto com template desconhecido.')
  }
  if (typeof entry !== 'string' || !entry.trim()) {
    throw new Error('Manifesto sem entry.')
  }
  return {
    version: MANIFEST_VERSION,
    name: name.trim(),
    slug: slug.trim().toLowerCase(),
    template,
    engine: typeof engine === 'string' ? engine : ENGINE_VERSION,
    entry: entry.trim(),
    assets:
      Array.isArray(assets) ? assets.filter((a): a is string => typeof a === 'string') : [],
    createdAt: typeof createdAt === 'string' ? createdAt : new Date().toISOString(),
    updatedAt: typeof updatedAt === 'string' ? updatedAt : new Date().toISOString(),
  }
}