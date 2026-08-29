# feat-gameplay — Plataforma 2D

> Referência: [`plan.md`](../plan.md) → `feat-gameplay`

## Objetivo

Transformar a demo de "player + colisão" num **plataforma 2D jogável**: movimento com peso (_game-feel_), inimigos, coleta de moedas com HUD, perigos/respawn, plataformas one-way, checkpoints e vitória. Tudo continua **script** (núcleo agnóstico) e **procedural** (sem assets externos).

## Escopo

1. **Player feel** — corrida com aceleração/atrito, pulo variável (coyote time + jump buffer + jump cut) e dash.
2. **Inimigos** — patrulha A→B, dano por contato, morte ao ser pisado (bounce).
3. **Coleta + HUD** — moedas coletáveis por colisão, contador e vidas na tela (texto procedural).
4. **Perigos + checkpoints** — espinhos causam dano, respawn no último checkpoint, invulnerabilidade piscante, game over / vitória.
5. **Plataformas one-way** — atravessáveis por baixo, sólidas por cima.
6. **Level** — mundo maior (2400×720), plataformas, espinhos, inimigos, moedas, checkpoints e bandeira final.

## Mudanças no núcleo

### `Renderer.fillText` (novo hook)

```ts
fillText(text: string, x: number, y: number, size: number, color: Color): void
```

- `CanvasRenderer`: `ctx.font = `${size}px monospace``, `textBaseline = 'top'`, `textAlign = 'left'`.
- `HeadlessRenderer`: loga op `text "..." x y size color`.
- `Sprite`/demais contratos inalterados.

### `AABBCollider.oneWay` + física

```ts
class AABBCollider {
  constructor(width = 32, height = 32, offset = Vec2.ZERO, oneWay = false, solid = true)
  readonly oneWay: boolean
  readonly solid: boolean
}
```

**`solid` (trigger)**: colisores não-sólidos (`solid = false`) são **ignorados pelo `PhysicsWorld`** — servem só como hitbox de sensores (moedas, espinhos, checkpoints, bandeira). Antes desta rodada, o player parava/deitava sobre os pickups porque eles eram sólidos estáticos.

`PhysicsWorld.stepBody` passa a tratar colisores **one-way**: no movimento Y só bloqueiam quando `velocity.y > 0` **e** o "pé" do corpo já estava acima do topo da plataforma (`feetPrev <= topo + margem`); nunca bloqueiam na fase X (nem acertam `onWall*` nem o teto). Margem = `max(4, |vy·dt|) + 1`.

Aproveitando: correções de posição agora consideram o `offset` do collider (`pos.y = other.y - offset.y - height/2`). Como a demo usa `offset = 0`, nada muda no comportamento atual (testes existentes intactos).

## Novos/alterados scripts (`demo/scripts/`)

### `game-state.ts` — estado centralizado

`GameState extends Component`:
- `coins: number`, `lives: number` (padrão 3), `state: 'playing' | 'win' | 'gameover'`
- `spawn: Vec2` (último checkpoint / spawn inicial)
- `addCoin(amount = 1)`, `damage()` (vidas--; se 0 → `gameover`), `win()` — **danos, recompensas e fim de jogo passam por ele** (fonte única para HUD, DemoFlow e testes)
- `pendingRemove: Entity[]` + processamento no `frameEnd` → remoção **fora da iteração** de `Scene.update` (destruir entidade durante o update corrompe a lista)

### `player-controller.ts` (reescrito) — game-feel

- **Corrida**: alvo `vx = dir * moveSpeed`; suavização `lerp(vx, alvo, min(1, accel * dt))` com `accel` diferente no chão (14) e no ar (8).
- **Pulo**: `jumpSpeed` 470; **coyote** 0.1s (pular até 100ms após sair do chão), **buffer** 0.12s (apertar antes de aterrissar pula ao aterrissar), **jump cut** (enquanto `!isDown(pulo)` e `vy < 0` → `vy *= 0.45`, máx 1× por pulo).
- **Dash** (`ShiftLeft`): impulso horizontal 520 por 0.14s, cooldown 0.5s, na direção do último input horizontal.
- Entradas: `a/d/←/→` mover; `Space/W/↑` pular/dash? (dash = Shift).

### `player-draw.ts` — desenho do herói

Igual `BodyDraw` mas com flag `visible` (pisca durante a invulnerabilidade: `visible = floor(invuln*10) % 2 === 0`).

### `enemy.ts` — inimigos de patrulha

- `EnemyController`: anda entre `minX`/`maxX`; inverte ao alcançar limite **ou** ao bater em parede (`onWallLeft/Right`). Corpo com `RigidBody` → gravidade e pouso em plataformas.
- `EnemyContact`: a cada frame, overlap com o AABB do player →
  - se o player está **pisando** (centro do player acima do topo do inimigo e `velocity.y > 20`) → inimigo marcado p/ remoção (`GameState.pendingRemove`) e player ganha `bounce` (-`bounceSpeed` 280);
  - senão → `gameState.damage()`.

### `hazards.ts` — espinhos

- `Spike`: `AABBCollider` (hitbox menor que o visual) + `Hazard` (overlap → dano, sem bounce). Visual procedural em "pixels" (colunas de `fillRect` escalonadas).

### `pickups.ts` / `coins.ts` (estendido)

- `Coin pickup`: componente no sobreposição com o AABB do player → `gameState.addCoin()` + marca o coin p/ `pendingRemove`. Animação de rotação existente preservada.

### `checkpoint.ts` — bandeira de respawn + vitória

- `CheckpointMarker`: overlap → `gameState.spawn = posição` (bandeirinha muda de cor quando ativo).
- `Goal`: overlap → `gameState.state = 'win'`.

### `hud.ts` — renderização de UI (fora do transform da câmera)

`Hud extends Component` registra listener em `game.events.on('frameEnd')` **depois** do pop da câmera (o `main.ts` registra o pop primeiro; `Emitter` chama na ordem de registro). Desenha com `fillText`/`fillRect` em coordenadas de tela:
- topo esquerdo: vidas (corações `fillRect` vermelhos) e moedas `x/??`
- estado `win` → "VOCÊ VENCEU! MOEDAS: n"; `gameover` → "GAME OVER"
- `DemoFlow` (browser-only, no `main.ts`): `gameover || win` → `location.reload()` após 2s

### `build-level.ts` (reescrito) — o level

Mundo `2400×720`: piso principal, ilhas de plataforma, vãos para pular, espinhos no chão, plataformas one-way e normais, 3+ inimigos, ~20 moedas, 2 checkpoints e a bandeira final. Cada decisão é literal (lista de `addWall`/`addSpike`/`addEnemy`/`addCoin`/`addCheckpoint`/`addGoal`).

## Referência de números (tune no futuro)

| param | valor |
|---|---|
| `moveSpeed` | 240 |
| `accel` chão / ar | 14 / 8 |
| `jumpSpeed` | 470 |
| coyote / buffer | 0.10s / 0.12s |
| jump cut | ×0.45 |
| dash | 520 px/s por 0.14s, cd 0.5s |
| bounce ao pisar inimigo | -280 |
| vidas | 3 |

## Critérios de aceite

- [x] `fillText` no contrato renderer (Canvas + Headless)
- [x] one-way: pousa vindo de cima e atravessa de baixo; não bloqueia lateral
- [x] player: corre, pula com cut/buffer/coyote e dá dash (headless com `HeadlessInput`)
- [x] inimigo patrulha e inverte nos limites; pisar mata (removido no `frameEnd`) e dá bounce (não cortado pelo jump-cut); tocar lateral dá dano
- [x] moeda coletada por colisão → `coins++` e entidade removida no `frameEnd` (pickups são `solid=false` — não bloqueiam)
- [x] espinho dá dano; dano → `lives--` + respawn no checkpoint + invuln 1.2s
- [x] `lives == 0` → `gameover`; tocar a bandeira → `win`
- [x] HUD desenha vidas/moedas/estado com `fillText` (headless loga `text ...`)
- [x] 300 frames headless sem player fora do mundo / sem crash; suite completa verde (105/105)