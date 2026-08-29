import { AABB } from '../aabb.ts'
import { Entity } from '../entity.ts'
import { AABBCollider, PhysicsWorld } from '../physics.ts'
import { Scene } from '../scene.ts'
import { Vec2 } from '../vec2.ts'
import { distSq } from './steer.ts'

export interface SenseOptions {
  /** Alcance do sensor em px (padrao 128). */
  range?: number
  /** Exige linha de visao limpa ate o alvo (padrao false). */
  lineOfSight?: boolean
  /** Coliders usados no teste de visao (padrao: solidos da cena). */
  solids?: readonly AABBCollider[]
}

/** Primeira entity da cena com o nome dado (atalho de findByName). */
export function findNamed(scene: Scene, name: string): Entity | null {
  return scene.findByName(name)
}

/** Coliders solidos que nao sao corpos rigidos (obstaculos estaticos). */
export function solidsOfScene(scene: Scene | null): readonly AABBCollider[] {
  return scene ? PhysicsWorld.solidsOf(scene) : []
}

/** O alvo esta em alcance (e, se pedido, com linha de visao). */
export function canSee(
  self: Entity,
  target: Entity,
  options: SenseOptions = {}
): boolean {
  const range = options.range ?? 128
  if (distSq(self.position, target.position) > range * range) return false
  if (!options.lineOfSight) return true
  const solids = options.solids ?? solidsOfScene(self.scene)
  return lineOfSightClear(self.position, target.position, solids)
}

/**
 * Ha colider solido cruzando o segmento from->to? Teste segmento vs AABB
 * (slab method), sem amostragem, tolerante a segmentos degenerados.
 */
export function lineOfSightClear(
  from: Vec2,
  to: Vec2,
  solids: readonly AABBCollider[] = []
): boolean {
  for (const solid of solids) {
    if (segmentIntersectsAABB(from, to, solid.getAABB())) return false
  }
  return true
}

function segmentIntersectsAABB(from: Vec2, to: Vec2, box: AABB): boolean {
  const dx = to.x - from.x
  const dy = to.y - from.y
  let tmin = 0
  let tmax = 1

  const axis = (d: number, v0: number, lo: number, hi: number): boolean => {
    if (Math.abs(d) < 1e-12) return v0 >= lo && v0 <= hi
    let t1 = (lo - v0) / d
    let t2 = (hi - v0) / d
    if (t1 > t2) {
      const tmp = t1
      t1 = t2
      t2 = tmp
    }
    tmin = Math.max(tmin, t1)
    tmax = Math.min(tmax, t2)
    return tmin <= tmax
  }

  if (!axis(dx, from.x, box.left, box.right)) return false
  if (!axis(dy, from.y, box.top, box.bottom)) return false
  return true
}