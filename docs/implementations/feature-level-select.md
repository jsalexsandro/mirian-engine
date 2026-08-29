# Rodada 20 — `feat-level-select`: sessão, menus e multi-nível

O jogo deixou de ser uma cena única: agora há **uma sessão** (nível atual +
vitórias), um **menu com grade de níveis** e **transições com fade** entre as
cenas. O core ganha a primitiva de fluxo avulsa (vive fora das cenas, no nível
do `Game`) — tudo testável headless.

## Primitivas no core (`src/core/game-flow.ts`)

### `Session` — sessão da partida
- Lista de níveis (`readonly string[]`), índice atual e **vitórias** (`Set`).
- `current` / `hasNext` / `next()` / `goTo(name)` / `markCurrentCompleted()` /
  `isCompleted(name)` / `completed` / `wins` / `reset()`. Recusa lista vazia.

### `FadeOverlay` — overlay de transição (fade via tween)
- `Tween` com `easeInOutQuad` dirige o `alpha` 0..1; `fadeTo(target, { duration,
  onDone })`, `set(target)` (salto), `update(dt)`, `render(renderer)` (screen
  cover `rgba`).
- `covering` (alpha 1) decide **quando trocar de cena**; `onDone` dispara **uma
  única vez** ao fim de verdade (interrupção não dispara).

### `GameFlow` — orquestra o fluxo no nível do Game
- Construído com `{ session, loadLevel(name), loadMenu(), fadeDuration?, ... }` —
  as cenas são **scripts do jogo** (closure da demo); o core só dirige.
- `start()` assina `frameStart`/`frameEnd` (padrão HUD) e começa no menu com
  fade-in do preto; `stop()` desliga.
- `toMenu()` / `toLevel(index)` / `completeLevel()` (marca a vitória e volta ao
  menu) / `restartLevel()` (reconstrói o nível atual).
- Faz `loadLevel`/`loadMenu` **no auge do preto** (a cena antiga sai, a nova
  entra) e `fadeTo(0)` ao revelar. Guard `busy` ignora trocas durante a
  transição (e evita mutar a sessão no meio).

## Demo

- `demo/scripts/menu.ts` (**buildMenu**): cena de UI com título, **grade de
  `Button`** (um por nível; `keyHeld` '1'..'9' + clique no `mouse0`) e rodapé de
  instrução. Níveis vencidos aparecem **marcados (✔)** em cor própria — o menu
  é reconstruído a cada visita, lendo o `Session`.
- `demo/scripts/ui-helpers.ts` (**canvasPointer**): mapeia o mouse do client
  para a escala lógica da viewport da câmera (vide hotfix abaixo).
- `demo/maps/level2.mirian.ts`: **nível 2** — escalada em torre de plataformas
  (topos ≥110px de distância, encadeados no alcance do pulo), 2 slimes, 1
  turret, espinhos no fim, checkpoint e 8 moedas; tiles apenas teto+chão + uma
  ilha decorativa, mesma sprite `ground`.
- `demo/scripts/build-level.ts`: aceita o **dado do mapa** por parâmetro e
  `LevelConfig.hooks.onWin`; `GameState` ganhou construtor com `onWin` (copia a
  filosofia do `onDamage` de juice).
- `demo/main.ts`: cria `Session(['level','level2'])` + `GameFlow`, com
  `loadLevel`/`loadMenu` fechando sobre `buildLevel`/`buildMenu`. O botão
  RECOMEÇAR agora refaz o nível via fluxo (não mais `location.reload()`), e o
  `frameEnd` de visibilidade lê o `GameState` da cena atual.

## Correção latente (`src/platform/browser/fit.ts`)

`CanvasFitter.onDestroy` chamava `window.removeEventListener` sem o guard do
`onAttach` — explodia fora do navegador (headless) ao trocar de cena. Agora sai
cedo quando o renderer não é `CanvasRenderer` (como o `onAttach` já fazia).

## Testes

- `tests/game-flow.test.ts` (unidade): `Session` navega/marca/reseta e recusa
  lista vazia; `FadeOverlay` desvanece até o alvo, `onDone` dispara uma só vez,
  `render` pinta só quando ativo; `GameFlow` começa no menu com fade, troca para
  o nível pedido, `completeLevel` marca e volta, `restartLevel` reconstrói,
  `busy` ignora pedidos durante a transição e `restart` no menu é inofensivo.
- `tests/level-select.test.ts` (integração headless com `GameFlow` real): clica
  no **botão do menu** (mouse + `mouse0`) → nível 1 carrega; `GameState.win()` →
  volta ao menu com o nível 1 marcado ✔; entra no **nível 2** e confere o mapa
  real (2 slimes, 1 turret, 1 bandeira, 8 moedas) e o player começa no spawn.

## Validação

- `npm run typecheck` (3 configs) limpo.
- `npm test`: **254 pass / 0 fail** (era 243 na rodada 19; +11 novos).
- `npm run build` + `build:demo` + smoke 200 em `/`, `/main.js`,
  `/scripts/menu.js`, `/scripts/build-level.js`, `/scripts/game-state.js`,
  `/maps/level.mirian.js`, `/maps/level2.mirian.js`,
  `/src/core/game-flow.js`.

## Hotfix — UI em espaço de tela (menu/clique "zoados")

Verificado com um harness de DOM (canvas mock + eventos sintéticos de mouse)
que reproduz o runtime do navegador em Node: **o menu desenhava em espaço de
mundo** (sob o transform da câmera) e o **Y do clique era mapeado para uma
altura fixa 480**, quebrando em janelas que não 4:3.

Causas e correções:

1. `Button`/`TextLabel`/`Flash` desenhavam via `onDraw` — dentro do transform da
   câmera (`camera.apply`), que empurra o mundo por `(screenW/2, screenH/2)`.
   Em `fill` 16:9 isso coloca os widgets **fora** do viewport lógico (640×360).
   - Novo `demo/scripts/screen-ui.ts` (**ScreenUI**): desenha widgets no
     `frameEnd` (após `camera.pop`), no espaço da tela — mesma convenção do
     HUD/DialogBox.
   - `Button`/`TextLabel`/`Flash` ganharam a flag `screenSpace?: boolean`;
     quando ativa, o `onDraw` vira no-op e quem renderiza é o `ScreenUI`
     (o `onUpdate` continua normal via cena — hover/clique preservados).
2. `canvasPointer` mapeava Y para 480 fixo; em modo `fill` a altura lógica
   varia (ex.: 640×360 em 16:9) — o clique caía **abaixo** dos botões.
   - Agora recebe a `Camera2D` e usa `camera.screenWidth/Height` (o padrão do
     `CanvasFitter`), funcionando em `contain` e `fill`.
3. Layout do menu ancorado em `logicalHeight()` (mesma conta do `computeFit`
   em `fill`, fallback 480 fora do navegador) em vez de coordenadas fixas 480:
   título, grade `gridTop = H - 232` e rodapé em `H - 20`.
4. `demo/index.html`: hint atualizada com as teclas reais (menu 1-9/clique,
   mover, pular, dash, conversar).

Prova no harness (`build/demo/main.js` + DOM shim): menu desenha os botões em
236/292×128 (dentro do viewport), `mousemove`+`mousedown(mouse0)` no centro do
botão 1 (client 520,304 em janela 1280×720) carrega o **nível 1** (sprites
desenhados). Testes: **257 pass / 0 fail** (+3 `canvas-pointer`).