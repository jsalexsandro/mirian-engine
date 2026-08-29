// Mirian Particle v1 - slime land splash (edit with care)
import type { ParticleDef } from '../../src/core/particle/particle-data.ts'

const particle: ParticleDef = {
  version: 1,
  name: 'slime-land',
  colors: ['#8af0b5', '#3ecb77', '#1f8a4c'],
  size: { min: 2, max: 5 },
  speed: { min: 60, max: 160 },
  life: { min: 0.3, max: 0.6 },
  angle: { min: -55, max: 55 },
  gravity: 420,
  count: 8,
  gradient: { from: '#8af0b5', to: '#1f8a4c', steps: 3 },
}

export default particle