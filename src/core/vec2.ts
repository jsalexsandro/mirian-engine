export class Vec2 {
  x: number
  y: number

  static get ZERO(): Vec2 {
    return new Vec2(0, 0)
  }

  static get ONE(): Vec2 {
    return new Vec2(1, 1)
  }

  static get UP(): Vec2 {
    return new Vec2(0, -1)
  }

  static get DOWN(): Vec2 {
    return new Vec2(0, 1)
  }

  static get LEFT(): Vec2 {
    return new Vec2(-1, 0)
  }

  static get RIGHT(): Vec2 {
    return new Vec2(1, 0)
  }

  constructor(x = 0, y = 0) {
    this.x = x
    this.y = y
  }

  clone(): Vec2 {
    return new Vec2(this.x, this.y)
  }

  set(x: number, y: number): this {
    this.x = x
    this.y = y
    return this
  }

  add(v: Vec2): Vec2 {
    return new Vec2(this.x + v.x, this.y + v.y)
  }

  addInPlace(v: Vec2): this {
    this.x += v.x
    this.y += v.y
    return this
  }

  sub(v: Vec2): Vec2 {
    return new Vec2(this.x - v.x, this.y - v.y)
  }

  subInPlace(v: Vec2): this {
    this.x -= v.x
    this.y -= v.y
    return this
  }

  mul(s: number): Vec2 {
    return new Vec2(this.x * s, this.y * s)
  }

  mulInPlace(s: number): this {
    this.x *= s
    this.y *= s
    return this
  }

  div(s: number): Vec2 {
    return new Vec2(this.x / s, this.y / s)
  }

  neg(): Vec2 {
    return new Vec2(-this.x, -this.y)
  }

  length(): number {
    return Math.hypot(this.x, this.y)
  }

  lengthSq(): number {
    return this.x * this.x + this.y * this.y
  }

  dist(v: Vec2): number {
    return Math.hypot(this.x - v.x, this.y - v.y)
  }

  dot(v: Vec2): number {
    return this.x * v.x + this.y * v.y
  }

  normalize(): Vec2 {
    const len = this.length()
    if (len === 0) return new Vec2(0, 0)
    return new Vec2(this.x / len, this.y / len)
  }

  lerp(v: Vec2, t: number): Vec2 {
    return new Vec2(this.x + (v.x - this.x) * t, this.y + (v.y - this.y) * t)
  }

  equals(v: Vec2): boolean {
    return this.x === v.x && this.y === v.y
  }

  toString(): string {
    return `Vec2(${this.x}, ${this.y})`
  }
}