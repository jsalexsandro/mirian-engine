# feat-physics — Física 2D (gravidade, pulo, swept AABB)

> Referência: [`plan.md`](../plan.md) → `feat-physics`

## Objetivo

Promover a colisão do mini game (que era script da demo) para **núcleo agnóstico** e adicionar física de plataforma: gravidade, impulso/pulo, velocidade terminal e movimento **swept** (por eixo) que não atravessa paredes nem em altas velocidades.

## API

```ts
// src/core/physics.ts
class AABBCollider extends Component {          // colisores estáticos E dinâmicos
  constructor(width, height, offset = Vec2.ZERO)
  getAABB(): AABB                                // centralizado em entity.position
}

class RigidBody extends Component {
  velocity: Vec2
  readonly gravityScale / maxFallSpeed / fixed
  onGround / onCeiling / onWallLeft / onWallRight: boolean
  applyImpulse(x, y): this                       // "impulso" (ex.: pulo)
  setVelocity(x, y): this
}

class PhysicsWorld extends Component {           // 1 por cena; resolve tudo
  constructor({ gravity = Vec2(0, 980) } = {})
}
```

## Como funciona

`PhysicsWorld.onUpdate` **descobre** os corpos na cena a cada frame (`scene.findByType`), sem registro manual:

- **estáticos**: entidades com `AABBCollider` e **sem** `RigidBody`
- **dinâmicos**: entidades com `RigidBody` (não-`fixed`)

Passo por corpo (eixo por eixo, clássico *move-and-slide*):

1. `velocity.y += gravity.y * gravityScale * dt` (clamp em `maxFallSpeed`)
2. move X → resolve overlaps contra os estáticos (empurra só no eixo X; `onWallLeft/Right`)
3. move Y → resolve (empurra só no eixo Y; `onGround`/`onCeiling`, zera `velocity.y`)

Separar os eixos é o que evita **tunneling**: mesmo caindo a milhares de px/s o corpo para na superfície no mesmo frame.

## Semântica dos flags

São de **frame atual**: no repouso exato a borda encosta sem overlap, então `onGround`/`onWall`/`onCeiling` refletem "houve contato resolvido neste passo". Como a gravidade re-embute o corpo a cada frame, **`onGround` permanece `true` parado no chão** (importante para pulo). Em famílias de velocidade no demo o `PlayerController` zera `velocity.x` a cada frame pelo input.

## Demo (Rodada 2 → 3)

- `demo/scripts/box-collider.ts` foi **removido**: `BoxCollider` virou o `AABBCollider` do núcleo.
- `PlayerController` agora escreve `body.velocity.x` pelo input e dispara pulo com `Space`/`W`/`↑` **se** `onGround`; a física cuida de todo o resto.
- `buildLevel` monta `new Entity('physics').addComponent(new PhysicsWorld())` antes do player.

## Testes a cobrir (`feat-tests`)

- [x] gravidade cai ao chão; pulo sobe e volta; teto encosta sem atravessar; parede segura lateral; `fixed` não cai; alta velocidade não atravessa (swept); `getAABB` centralizado com offset