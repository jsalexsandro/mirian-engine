import { Vec2 } from '../vec2.ts'

/** Empurra `current` rumo a `target` limitado a `maxDelta` em modulo. */
export function steerVelocity(
  current: Vec2,
  target: Vec2,
  maxDelta: number
): Vec2 {
  const dx = target.x - current.x
  const dy = target.y - current.y
  const dist = Math.hypot(dx, dy)
  if (dist <= 1e-9 || maxDelta <= 0) return current.clone()
  if (dist <= maxDelta) return target.clone()
  const t = maxDelta / dist
  return new Vec2(current.x + dx * t, current.y + dy * t)
}

/** Acelera de `current` a `target` com `accel` px/s^2 e passo `dt`. */
export function accelerateToward(
  current: Vec2,
  target: Vec2,
  accel: number,
  dt: number
): Vec2 {
  return steerVelocity(current, target, Math.max(0, accel * dt))
}

/** Direcao horizontal (1 ou -1) apontando de `from` para `to`. */
export function facing(from: Vec2, to: Vec2): 1 | -1 {
  return to.x < from.x ? -1 : 1
}

/** Distancia ao quadrado entre dois pontos (barato p/ checagem de range). */
export function distSq(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return dx * dx + dy * dy
}