import type { ProjectManifest, ProjectTemplate } from './manifest.ts'

export interface ProjectFile {
  path: string
  content: string
}

export interface StoredProject {
  manifest: ProjectManifest
  files: ProjectFile[]
  updatedAt: string
}

export interface ProjectSummary {
  slug: string
  name: string
  template: ProjectTemplate | null
  updatedAt: string
  assets: string[]
}

const BASE = '/api/projects'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Não foi possível falar com o servidor. Rode `npm run studio`.', 0)
  }
  let data: unknown = null
  try {
    data = await res.json()
  } catch {
    // resposta sem corpo JSON
  }
  if (!res.ok) {
    const message =
      data !== null &&
      typeof data === 'object' &&
      'error' in data &&
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Erro HTTP ${res.status}`
    throw new ApiError(message, res.status)
  }
  return data as T
}

function toStoredFromSummary(s: ProjectSummary): StoredProject {
  const template: ProjectTemplate = s.template === 'platformer' || s.template === 'empty' ? s.template : 'empty'
  const ts = s.updatedAt
  const manifest: ProjectManifest = {
    version: 1,
    name: s.name || s.slug,
    slug: s.slug,
    template,
    engine: '',
    entry: 'main.ts',
    assets: s.assets,
    createdAt: ts,
    updatedAt: ts,
  }
  return { manifest, files: [], updatedAt: ts }
}

/** Cliente da API de projetos (Node + disco em `content/`). */
export const projectStore = {
  async list(): Promise<StoredProject[]> {
    const summaries = await request<ProjectSummary[]>('GET', '')
    return summaries.map(toStoredFromSummary)
  },

  async get(slug: string): Promise<StoredProject | null> {
    try {
      return await request<StoredProject>('GET', `/${slug}`)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null
      throw err
    }
  },

  async create(project: StoredProject): Promise<StoredProject> {
    return request<StoredProject>('POST', '', {
      slug: project.manifest.slug,
      files: project.files,
    })
  },

  async readFile(slug: string, path: string): Promise<ProjectFile | null> {
    try {
      return await request<ProjectFile>('GET', `/${slug}/files/${path}`)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null
      throw err
    }
  },

  async saveFile(slug: string, file: ProjectFile): Promise<void> {
    await request<{ path: string }>('PUT', `/${slug}/files/${file.path}`, { content: file.content })
  },

  async remove(slug: string): Promise<void> {
    await request<{ ok: boolean }>('DELETE', `/${slug}`)
  },
}