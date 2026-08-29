import type { PixelSpriteData, SpriteAnimation, SpritePalette } from './sprite-data.ts'
import { SPRITE_VERSION } from './sprite-data.ts'

export interface SpriteToScriptOptions {
  /**
   * Import usado no arquivo gerado (default `'mirian-engine'`; na demo
   * usamos o caminho relativo ao `src`).
   */
  importSpecifier?: string
}

/** Emite um `.mirian.ts` determinístico (editável à mão, pixel por pixel). */
export function spriteToScript(
  sprite: PixelSpriteData,
  options: SpriteToScriptOptions = {}
): string {
  const specifier = options.importSpecifier ?? 'mirian-engine'
  const lines: string[] = []
  lines.push(
    `// Mirian Sprite v${SPRITE_VERSION} — sprite por pixels da Mirian Engine (editável)`
  )
  lines.push(`import type { PixelSpriteData } from '${specifier}'`)
  lines.push('')
  lines.push(`const sprite: PixelSpriteData = ${emitSprite(canonical(sprite), 0)}`)
  lines.push('')
  lines.push('export default sprite')
  lines.push('')
  return lines.join('\n')
}

/** Reordena a palette e os clipes numa ordem canônica/stável. */
function canonical(sprite: PixelSpriteData): PixelSpriteData {
  const palette: SpritePalette = {}
  for (const key of Object.keys(sprite.palette).sort()) {
    const color = sprite.palette[key]
    if (color) palette[key] = color
  }
  const result: PixelSpriteData = {
    version: SPRITE_VERSION,
    name: sprite.name,
    palette,
    frames: sprite.frames.map((f) => ({ rows: [...f.rows] })),
  }
  if (sprite.animations) {
    const animations: Record<string, SpriteAnimation> = {}
    for (const name of Object.keys(sprite.animations).sort()) {
      const clip = sprite.animations[name]
      if (!clip) continue
      const c: SpriteAnimation = { frames: [...clip.frames] }
      if (clip.fps !== undefined) c.fps = clip.fps
      if (clip.loop !== undefined) c.loop = clip.loop
      animations[name] = c
    }
    result.animations = animations
  }
  return result
}

function emitSprite(value: PixelSpriteData, indent: number): string {
  const pad = '  '.repeat(indent)
  const parts = [
    `version: ${value.version}`,
    `name: ${JSON.stringify(value.name)}`,
    `palette: ${emitPalette(value.palette)}`,
    `frames: [${value.frames.map((f) => emitFrame(f, indent + 1)).join(', ')}]`,
  ]
  if (value.animations) {
    parts.push(`animations: ${emitAnimations(value.animations, indent + 1)}`)
  }
  const inner = parts.join(',\n' + pad + '  ')
  return `{\n${pad}  ${inner}\n${pad}}`
}

function emitAnimations(
  animations: Record<string, SpriteAnimation>,
  indent: number
): string {
  const pad = '  '.repeat(indent)
  const entries = Object.keys(animations)
    .sort()
    .map((name) => {
      const clip = animations[name]
      if (!clip) return ''
      return `${JSON.stringify(name)}: ${emitClip(clip)}`
    })
    .filter((x) => x.length > 0)
  const inner = entries.join(',\n' + pad + '  ')
  return `{\n${pad}  ${inner}\n${pad}}`
}

function emitClip(clip: SpriteAnimation): string {
  const parts: string[] = [`frames: [${clip.frames.join(', ')}]`]
  if (clip.fps !== undefined) parts.push(`fps: ${clip.fps}`)
  if (clip.loop !== undefined) parts.push(`loop: ${String(clip.loop)}`)
  return `{ ${parts.join(', ')} }`
}

function emitPalette(palette: SpritePalette): string {
  const entries = Object.entries(palette)
  if (entries.length === 0) return '{}'
  const inner = entries
    .map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`)
    .join(', ')
  return `{ ${inner} }`
}

function emitFrame(frame: { rows: string[] }, indent: number): string {
  const pad = '  '.repeat(indent)
  const rows = frame.rows.map((r) => JSON.stringify(r)).join(',\n' + pad + '    ')
  return `{\n${pad}  rows: [\n${pad}    ${rows},\n${pad}  ]}`
}