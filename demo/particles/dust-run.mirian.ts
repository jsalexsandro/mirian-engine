// Mirian Particle v1 — partícula por dados da Mirian Engine (editável)
// Voluta de poeira ao andar: sai para trás-cima, envelhecendo do tom claro
// para o escuro em 3 passos (gradient) enquanto encolhe (shrink).
import type { ParticleDef } from '../../src/core/particle/particle-data.ts'

const dustRun: ParticleDef = {
  version: 1,
  name: 'dust-run',
  colors: ['#9fb0cf', '#6f84ab', '#39455f'],
  size: { min: 2, max: 4 },
  speed: { min: 25, max: 55 },
  life: { min: 0.28, max: 0.45 },
  angle: { min: 200, max: 215 },
  gravity: 90,
  shrink: true,
  count: 1,
  gradient: { from: '#9fb0cf', to: '#39455f', steps: 3 },
}

export default dustRun