# Rodada 17 — `feat-triggers`: zonas, flags e interação de mundo

Triggers são o que transformam o cenário em **mundo interativo**: pisar, tocar e
acionar coisas. Esta rodada trouxe as **primitivas de trigger no core**
(`TriggerZone` + `SceneFlags`), tornou o `AABBCollider.solid` mutável (portões)
e ligou três objetos de mundo na demo: **alavanca → portão**, **cofre** que exige
N moedas e **plataforma-armadilha** re-arnável.

## Primitivas no core

### `src/core/trigger-zone.ts` — `TriggerZone`
- Component avulso: uma **zona retangular** centralizada na entity (`zone` expõe o
  `AABB`), testada por overlap com os colliders da cena a cada frame.
- Callbacks `onEnter(entity)` / `onExit(entity)` — composição (o dev decide o que
  fazer; nada de eventos acoplados).
- `match`: filtro de quem dispara. Default = corpos com `RigidBody` (estáticos,
  plataformas e decoração não disparam por engano).
- `once`: dispara uma única vez na vida da zona. `cooldown`: segundos entre
  re-disparos (contagem decrementa sempre; nova entrada só dispara com cooldown zerado).
- `isInside(entity)` para consulta pontual.

### `src/core/flags.ts` — `SceneFlags`
- Flags de estado de cena: `set(name, value?)`, `get(name, def?)`,
  `toggle(name)` (inverte e devolve o novo), `has(name)`, `clear()`.
- Primitiva avulsa + Component: plugue em qualquer entity da cena (na demo, na entity `game`).

### `AABBCollider.solid` mutável
- Era `readonly`; agora `solid: boolean` pode ser virado em runtime — a base dos
  portões (abre = `solid = false`).

## Demo

- `demo/scripts/lever.ts` (**Lever**): alterna uma flag (`gate-1`) ao ser acionado
  pelo `TriggerZone` plugado na mesma entity; desenha a trava (cinza/verde).
- `demo/scripts/gate.ts` (**Gate**): lê a flag a cada frame e liga/desliga o
  `solid` do collider; desenha barras (marrom fechado / verde aberto).
- `demo/scripts/vault.ts` (**Vault**): no alcance (zona própria), tenta
  `GameState.spendCoins(cost)`; pagou, abre e cuspe 3 moedas como recompensa.
  `GameState` ganhou `spendCoins(n): boolean` (desconta só com saldo).
- `demo/scripts/trap.ts` (**TrapPiston**): ao pisar na zona, espinhos sobem por
  `duration` causando dano por overlap; sai da zona e re-entra após o cooldown e
  o arma de novo (re-arnável).
- `build-level.ts`: entidades no piso (`game` ganha `SceneFlags`; alavanca+portão
  em x≈1020/1090, cofre x≈1490, armadilha x≈1840). Todas as zonas usam
  `match: playerOnly` — os slimes que patrulham não disparam portas nem gastam moedas.

## Testes

- `tests/trigger-zone.test.ts` (enter/exit, default ignora estáticos, match custom,
  once, cooldown, AABB centralizada, isInside, `solid` mutável) — tudo com cena
  sem `PhysicsWorld` (determinístico, sem gravidade).
- `tests/flags.test.ts` (set/get/default/toggle/has/clear).
- `tests/triggers-demo.test.ts` (integração headless com `HeadlessRenderer`/`Input`):
  alavanca liga flag e abre o portão; cofre sem saldo fica fechado; cofre paga e
  cuspe; `spendCoins` não negativa saldo; armadilha dá dano e re-arma.
  *Nota:* dropamos o player com `invulnerable` alto em alavanca/cofre — os slimes
  que patrulham perto causam dano/respawn de verdade (comportamento correto do jogo).

## Validação

- `npm run typecheck` (3 configs) limpo.
- `npm test`: **215 pass / 0 fail** (era 197 na rodada 16).
- `npm run build` + `build:demo` + smoke 200 em `/`, `/main.js`,
  `/scripts/{lever,gate,vault,trap}.js`, `/src/index.js`,
  `/src/core/{trigger-zone,flags}.js`.