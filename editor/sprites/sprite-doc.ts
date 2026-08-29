import {
  assertValidSprite,
  isHexColor,
  spriteSize,
  type PixelSpriteData,
  type SpriteAnimation,
} from '../../src/core/sprite/sprite-data.ts'
import { spriteToScript } from '../../src/core/sprite/sprite-serializer.ts'

export const TRANSPARENT = '.'

export type SpriteDoc = PixelSpriteData

/** Char // transparente jamais pode entrar na palette. */
const FORBIDDEN_CHAR = '.'

const CHAR_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

export function cloneSprite(sprite: PixelSpriteData): PixelSpriteData {
  return {
    ...sprite,
    palette: { ...sprite.palette },
    frames: sprite.frames.map((f) => ({ rows: [...f.rows] })),
    animations: sprite.animations
      ? Object.fromEntries(
          Object.entries(sprite.animations).map(([name, clip]) => [
            name,
            { ...clip, frames: [...clip.frames] },
          ])
        )
      : undefined,
  }
}

/** Expande #rgb → #rrggbb (cor de input color / canvas). */
export function normalizeHex(hex: string): string {
  const h = hex.slice(1)
  if (h.length === 3) {
    return `#${h.split('').map((c) => c + c).join('')}`
  }
  return `#${h.toLowerCase()}`
}

/** Negativo de um sprite placeholder (grade transparente + 1ª cor). */
export function newSprite(name: string, width = 16, height = 16): SpriteDoc {
  const rows = Array.from({ length: height }, () => '.'.repeat(width))
  return {
    version: 1,
    name,
    palette: { A: '#f6c445' },
    frames: [{ rows }],
  }
}

export function charAt(
  sprite: SpriteDoc,
  frameIndex: number,
  x: number,
  y: number
): string {
  const row = sprite.frames[frameIndex]?.rows[y]
  return row?.[x] ?? TRANSPARENT
}

/** Próximo char livre da palette na pool padrão (ou `null` se lotada). */
export function nextPaletteChar(sprite: SpriteDoc): string | null {
  for (const c of CHAR_POOL) {
    if (!(c in sprite.palette)) return c
  }
  return null
}

function assertChar(sprite: SpriteDoc, char: string): void {
  if (char === TRANSPARENT) return
  if (char.length !== 1) throw new Error('Char da palette precisa ser um único caractere.')
  if (char in sprite.palette) return
  throw new Error(`Char "${char}" fora da palette.`)
}

function setRowChar(rows: string[], x: number, y: number, char: string): string[] {
  const row = rows[y]
  if (row === undefined) throw new Error('Coordenada fora do frame.')
  if (x < 0 || x >= row.length) throw new Error('Coordenada fora do frame.')
  const next = rows.map((r) => r)
  next[y] = row.slice(0, x) + char + row.slice(x + 1)
  return next
}

export function setPixel(
  sprite: SpriteDoc,
  frameIndex: number,
  x: number,
  y: number,
  char: string
): SpriteDoc {
  assertChar(sprite, char)
  const frame = sprite.frames[frameIndex]
  if (!frame) throw new Error(`Frame ${frameIndex} não existe.`)
  const rows = setRowChar(frame.rows, x, y, char)
  return withFrame(sprite, frameIndex, rows)
}

function withFrame(sprite: SpriteDoc, frameIndex: number, rows: string[]): SpriteDoc {
  const frames = sprite.frames.map((f, i) => (i === frameIndex ? { rows } : { rows: [...f.rows] }))
  return { ...sprite, frames }
}

/** Flood fill: troca a área contígua da cor do pixel alvo por `char`. */
export function floodFill(
  sprite: SpriteDoc,
  frameIndex: number,
  x: number,
  y: number,
  char: string
): SpriteDoc {
  assertChar(sprite, char)
  const frame = sprite.frames[frameIndex]
  if (!frame) throw new Error(`Frame ${frameIndex} não existe.`)
  const width = frame.rows[0]?.length ?? 0
  const height = frame.rows.length
  if (width === 0) return sprite
  if (x < 0 || y < 0 || x >= width || y >= height) return sprite
  const target = charAt(sprite, frameIndex, x, y)
  if (target === char) return sprite
  const grid = frame.rows.map((r) => r.split(''))
  const stack: Array<[number, number]> = [[x, y]]
  while (stack.length > 0) {
    const [cx, cy] = stack.pop()!
    if (cx < 0 || cy < 0 || cx >= width || cy >= height) continue
    const cell = grid[cy]![cx]!
    if (cell !== target) continue
    grid[cy]![cx] = char
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1])
  }
  return withFrame(sprite, frameIndex, grid.map((g) => g.join('')))
}

export function addFrame(sprite: SpriteDoc): SpriteDoc {
  const rows = sprite.frames[0]?.rows.map((r) => '.'.repeat(r.length)) ?? []
  return { ...sprite, frames: [...sprite.frames.map((f) => ({ rows: [...f.rows] })), { rows }] }
}

export function dupFrame(sprite: SpriteDoc, frameIndex: number): SpriteDoc {
  const frame = sprite.frames[frameIndex]
  if (!frame) throw new Error(`Frame ${frameIndex} não existe.`)
  const frames = sprite.frames.map((f) => ({ rows: [...f.rows] }))
  frames.splice(frameIndex + 1, 0, { rows: [...frame.rows] })
  return { ...sprite, frames }
}

export function removeFrame(sprite: SpriteDoc, frameIndex: number): SpriteDoc {
  if (sprite.frames.length <= 1) throw new Error('Um sprite precisa de ao menos 1 frame.')
  const frame = sprite.frames[frameIndex]
  if (!frame) throw new Error(`Frame ${frameIndex} não existe.`)
  const frames = sprite.frames.filter((_, i) => i !== frameIndex).map((f) => ({ rows: [...f.rows] }))
  const animations = adjustClipsAfterRemove(sprite.animations ?? {}, frameIndex, frames.length)
  return { ...sprite, frames, animations }
}

export function moveFrame(
  sprite: SpriteDoc,
  frameIndex: number,
  dir: -1 | 1
): SpriteDoc {
  if (frameIndex < 0 || frameIndex >= sprite.frames.length) return sprite
  const to = frameIndex + dir
  if (to < 0 || to >= sprite.frames.length) return sprite
  const frames = sprite.frames.map((f) => ({ rows: [...f.rows] }))
  const [moved] = frames.splice(frameIndex, 1)
  frames.splice(to, 0, moved!)
  return { ...sprite, frames }
}

function adjustClipsAfterRemove(
  animations: NonNullable<PixelSpriteData['animations']>,
  removed: number,
  frameCount: number
): PixelSpriteData['animations'] {
  const next: NonNullable<PixelSpriteData['animations']> = {}
  for (const [name, clip] of Object.entries(animations)) {
    const frames = clip.frames
      .filter((i) => i !== removed)
      .map((i) => (i > removed ? i - 1 : i))
    if (frames.length > 0) {
      const c: SpriteAnimation = { frames }
      if (clip.fps !== undefined) c.fps = clip.fps
      if (clip.loop !== undefined) c.loop = clip.loop
      next[name] = c
    } else if (name === 'default') {
      // O clipe `default` é "sincronizado com a sequência inteira de frames"
      // (UX R2): se a remoção esvazia ele, re-cria sobre os frames restantes
      // em vez de dropar — mantém o round-trip válido e coerente com o editor.
      const c: SpriteAnimation = { frames: Array.from({ length: frameCount }, (_, i) => i) }
      if (clip.fps !== undefined) c.fps = clip.fps
      if (clip.loop !== undefined) c.loop = clip.loop
      next[name] = c
    }
  }
  return Object.keys(next).length > 0 ? next : undefined
}

export function setPaletteColor(sprite: SpriteDoc, char: string, color: string): SpriteDoc {
  if (char === FORBIDDEN_CHAR) throw new Error(`"${TRANSPARENT}" é a transparência.`)
  if (char.length !== 1) throw new Error('Char da palette precisa ser um único caractere.')
  if (!isHexColor(color)) throw new Error(`Cor inválida: "${color}".`)
  if (!(char in sprite.palette)) throw new Error(`Char "${char}" não está na palette.`)
  return { ...sprite, palette: { ...sprite.palette, [char]: normalizeHex(color) } }
}

export function addPaletteChar(sprite: SpriteDoc, char: string, color: string): SpriteDoc {
  if (char === FORBIDDEN_CHAR) throw new Error(`"${TRANSPARENT}" é a transparência.`)
  if (char.length !== 1) throw new Error('Char da palette precisa ser um único caractere.')
  if (char in sprite.palette) throw new Error(`Char "${char}" já está na palette.`)
  if (!isHexColor(color)) throw new Error(`Cor inválida: "${color}".`)
  return { ...sprite, palette: { ...sprite.palette, [char]: normalizeHex(color) } }
}

export function removePaletteChar(sprite: SpriteDoc, char: string): SpriteDoc {
  if (char === FORBIDDEN_CHAR) return sprite
  if (!(char in sprite.palette)) throw new Error(`Char "${char}" não está na palette.`)
  if (Object.keys(sprite.palette).length <= 1) {
    throw new Error('A palette precisa de ao menos uma cor.')
  }
  const palette = { ...sprite.palette }
  delete palette[char]
  const frames = sprite.frames.map((f) => ({
    rows: f.rows.map((r) => r.split('').map((c) => (c === char ? TRANSPARENT : c)).join('')),
  }))
  return { ...sprite, palette, frames }
}

export function setClip(
  sprite: SpriteDoc,
  name: string,
  clip: SpriteAnimation
): SpriteDoc {
  if (!name.trim()) throw new Error('Dê um nome ao clipe.')
  const animations = sprite.animations ? Object.fromEntries(Object.entries(sprite.animations)) : {}
  return { ...sprite, animations: { ...animations, [name]: { ...clip, frames: [...clip.frames] } } }
}

export function removeClip(sprite: SpriteDoc, name: string): SpriteDoc {
  if (!sprite.animations || !(name in sprite.animations)) return sprite
  const animations = Object.fromEntries(Object.entries(sprite.animations).filter(([n]) => n !== name))
  return { ...sprite, animations: Object.keys(animations).length > 0 ? animations : undefined }
}

/** Clipe `default` sincronizado com a sequência inteira de frames (UX R2). */
export function defaultClip(sprite: SpriteDoc, fps = 12, loop = true): SpriteDoc {
  const frames = sprite.frames.map((_, i) => i)
  const current = sprite.animations?.default
  const clip: SpriteAnimation = { frames, fps: current?.fps ?? fps, loop: current?.loop ?? loop }
  return setClip(sprite, 'default', clip)
}

export function toScript(sprite: SpriteDoc, importSpecifier = 'mirian-engine'): string {
  return spriteToScript(sprite, { importSpecifier })
}

/* ---------- parse (abertura de .mirian.ts) ---------- */

/**
 * Extrai o literal `{ ... }` do `const sprite = { ... }` do arquivo. O
 * `.mirian.ts` emitido é TypeScript e não roda direto no browser, então
 * abrimos **os dados**, não o módulo: scanning balanceado de chaves,
 * respeitando strings.
 */
function findObjectLiteral(text: string): string | null {
  const constIdx = text.indexOf('const ')
  if (constIdx === -1) return null
  const eqIdx = text.indexOf('=', constIdx + 'const '.length)
  if (eqIdx === -1) return null
  let i = eqIdx + 1
  while (i < text.length && ' \t\r\n'.includes(text[i]!)) i++
  if (text[i] !== '{') return null
  const start = i
  let depth = 0
  let quote: string | null = null
  for (; i < text.length; i++) {
    const c = text[i]!
    if (quote !== null) {
      if (c === '\\') {
        i++
        continue
      }
      if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'") {
      quote = c
      continue
    }
    if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) return text.slice(start, i + 1)
    }
  }
  return null
}

/**
 * Converte o literal (chaves de objeto podem vir sem aspas no TS emitido)
 * em JSON puro — sem `eval`. Strings são preservadas; `id:` fora de strings
 * vira `"id":`.
 */
function objectLiteralToJson(literal: string): string {
  let out = ''
  let i = 0
  while (i < literal.length) {
    const c = literal[i]!
    if (c === '"' || c === "'") {
      const quote = c
      let end = i + 1
      while (end < literal.length) {
        if (literal[end] === '\\') end += 2
        else if (literal[end] === quote) {
          end++
          break
        } else end++
      }
      const raw = literal.slice(i, end)
      out += quote === '"' ? raw : JSON.stringify(raw.slice(1, -1))
      i = end
      continue
    }
    if (c === ',') {
      let k = i + 1
      while (k < literal.length && ' \t\r\n'.includes(literal[k]!)) k++
      if (literal[k] === '}' || literal[k] === ']') {
        i++
        continue
      }
      out += c
      i++
      continue
    }
    if (/[A-Za-z_$]/.test(c)) {
      let end = i
      while (end < literal.length && /[A-Za-z0-9_$]/.test(literal[end]!)) end++
      let j = end
      while (j < literal.length && ' \t\r\n'.includes(literal[j]!)) j++
      if (literal[j] === ':') {
        out += JSON.stringify(literal.slice(i, end))
        out += ':'
        i = j + 1
      } else {
        out += literal.slice(i, end)
        i = end
      }
      continue
    }
    out += c
    i++
  }
  return out
}

/** Abre um `.mirian.ts`: extrai o sprite e valida (round-trip do core). */
export function parseSpriteScript(text: string): SpriteDoc {
  const literal = findObjectLiteral(text)
  if (literal === null) {
    throw new Error('Não encontrei o sprite no arquivo (esperava `const … = { … }`).')
  }
  let value: unknown
  try {
    value = JSON.parse(objectLiteralToJson(literal))
  } catch {
    throw new Error('O objeto do sprite não é um literal de dados válido.')
  }
  try {
    assertValidSprite(value)
  } catch (err) {
    throw new Error(
      `Sprite inválido: ${err instanceof Error ? err.message : 'dados não reconhecidos'}`
    )
  }
  return value
}

/** Dimensões do frame `frameIndex` do doc (via core). */
export function docSize(sprite: SpriteDoc, frameIndex = 0): { width: number; height: number } {
  return spriteSize(sprite, frameIndex)
}

export function docName(sprite: SpriteDoc): string {
  return sprite.name
}