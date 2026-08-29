import { Vec2 } from './vec2.ts'

export class AABB {
  x: number
  y: number
  width: number
  height: number

  constructor(x = 0, y = 0, width = 0, height = 0) {
    this.x = x
    this.y = y
    this.width = width
    this.height = height
  }

  get left(): number {
    return this.x
  }

  get right(): number {
    return this.x + this.width
  }

  get top(): number {
    return this.y
  }

  get bottom(): number {
    return this.y + this.height
  }

  copy(): AABB {
    return new AABB(this.x, this.y, this.width, this.height)
  }

  containsPoint(px: number, py: number): boolean {
    return px >= this.left && px <= this.right && py >= this.top && py <= this.bottom
  }

  overlaps(other: AABB): boolean {
    return (
      this.left < other.right &&
      this.right > other.left &&
      this.top < other.bottom &&
      this.bottom > other.top
    )
  }

  penetration(other: AABB): Vec2 {
    if (!this.overlaps(other)) return Vec2.ZERO
    const overlapX =
      Math.min(this.right, other.right) - Math.max(this.left, other.left)
    const overlapY =
      Math.min(this.bottom, other.bottom) - Math.max(this.top, other.top)
    const thisCx = this.x + this.width / 2
    const thisCy = this.y + this.height / 2
    const otherCx = other.x + other.width / 2
    const otherCy = other.y + other.height / 2
    if (overlapX < overlapY) {
      const dir = otherCx < thisCx ? -1 : 1
      return new Vec2(overlapX * dir, 0)
    }
    const dir = otherCy < thisCy ? -1 : 1
    return new Vec2(0, overlapY * dir)
  }
}