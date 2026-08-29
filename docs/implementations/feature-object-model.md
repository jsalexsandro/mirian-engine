# feat-object-model — Entity / Component / Scene / Game

> Referência: [`plan.md`](../plan.md) → `feat-object-model`
> Modelo: **API orientada a objetos** — o script estende `Component` e a engine chama o ciclo de vida.

## Ciclo de vida

```
addComponent ──► onAttach      (entidade ficou ativa numa cena ativa)
cada frame  ──► onUpdate(dt) ► onDraw(dt)   (após update, em ordem de registro)
removeEntity ─► onDestroy
troca cena  ──► onExit (cena) / onEnter (cena)
```

## API

```ts
// src/core/component.ts
export abstract class Component {
  entity: Entity                        // getter que lança se não anexado
  readonly game: Game                   // this.entity.game

  onAttach(): void
  onDestroy(): void                     // entidade removida/destruída / cena sai
  onUpdate(dt: number): void
  onDraw(dt: number): void
}

// src/core/entity.ts
export class Entity {
  readonly id: number
  name: string
  position: Vec2                      // (ZERO como clone)
  rotation: number                    // rad, default 0
  scale: Vec2                         // (ONE como clone)
  readonly scene: Scene | null
  readonly game: Game

  addComponent(c: Component): this    // encadeável
  getComponent<T extends Component>(type: new () => T): T | null
  getComponents<T>(type): T[]
  removeComponent(c: Component): void
  destroy(): void
}

// src/core/scene.ts
export class Scene {
  readonly game: Game
  add(entity: Entity): this
  remove(entity: Entity): void
  entities: readonly Entity[]
  findByType<T>(type): T[]
  findByName(name): Entity | null
  update(dt): void / draw(dt): void
  onEnter(): void / onExit(): void
}

// src/core/game.ts
export interface GameOptions {
  clock: Clock
  renderer?: Renderer | null
  input?: InputSource | null
  assets?: AssetSource | null
  maxDeltaTime?: number               // clamp anti-teleporte, default 100ms
}

export class Game {
  readonly clock / renderer / input / assets
  readonly events: Emitter<GameEvents>   // 'sceneChange', 'frameStart', 'frameEnd'
  scene: Scene | null
  frame / dt / time                        // espelhos do loop

  loadScene(scene: Scene): void         // exit da atual, enter da nova
  step(): void                          // 1 frame manual (testes/headless)
  run(): void                           // loop contínuo (driver do clock)
  stop(): void
}
```

## Regras de ciclo de vida

1. `Component` só sabe de `entity`/`game` **após** `onAttach` — sem `this.entity` no construtor.
2. `Entity` adicionado a cena **ativa** → `onAttach` imediato em todos os componentes.
3. `loadScene` com a mesma cena = no-op (evita re-attach).
4. `destroy()` remove da cena e dispara `onDestroy`.
5. `onDraw` só roda se `game.renderer` existir (senão pula silencioso — núcleo sem tela ainda avança a lógica).

## Testes a cobrir (`feat-tests`)

- attach/detach/destroy chamados nas horas certas (cena ativa vs inativa)
- ordem de `onUpdate` = ordem de addComponent
- `getComponent`/`getComponents` por tipo
- troca de cena: exit da antiga, enter da nova, entidades novas recebem attach
- `Game.step()` com clock fake: dt correto, clamps em `maxDeltaTime`
- eventos `sceneChange` emitidos