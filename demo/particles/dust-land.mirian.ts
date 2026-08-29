// Mirian Particle v1 — partícula por dados da Mirian Engine (editável)
// Descarga de poeira ao aterrissar: cunha mais aberta que a do salto,
// com velocidade menor e vida mais curta.
import type { ParticleDef } from '../../src/core/particle/particle-data.ts'

const dustLand: ParticleDef = {
  version: 1,
  name: 'dust-land',
  colors: ['#c8d4e8', '#9fb0cf', '#6f84ab'],
  size: { min: 2, max: 5 },
  speed: { min: 25, max: 60 },
  life: { min: 0.25, max: 0.42 },
  angle: { min: -144, max: -36 },
  gravity: 150,
  shrink: true,
  count: 6,
  gradient: { from: '#c8d4e8', to: '#39455f', steps: 3 },
}

export default dustLand