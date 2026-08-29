import type { Renderer } from '../platform.ts'
import type {
  ParticleDef,
  ParticleGradient,
  ParticleRange,
} from './particle-data.ts'
import { gradientT, lerpColor } from './particle-data.ts'

export interface ParticleEmitOptions {
  count?: number
  ox?: number
  oy?: number
  /** Ângulo da velocidade (rad, +x direita, -y cima). */
  angle?: ParticleRange
  speed?: ParticleRange
  /** Aceleração vertical (px/s², positivo puxa para baixo). */
  gravity?: number
  /** Fração da velocidade removida por segundo (0 = sem arrasto). */
  drag?: number
  life?: ParticleRange
  size?: ParticleRange
  colors?: string[]
  /** Encolhe até 0 junto com a vida (padrão true). */
  shrink?: boolean
  /** Cor evolui ao longo da vida como um clipe de sprite. */
  gradient?: ParticleGradient
}

/** Controles de emissão de um def (direção/posição) — não fazem parte dos dados. */
export interface ParticleEmission {
  ox?: number
  oy?: number
  /** Espelha o ângulo do def horizontalmente (ex.: voluta p/ trás dos dois lados). */
  mirror?: boolean
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  lifeMax: number
  size: number
  size0: number
  color0: string
  color: string
  gravity: number
  drag: number
  shrink: boolean
  gradient: ParticleGradient | null
}

const DEG2RAD = Math.PI / 180

function rand(a: number, b: number): number {
  return a + Math.random() * (b - a)
}

/**
 * Emissor de partículas simples. É uma classe avulsa (não um Component):
 * o dono chama {@link update} no loop e {@link draw} no render.
 * `emit` usa opções avulsas (rad); `emitDef` usa um {@link ParticleDef} (script).
 */
export class ParticleEmitter {
  readonly particles: Particle[] = []
  readonly maxParticles: number

  constructor(maxParticles = 150) {
    this.maxParticles = maxParticles
  }

  get active(): number {
    return this.particles.length
  }

  emit(x: number, y: number, options: ParticleEmitOptions = {}): void {
    const angle = options.angle ?? { min: -Math.PI, max: Math.PI }
    const ox = options.ox ?? 0
    const oy = options.oy ?? 0
    this.spawn(
      x,
      y,
      angle.min,
      angle.max,
      options.count ?? 1,
      options.speed ?? { min: 0, max: 0 },
      options.gravity ?? 0,
      options.drag ?? 0,
      options.life ?? { min: 0.3, max: 0.5 },
      options.size ?? { min: 3, max: 5 },
      options.colors ?? ['#ffffff'],
      options.shrink ?? true,
      options.gradient ?? null,
      ox,
      oy
    )
  }

  emitDef(
    x: number,
    y: number,
    def: ParticleDef,
    emission: ParticleEmission = {}
  ): void {
    let aMin = def.angle.min * DEG2RAD
    let aMax = def.angle.max * DEG2RAD
    if (emission.mirror) {
      // espelho horizontal: 180° - ângulo (em rad: π - a)
      const tmp = Math.PI - aMin
      aMax = Math.PI - aMax
      aMin = tmp
    }
    this.spawn(
      x,
      y,
      Math.min(aMin, aMax),
      Math.max(aMin, aMax),
      def.count ?? 1,
      def.speed,
      def.gravity,
      def.drag ?? 0,
      def.life,
      def.size,
      def.colors,
      def.shrink ?? true,
      def.gradient ?? null,
      emission.ox ?? 0,
      emission.oy ?? 0
    )
  }

  private spawn(
    x: number,
    y: number,
    angleMin: number,
    angleMax: number,
    count: number,
    speed: ParticleRange,
    gravity: number,
    drag: number,
    life: ParticleRange,
    size: ParticleRange,
    colors: string[],
    shrink: boolean,
    gradient: ParticleGradient | null,
    ox: number,
    oy: number
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = rand(angleMin, angleMax)
      const s = rand(speed.min, speed.max)
      const lifeMax = rand(life.min, life.max)
      const size0 = rand(size.min, size.max)
      const color = colors[Math.floor(Math.random() * colors.length)] ?? '#ffffff'
      this.particles.push({
        x: x + ox,
        y: y + oy,
        vx: Math.cos(ang) * s,
        vy: Math.sin(ang) * s,
        life: lifeMax,
        lifeMax,
        size: size0,
        size0,
        color0: color,
        color,
        gravity,
        drag,
        shrink,
        gradient,
      })
    }

    const overflow = this.particles.length - this.maxParticles
    if (overflow > 0) this.particles.splice(0, overflow)
  }

  clear(): void {
    this.particles.length = 0
  }

  update(dt: number): void {
    if (dt <= 0) return
    const list = this.particles
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]!
      p.life -= dt
      if (p.life <= 0) {
        list.splice(i, 1)
        continue
      }
      p.vy += p.gravity * dt
      if (p.drag > 0) {
        const f = Math.max(0, 1 - p.drag * dt)
        p.vx *= f
        p.vy *= f
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.shrink) p.size = p.size0 * Math.max(0, p.life / p.lifeMax)
      if (p.gradient) {
        const g = p.gradient
        const u = gradientT(
          1 - p.life / p.lifeMax,
          g.steps,
          g.loop
        )
        p.color = lerpColor(g.from, g.to, u)
      }
    }
  }

  draw(renderer: Renderer): void {
    for (const p of this.particles) {
      const r = Math.max(1, p.size)
      renderer.fillRect(p.x - r / 2, p.y - r / 2, r, r, p.color)
    }
  }
}