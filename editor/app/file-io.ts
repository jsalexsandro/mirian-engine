/**
 * IO de arquivos no navegador (v1: File input + download; save no disco via
 * Node fica para uma rodada posterior).
 */

export interface OpenFileResult {
  name: string
  text: string
}

let picker: HTMLInputElement | null = null

function ensurePicker(accept?: string): HTMLInputElement {
  if (!picker) {
    picker = document.createElement('input')
    picker.type = 'file'
    picker.style.display = 'none'
    document.body.appendChild(picker)
  }
  if (accept) picker.accept = accept
  return picker
}

/** Abre um arquivo pelo seletor nativo e devolve nome + conteúdo de texto. */
export function openTextFile(accept?: string): Promise<OpenFileResult | null> {
  return new Promise((resolve) => {
    const input = ensurePicker(accept)
    const fire = () => {
      const file = input.files?.[0]
      if (!file) {
        resolve(null)
        return
      }
      void file.text().then((text) => resolve({ name: file.name, text }))
    }
    input.onchange = fire
    input.click()
  })
}

export function downloadText(filename: string, text: string, mime = 'text/plain'): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadJson(filename: string, value: unknown): void {
  downloadText(filename, JSON.stringify(value, null, 2) + '\n', 'application/json')
}