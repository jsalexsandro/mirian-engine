import type { ParticleDef, ParticleGradient, ParticleRange } from './particle-data.ts'
import { PARTICLE_VERSION } from './particle-data.ts'

export interface ParticleToScriptOptions {
  /**
   * Import usado no arquivo gerado (default `'mirian-engine'`; na demo
   * usamos o caminho relativo ao `src`).
   */
  importSpecifier?: string
}

/** Reduz ruído de float preservando até 6 casas (defs têm números limpos). */
function num(value: number): string {
  return Number(value.toFixed(6)).toString()
}

function emitRange(r: ParticleRange, indent: number): string {
  const pad = '  '.repeat(indent)
  return `{\n${pad}  min: ${num(r.min)},\n${pad}  max: ${num(r.max)},\n${pad}}`
}

function emitGradient(g: ParticleGradient, indent: number): string {
  const pad = '  '.repeat(indent)
  const parts = [
    `from: ${JSON.stringify(g.from)}`,
    `to: ${JSON.stringify(g.to)}`,
  ]
  if (g.steps !== undefined) parts.push(`steps: ${g.steps}`)
  if (g.loop !== undefined) parts.push(`loop: ${String(g.loop)}`)
  const inner = parts.join(',\n' + pad + '  ')
  return `{\n${pad}  ${inner}\n${pad}}`
}

/** Emite um `.mirian.ts` determinístico (editável à mão, parâmetro por parâmetro). */
export function particleToScript(
  def: ParticleDef,
  options: ParticleToScriptOptions = {}
): string {
  const specifier = options.importSpecifier ?? 'mirian-engine'
  const pad = '  '
  const parts = [
    `version: ${PARTICLE_VERSION}`,
    `name: ${JSON.stringify(def.name)}`,
    `colors: ${JSON.stringify(def.colors)}`,
    `size: ${emitRange(def.size, 1)}`,
    `speed: ${emitRange(def.speed, 1)}`,
    `life: ${emitRange(def.life, 1)}`,
    `angle: ${emitRange(def.angle, 1)}`,
    `gravity: ${num(def.gravity)}`,
  ]
  if (def.drag !== undefined) parts.push(`drag: ${num(def.drag)}`)
  if (def.shrink !== undefined) parts.push(`shrink: ${String(def.shrink)}`)
  if (def.count !== undefined) parts.push(`count: ${def.count}`)
  if (def.gradient) parts.push(`gradient: ${emitGradient(def.gradient, 1)}`)

  const inner = parts.join(',\n' + pad)
  const body = `{\n${pad}${inner}\n}`

  const lines: string[] = []
  lines.push(
    `// Mirian Particle v${PARTICLE_VERSION} — partícula por dados da Mirian Engine (editável)`
  )
  lines.push(`import type { ParticleDef } from '${specifier}'`)
  lines.push('')
  lines.push(`const particle: ParticleDef = ${body}`)
  lines.push('')
  lines.push('export default particle')
  lines.push('')
  return lines.join('\n')
}