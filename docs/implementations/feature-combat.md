# Rodada 18 — `feat-combat`: projéteis e knockback

Combate é o que dá **consequência** ao mundo: coisas atiram, coisas empurram e o
player responde (leva dano, é empurrado, atravessa com dash). Esta rodada trouxe
as **primitivas de combate no core** (`Projectile` + `applyKnockback`) e ligou a
demo com a **turret slime-lançador** (prefab no mapa, tiro com `Alarm`, dash
atravessa e impacto em partículas).

## Primitivas no core

### `src/core/projectile.ts` — `Projectile`
- Component avulso: move pela própria `velocity` (px/s, sem física), expira em
  `lifetime` e **respeita o `owner`** (o disparador nunca se acerta).
- Filtro de alvo `hit(target)` (default: corpos com `RigidBody`).
- `onHit(target)` ao acertar; `onExpire()` ao esgotar a vida sem acertar.
- Remoção **agendada no `frameEnd`** (subscreve `game.events`) — segura durante
  o update sem mutar a lista de entities no meio da iteração.

### `src/core/knockback.ts` — `applyKnockback`
- Função avulsa (estilo `steer.ts`): aplica um **impulso de velocidade** no
  `RigidBody` da entity e devolve se aplicou (`false` para entity sem `RigidBody`).
- Opção `invulnerable(target)` de **i-frames**: se devolver `true`, o golpe é
  ignorado (e o dano não passa junto).

## Demo

- `demo/scripts/turret.ts` (**Turret** + `BulletDraw`): dispara em intervalos com
  `Alarm` (primeiro tiro atrasado); o `Projectile` é montado com filtro `hit` que
  só aceita o **player** e **deixa o dash atravessar** (`PlayerController.dashing`
  é novo getter público). No acerto: impacto em partículas (`emitter` próprio do
  turret), knockback com predicado de i-frames e `GameState.damage()`. `onExpire`
  cuspe uma fagulha pequena (tiro perdido).
- `PlayerController.dashing`: getter público (janela de >0.14s do dash).
- Prefab `turret` registrado (props `dir`, `interval`, `speed`) e objeto novo no
  mapa: `obj-37` em (1250, 650) atirando para a direita.

## Testes

- `tests/projectile.test.ts` (unidade, cena sem física): anda pela velocidade,
  expira e remove no frameEnd, acerta alvo aprovado e destrói, não acerta dono
  nem estáticos, filtro custom decide o alvo, knockdown aplica/respeita i-frames/
  sem RigidBody).
- `tests/combat-demo.test.ts` (integração headless): a turret do mapa dispara e o
  projétil voa; um tiro real no player dá dano + knockback + partículas; o **dash
  atravessa** o projétil e depois do dash o tiro pega.
  *Nota:* o teste de tiro real posiciona o player no focinho da turret (x+26),
  fora do raio de patrulha dos slimes; o teste de dash usa o corredor x≈1200
  (não há espinhos nem slimes ali).

## Validação

- `npm run typecheck` (3 configs) limpo.
- `npm test`: **226 pass / 0 fail** (era 215 na rodada 17).
- `npm run build` + `build:demo` + smoke 200 em `/`, `/main.js`,
  `/scripts/turret.js`, `/src/index.js`, `/src/core/{projectile,knockback}.js`.