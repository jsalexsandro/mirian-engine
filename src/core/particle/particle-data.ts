export const PARTICLE_VERSION = 1 as const

export interface ParticleRange {
  min: number
  max: number
}

/**
 * A "animação" da partícula ao longo da vida: a cor começa em `from` e vira
 * `to` no fim. `steps` discretiza a transição (retro, passos inteiros de cor);
 * `loop` faz a cor ir e voltar em ciclo pelo tempo de vida.
 */
export interface ParticleGradient {
  from: string
  to: string
  steps?: number
  loop?: boolean
}

/**
 * Partículas são scripts: cada def é um dado declarativo editável — sorteia
 * os ranges no nascimento, graus na autoria (convertidos para rad na emissão)
 * e o `gradient` anima a cor ao longo da vida, como um clipe de sprite.
 */
export interface ParticleDef {
  version: typeof PARTICLE_VERSION
  name: string
  /** Tom sorteado no nascimento da partícula. */
  colors: string[]
  /** Tamanho inicial (px). */
  size: ParticleRange
  /** Velocidade inicial (px/s). */
  speed: ParticleRange
  /** Tempo de vida (s). */
  life: ParticleRange
  /** Ângulo em graus (+x direita, -y cima). */
  angle: ParticleRange
  /** Aceleração vertical (px/s², positivo puxa para baixo). */
  gravity: number
  /** Fração da velocidade removida por segundo (0 = sem arrasto). */
  drag?: number
  /** Encolhe até 0 junto com a vida (padrão true). */
  shrink?: boolean
  /** Partículas por burst (padrão 1). */
  count?: number
  /** Cor evolui ao longo da vida (a "animação"). */
  gradient?: ParticleGradient
}

export interface ParticleValidateResult {
  valid: boolean
  errors: string[]
}

type Record = { [key: string]: unknown }

function isRecord(v: unknown): v is Record {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function isHexColor(value: unknown): value is string {
  return (
    typeof value === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value)
  )
}

function checkRange(
  errors: string[],
  input: Record,
  field: string,
  label: string,
  nonNegative = true
): ParticleRange | null {
  const value = input[field]
  if (!isRecord(value)) {
    errors.push(`${label} precisa ser { min, max }`)
    return null
  }
  const { min, max } = value
  if (typeof min !== 'number' || typeof max !== 'number') {
    errors.push(`${label}.min/.max devem ser números`)
    return null
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    errors.push(`${label}.min/.max devem ser finitos`)
    return null
  }
  if (nonNegative && min < 0) {
    errors.push("${label} deve ter 0 <= min <= max")
    return null
  }
  if (min > max) {
    errors.push(`${label} deve ter 0 <= min <= max`)
    return null
  }
  return { min, max }
}

export function validateParticle(input: unknown): ParticleValidateResult {
  const errors: string[] = []
  if (!isRecord(input)) return { valid: false, errors: ['particle não é um objeto'] }

  if (input.version !== PARTICLE_VERSION) errors.push('version')
  if (typeof input.name !== 'string' || input.name.length === 0) {
    errors.push('name deve ser um texto não vazio')
  }

  const colors = input.colors
  if (!Array.isArray(colors) || colors.length === 0) {
    errors.push('colors deve ter ao menos uma cor')
  } else {
    colors.forEach((color, i) => {
      if (!isHexColor(color)) errors.push(`colors[${i}] deve ser hex como "#f6c445"`)
    })
  }

  for (const r of ['size', 'speed', 'life'] as const) checkRange(errors, input, r, r)
  checkRange(errors, input, 'angle', 'angle', false)

  if (
    'gravity' in input &&
    (typeof input.gravity !== 'number' || !Number.isFinite(input.gravity))
  ) {
    errors.push('gravity deve ser um número')
  }

  if ('drag' in input && input.drag !== undefined) {
    if (typeof input.drag !== 'number' || !Number.isFinite(input.drag) || input.drag < 0) {
      errors.push('drag deve ser >= 0')
    }
  }

  if ('shrink' in input && typeof input.shrink !== 'boolean') {
    errors.push('shrink deve ser booleano')
  }

  if ('count' in input && input.count !== undefined) {
    if (
      typeof input.count !== 'number' ||
      !Number.isInteger(input.count) ||
      input.count < 1
    ) {
      errors.push('count deve ser inteiro >= 1')
    }
  }

  const gradient = input.gradient
  if (gradient !== undefined) {
    if (!isRecord(gradient)) {
      errors.push('gradient precisa ser { from, to }')
    } else {
      if (!isHexColor(gradient.from)) errors.push('gradient.from deve ser hex')
      if (!isHexColor(gradient.to)) errors.push('gradient.to deve ser hex')
      if ('steps' in gradient && gradient.steps !== undefined) {
        if (
          typeof gradient.steps !== 'number' ||
          !Number.isInteger(gradient.steps) ||
          gradient.steps < 1
        ) {
          errors.push('gradient.steps deve ser inteiro >= 1')
        }
      }
      if ('loop' in gradient && typeof gradient.loop !== 'boolean') {
        errors.push('gradient.loop deve ser booleano')
      }
    }
  }

  return { valid: errors.length === 0, errors }
}

export function assertValidParticle(
  particle: unknown
): asserts particle is ParticleDef {
  const r = validateParticle(particle)
  if (!r.valid) throw new Error(`particle inválido: ${r.errors.join('; ')}`)
}


/** `#rgb` → `#rrggbb` (presume cor válida). */
function expandHex(hex: string): string {
  if (hex.length === 4) {
    let out = '#'
    for (let i = 1; i < 4; i++) out += hex[i]!.repeat(2)
    return out
  }
  return hex.toLowerCase()
}

/**
 * Interpola `from` → `to` (hex) pelo t ∈ [0,1]. `steps` discretiza em degraus;
 * com `loop`, `t` percorre ida-e-volta (linear por período).
 */
export function gradientT(t: number, steps?: number, loop?: boolean): number {
  let u = Math.min(1, Math.max(0, t))
  if (loop) {
    u = (1 - Math.abs(1 - 2 * u)) * 2 // triângulo: 0→1→0 em duas passadas
    if (u > 1) u = 1
  }
  if (steps && steps > 1) {
    u = Math.round(u * (steps - 1)) / (steps - 1)
  }
  return u
}

export function lerpColor(from: string, to: string, t: number): string {
  const a = expandHex(from)
  const b = expandHex(to)
  const byteAt = (hex: string, offset: number): number =>
    parseInt(hex.slice(offset, offset + 2), 16)
  const mix = (lo: number, hi: number): string =>
    Math.round(lo + (hi - lo) * t)
      .toString(16)
      .padStart(2, '0')
  return `#${mix(byteAt(a, 1), byteAt(b, 1))}${mix(
    byteAt(a, 3),
    byteAt(b, 3)
  )}${mix(byteAt(a, 5), byteAt(b, 5))}`
}
