import { btn, dialog, field, h, selectInput, textInput } from '../app/ui.ts'
import {
  PROJECT_TEMPLATES,
  type ProjectTemplate,
  slugify,
  validateProjectName,
  validateSlug,
} from './manifest.ts'

export interface ProjectInput {
  name: string
  slug: string
  template: ProjectTemplate
}

export interface ProjectWizardOpts {
  onCreate: (input: ProjectInput) => Promise<void> | void
}

export function openWizard(opts: ProjectWizardOpts): void {
  const nameInput = textInput({
    placeholder: 'Ex.: Meu Primeiro Jogo',
    autofocus: true,
  })
  const slugInput = textInput({ placeholder: 'meu-primeiro-jogo' })
  const templateSelect = selectInput<ProjectTemplate>({
    options: PROJECT_TEMPLATES.map((t) => ({
      value: t,
      label: t === 'platformer' ? 'Platformer (recomendado)' : 'Vazio (só boot)',
    })),
    value: 'platformer',
  })

  const folderPreview = h('span', { class: 'ds-field__path' })
  const updateFolder = () => {
    folderPreview.textContent = `content/${slugInput.value.trim() || '<slug>'}`
  }
  updateFolder()

  nameInput.addEventListener('input', () => {
    if (slugInput.dataset.touched !== 'true') {
      slugInput.value = slugify(nameInput.value)
      updateFolder()
    }
  })
  slugInput.addEventListener('input', () => {
    slugInput.dataset.touched = 'true'
    updateFolder()
  })

  const error = h('span', { class: 'wizard__error' })

  let handle: { close: () => void } = { close: () => undefined }

  function submit(): void {
    const name = nameInput.value.trim()
    const slug = slugInput.value.trim().toLowerCase()
    const nameErr = validateProjectName(name)
    if (nameErr) {
      error.textContent = nameErr
      nameInput.focus()
      return
    }
    const slugErr = validateSlug(slug)
    if (slugErr) {
      error.textContent = slugErr
      slugInput.focus()
      return
    }
    error.textContent = ''
    void Promise.resolve(opts.onCreate({ name, slug, template: templateSelect.value as ProjectTemplate })).then(
      () => handle.close()
    )
  }

  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submit()
  })

  handle = dialog({
    title: 'Novo projeto',
    icon: 'plus',
    width: 460,
    children: [
      field({ label: 'Nome do projeto', control: nameInput }),
      field({ label: 'Slug (pasta e identidade do projeto)', control: slugInput, hint: folderPreview }),
      field({ label: 'Template', control: templateSelect }),
      error,
    ],
    actions: [
      btn({ label: 'Cancelar', onclick: () => handle.close() }),
      btn({ variant: 'primary', icon: 'check', label: 'Criar projeto', onclick: submit }),
    ],
  })

  nameInput.focus()
}