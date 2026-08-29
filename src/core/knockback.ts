import type { Entity } from './entity.ts'
import { RigidBody } from './physics.ts'

export interface KnockbackOptions {
  /** Predicado de i-frames: se devolver true, o golpe é ignorado. */
  invulnerable?: (target: Entity) => boolean
}

/**
 * Empurra o `RigidBody` de uma entity com um impulso de velocidade (px/s),
 * respeitando i-frames via predicate. Devolve `true` se aplicou o golpe.
 */
export function applyKnockback(
  target: Entity,
  x: number,
  y: number,
  options: KnockbackOptions = {}
): boolean {
  if (options.invulnerable?.(target)) return false
  const body = target.getComponent(RigidBody)
  if (!body) return false
  body.velocity.x += x
  body.velocity.y += y
  return true
}