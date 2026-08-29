// Mirian Particle v1 — partícula por dados da Mirian Engine (editável)
// Descarga de poeira ao saltar: cunha aberta para cima, tom claro virando
// escuro em 4 passos (gradient).
import type { ParticleDef } from '../../src/core/particle/particle-data.ts'

const dustJump: ParticleDef = {
  version: 1,
  name: 'dust-jump',
  colors: ['#c8d4e8', '#9fb0cf', '#6f84ab'],
  size: { min: 2, max: 6 },
  speed: { min: 40, max: 90 },
  life: { min: 0.3, max: 0.55 },
  angle: { min: -135, max: -45 },
  gravity: 220,
  shrink: true,
  count: 7,
  gradient: { from: '#c8d4e8', to: '#39455f', steps: 4 },
}

export default dustJump