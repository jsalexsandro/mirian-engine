# feat-collision — Colisão AABB (simples)

> Referência: [`plan.md`](../plan.md) → `feat-collision`
> Escopo atual: **detecção + resolução por menor eixo** (o suficiente para o mini game). Física robusta (impulso/gravidade/swept) fica em `feat-physics`.

## API

```ts
class AABB {
  x / y / width / height          // getters: left/top/right/bottom

  copy(): AABB
  containsPoint(px, py): boolean
  overlaps(other): boolean        // exclusão no simples encostar (não-strict < >)
  penetration(other): Vec2        // vetor que empurra `other` para fora `this`
}
```

`penetration` resolve pelo **menor eixo de penetração**: calcula overlaps X e Y, escolhe o menor e empurra na direção do centro — comportamento "desliza" típico de plataforma:

```
overlapX < overlapY → eixo horizontal; sinal = lado do centro de other
overlapX === overlapY → eixo vertical (empate resolvedor)
sem overlap → Vec2.ZERO
```

## Componente da demo

`demo/scripts/box-collider.ts` — `BoxCollider extends Component` com largura/altura/offset; `getAABB()` deriva da `entity.position` (centro). `PlayerController` move a entidade e resolve contra todos os `BoxCollider` da cena menos o próprio.

## Testes a cobrir (`feat-tests`)

- [x] `tests/aabb.test.ts`: overlaps, containsPoint, copy/limites
- [x] `penetration` horizontal (sai pela direita/esquerda) e vertical (cima/baixo), escolha do menor eixo, sem overlap → ZERO
- [x] Integração `tests/demo-integration`: player roda 300 frames dentro das paredes sem atravessar (headless, usando os scripts da demo)