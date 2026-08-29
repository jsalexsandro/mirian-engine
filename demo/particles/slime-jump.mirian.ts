// Mirian Particle v1 - slime jump splash (edit with care)
import type { ParticleDef } from '../../src/core/particle/particle-data.ts'

const particle: ParticleDef = {
  version: 1,
  name: 'slime-jump',
  colors: ['#8af0b5', '#3ecb77', '#1f8a4c'],
  size: { min: 2, max: 4 },
  speed: { min: 50, max: 120 },
  life: { min: 0.25, max: 0.5 },
  angle: { min: 70, max: 110 },
  gravity: 380,
  count: 6,
  gradient: { from: '#8af0b5', to: '#1f8a4c', steps: 3 },
}

export default particle