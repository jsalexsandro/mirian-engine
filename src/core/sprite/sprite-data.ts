export const SPRITE_VERSION = 1 as const

/**
 * Sprites são scripts: cada frame é um grid de caracteres, um char por
 * pixel. `.` = transparente; qualquer outro char resolve na `palette`.
 * Resolução livre (16px, 32px... depende do jogo) — o grid é a própria arte.
 */
export interface SpriteFrame {
  rows: string[]
}

/** char → cor hex (`#rgb` ou `#rrggbb`) */
export type SpritePalette = Record<string, string>

/**
 * Um clipe de animação: `frames` são índices no array `frames` do sprite
 * (na ordem de reprodução — permite reusar/reordenar), fps e loop por clipe.
 */
export interface SpriteAnimation {
  frames: number[]
  fps?: number
  loop?: boolean
}

export interface PixelSpriteData {
  version: typeof SPRITE_VERSION
  name: string
  palette: SpritePalette
  frames: SpriteFrame[]
  animations?: Record<string, SpriteAnimation>
}

export interface SpriteValidateResult {
  valid: boolean
  errors: string[]
}

export interface SpriteSize {
  width: number
  height: number
}

const TRANSPARENT = '.'

type SpriteRecord = Record<string, unknown>

function isRecord(v: unknown): v is SpriteRecord {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function isHexColor(value: unknown): value is string {
  return (
    typeof value === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value)
  )
}

/**
 * Dimensões do primeiro frame (ou de um frame específico). Presume dado
 * validado — para grids de tamanhos inconsistentes use `validateSprite`.
 */
export function spriteSize(sprite: PixelSpriteData, frameIndex = 0): SpriteSize {
  const frame = sprite.frames[frameIndex]
  if (!frame || frame.rows.length === 0) return { width: 0, height: 0 }
  return { width: frame.rows[0]!.length, height: frame.rows.length }
}

export function validateSprite(input: unknown): SpriteValidateResult {
  const errors: string[] = []
  if (!isRecord(input)) return { valid: false, errors: ['sprite não é um objeto'] }

  if (input.version !== SPRITE_VERSION) errors.push('version')
  if (typeof input.name !== 'string' || input.name.length === 0) {
    errors.push('name deve ser um texto não vazio')
  }

  const palette = input.palette
  if (!isRecord(palette) || Object.keys(palette).length === 0) {
    errors.push('palette deve ter ao menos uma cor')
  } else {
    for (const [char, color] of Object.entries(palette)) {
      if (char.length !== 1) errors.push(`palette["${char}"] chave deve ter 1 char`)
      if (!isHexColor(color)) errors.push(`palette["${char}"] deve ser hex como "#f6c445"`)
    }
  }

  const frames = input.frames
  if (!Array.isArray(frames) || frames.length === 0) {
    errors.push('frames deve ter ao menos 1 frame')
    return { valid: errors.length === 0, errors }
  }

  let expected: SpriteSize | null = null
  frames.forEach((frame, i) => {
    if (!isRecord(frame) || !Array.isArray(frame.rows) || frame.rows.length === 0) {
      errors.push(`frames[${i}] precisa de rows não vazias`)
      return
    }
    const rows = frame.rows as string[]
    const width = rows[0]!.length
    rows.forEach((row, j) => {
      if (row.length === 0) errors.push(`frames[${i}].rows[${j}] vazio`)
      if (row.length !== width) {
        errors.push(`frames[${i}]: linhas com tamanhos diferentes`)
      }
    })
    const size: SpriteSize = { width, height: rows.length }
    if (expected) {
      if (size.width !== expected.width || size.height !== expected.height) {
        errors.push(`frames[${i}] difere do tamanho ${expected.width}x${expected.height}`)
      }
    } else {
      expected = size
    }
  })
  if (!expected) errors.push('frames sem tamanho válido')

  if (isRecord(palette)) {
    const chars = new Set(Object.keys(palette))
    frames.forEach((frame, i) => {
      if (!isRecord(frame) || !Array.isArray(frame.rows)) return
      for (const row of frame.rows as string[]) {
        for (const char of row) {
          if (char !== TRANSPARENT && !chars.has(char)) {
            errors.push(`frames[${i}] usa char "${char}" fora da palette`)
          }
        }
      }
    })
  }

  const animations = input.animations
  if (animations !== undefined) {
    if (!isRecord(animations)) {
      errors.push('animations precisa ser um objeto de clips')
    } else if (Object.keys(animations).length === 0) {
      errors.push('animations deve ter ao menos um clip')
    } else {
      for (const [name, clip] of Object.entries(animations)) {
        if (name.length === 0) errors.push('animations: nome de clip vazio')
        if (!isRecord(clip) || !Array.isArray(clip.frames) || clip.frames.length === 0) {
          errors.push(`animations.${name}: frames precisa ser uma lista não vazia`)
          continue
        }
        for (const idx of clip.frames as unknown[]) {
          if (typeof idx !== 'number' || !Number.isInteger(idx) || idx < 0 || idx >= frames.length) {
            errors.push(`animations.${name}: frame ${String(idx)} fora do range`)
          }
        }
        if ('fps' in clip && clip.fps !== undefined) {
          if (typeof clip.fps !== 'number' || clip.fps <= 0) {
            errors.push(`animations.${name}.fps deve ser > 0`)
          }
        }
        if ('loop' in clip && typeof clip.loop !== 'boolean') {
          errors.push(`animations.${name}.loop deve ser booleano`)
        }
      }
    }
  }

  return { valid: errors.length === 0, errors }
}

export function assertValidSprite(sprite: unknown): asserts sprite is PixelSpriteData {
  const r = validateSprite(sprite)
  if (!r.valid) throw new Error(`sprite inválido: ${r.errors.join('; ')}`)
}