# feat-math — Vec2 e utilitários 2D

> Referência: [`plan.md`](../plan.md) → `feat-math`

## Objetivo

Tipo-base de posição, direção e escala para toda a engine. Núcleo **imutável-friendly** (nada de depender de mutação silenciosa): operações puras retornam `Vec2` novo; mutação é explícita (`*InPlace`).

## API

```ts
// src/core/vec2.ts
export class Vec2 {
  x: number
  y: number

  constructor(x = 0, y = 0)

  static readonly ZERO   // (0, 0)
  static readonly ONE    // (1, 1)
  static readonly UP     // (0, -1) — tela: y cresce pra baixo
  static readonly DOWN   // (0, 1)

  clone(): Vec2
  set(x, y): this
  add(v: Vec2): Vec2          // retorna novo
  sub(v: Vec2): Vec2
  mul(s: number): Vec2        // escala escalar
  div(s: number): Vec2
  addInPlace(v: Vec2): this
  subInPlace(v: Vec2): this
  mulInPlace(s: number): this
  neg(): Vec2
  length(): number
  lengthSq(): number
  dist(v: Vec2): number
  dot(v: Vec2): number
  normalize(): Vec2           // retorna novo (zero-safe: (0,0) fica (0,0))
  lerp(v: Vec2, t: number): Vec2
  equals(v: Vec2): boolean
  toString(): string
}
```

## Decisões

- **Y para baixo** (convenção de tela), logo `UP = (0, -1)`.
- ZERO/ONE **readonly estáticos** — sempre `clone()` deles em transforms por padrão.
- `normalize` é **zero-safe** para não gerar `NaN` com vetores vazios.

## Testes a cobrir (`feat-tests`)

- construtor default e parcial
- add/sub/mul/div puros não mutam os operandos
- `*InPlace` mutam e retornam `this`
- `length`/`lengthSq`/`dist`/`dot` valores conhecidos
- `normalize` de (3,4) → (0.6, 0.8); normalize de (0,0) → (0,0)
- `lerp` nos extremos t=0 e t=1
- `equals` e `toString`