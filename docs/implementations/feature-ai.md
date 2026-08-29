# Feature: Primitivas de IA (`feat-ai`)

## Objetivo

Dar ao desenvolvedor **recursos basicos, agnosticos e testaveis** para compor comportamento de game object — sem virar um framework de IA. O motor nunca decide a logica; cada primitiva resolve uma fatia pequena e o dev junta (padrao dos CoffeeScript/delegates: o jogo escreve o `behavior`).

## Primeiras decisoes (feita junto do usuario)

- **Escopo contido**: FSM + Timer + Memoria + Steering + Sensor. Nada de planos de cao, objetivos, nem roteamento — "cada caixa tem um problema para resolver e o dev descobrir". 
- **Registros agnosticos de cena**: `canSee`/`findNamed` falam com `Scene`/`Entity` (nao com o motor de render) e os solidos do cenario vem de `PhysicsWorld.solidsOf(scene)`.
- **SI nao container de rigid**: sensor de visao independente do mundo fisico/pipeline do step (`lineOfSightClear` e pura matematica segmento x AABB).
- **Demo leva a pratica**: o `SlimeController` foi reescrito sobre o kit e agora **persegue o player** que estiver a vista (faixa de `visionRange` + linha de visao livre). Confirma o requisito "quando o slime ver o player, va ate ele".

## Arquivos

| arquivo | conteudo |
|---|---|
| `src/core/ai/state-machine.ts` | `StateMachine<S, Ctx>`: tabela de estados com `enter/update/exit`; `start(ctx?)` idempotente; `setState` no-op em estado repetido; rastreia `state`/`previous`. |
| `src/core/ai/alarm.ts` | `Alarm`: `tick(dt)` confere expirou e retorna `true` **uma unica vez, na borda**; `reset()`, `set(sec)`, `remaining`, `done`. |
| `src/core/ai/blackboard.ts` | `Blackboard`: memoria `Map<string, unknown>`, com `set`, `get<T>(fallback)`, `getOrUndefined`, `has`, `delete`, `clear`, `size`. |
| `src/core/ai/steer.ts` | `steerVelocity`, `accelerateToward` (move vetor em direcao a um alvo), `facing` (sinal horizontal), `distSq`. |
| `src/core/ai/perception.ts` | `findNamed`, `solidsOfScene`, `canSee` (range opcional + LOS opcional), `lineOfSightClear` (slab) e `SenseOptions`. |
| `src/core/physics.ts` | `PhysicsWorld.solidsOf(scene)` ficou **publico** (era filtro privado); `staticColliders` agora delega. |
| `src/index.ts` | Exports publicos de `mirian-engine` para todo o kit e tipos. |
| `demo/scripts/enemy.ts` | `SlimeController` vira FSM `rest -> hop` com `Alarm`, `Blackboard`, `canSee`, `facing`; patches de chase (`chaseSpeed`, `chaseHop`, `visionRange`); `EnemyContact` intacto. |
| `tests/ai.test.ts` / `tests/gameplay.test.ts` | Testes do kit + teste de gameplay **"slime persegue o player"** |

## Exemplo (como o slime usa o kit)

```ts
this.machine = new StateMachine<'rest' | 'hop'>(
  {
    rest: {
      enter: () => { this.alarm.set(rand(this.hopDelay)) },
      update: (_dt) => {
        if (this.alarm.tick(1)) this.launchHop()
      },
    },
    hop: {
      update: (_dt) => {
        const body = this.body
        if (!body || body.onGround) { this.machine.setState('rest'); return }
        body.velocity.x = this.board.get('hopDir', this.dir) * this.speed
      },
    },
  },
  'rest'
)
this.machine.start()
```

No `onUpdate` (so no chao), uma direcao e escrita no `Blackboard`:

```ts
const target = findNamed(this.scene, 'player')
const chasing = target ? canSee(this.entity, target, { range: this.visionRange, lineOfSight: true }) : false
if (chasing && body.onGround) {
  this.board.set('hopChase', true)
  this.dir = facing(this.entity, target)
}
```

O pulo li das duas chaves e executa: se esta perseguindo, `chaseSpeed`/`chaseHop`; senao, patrulha normal com jitter.

## Por que "sem RigidBody no sensor"

`solidsOf` considera so coliders **solidos** que **nao** pertencem a um `RigidBody` (seno o proprio perseguidor e o player seriam obstaculos e o sensor sempre bloqueado). Obstaculos estaticos (plataformas, paredes) entram no slab.

## Testes

- `tests/ai.test.ts`: FSM (hooks, no-op idempotente, context); Alarm (borda unica, reset/set); Blackboard (fallback, delete, clear); steer (tetos, facing, distSq); percepcao (range, LOS com parede no meio bloqueando e livre).
- `tests/gameplay.test.ts`: chase — slime decola com `vx` apontando para o player quando o ve; patrulha/hops e dust continuam passando.
- Contagem: **174 tests verdes, 0 falhas**.

## Validacao

`npm run typecheck`, `npm test` (174 pass), `npm run build`, `npm run build:demo` e smoke HTTP (200) de `scripts/enemy.js`, `scripts/slime-dust.js`, `scripts/slime-draw.js` e `index.html` — tudo limpo.