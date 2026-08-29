# Rodada 19 — `feat-dialog`: diálogos e NPCs

Diálogo é a forma **barata e universal** de dar voz ao mundo: NPCs ensinam, placas
avisam e o comércio vira uma conversa. Esta rodada trouxe a **primitiva de diálogo
no core** (`DialogBox`: máquina de escrever, fila de linhas e escolhas tipadas) e
ligou a demo com **NPC tutorial, vendedor que cobra moedas e placas de dica** — a
interação por proximidade + `E` reutilizando o `TriggerZone` da Rodada 17.

## Primitiva no core

### `src/core/ui/dialog-box.ts` — `DialogBox`
- **Estado + render puro** (estilo `Bar`): o host (ou o teste) chama `start`,
  `tick`, `advance` e `choose`; o desenho é via `render(renderer)` no espaço da
  tela. Sem leitura de input: isso fica no host da demo.
- Dados tipados: `DialogLine { text, speaker?, choices? }` e
  `DialogChoice { label, next? }` (índice da linha a abrir ao escolher; ausente =
  fim do diálogo).
- **Typewriter** com `charsPerSec`: revela caracteres por `tick(dt)`; `advance()`
  revela tudo de uma vez, passa para a próxima linha ou termina.
- **Escolhas**: ao fim da linha viram a fase `choice`, com `moveChoice(step)`
  (cursor cíclico) e `choose(i)` (salta para `next` ou finaliza).
- Quebra de linha automática por largura da caixa (fator 0.6 monoespaçado, igual
  ao `TextLabel`); o **layout fica estável** durante o typewriter (as linhas
  quebradas não pulam enquanto o texto revela).
- Prompt "▼" piscando a cada 0.5s quando a linha terminou e não há escolha;
  falante desenhado no topo da caixa.
- `onEnd` só no **fim natural** (última linha, escolha sem `next`, `advance`);
  `close()` cancela sem disparar.

## Demo

- `demo/scripts/dialog-host.ts` (**DialogHost**): uma caixa para a cena, no
  entity `game`, desenhada no `frameEnd` (espaço da tela, depois do `camera.pop`
  — como o HUD). Enquanto ativa consome a entrada: `E`/Enter revelam e avançam,
  setas (↑/↓) navegam as escolhas. `open(lines, { onChoose, onEnd })` permite
  **diálogos encadeados** (ex.: resultado de uma compra abre outra fala).
- `demo/scripts/interact.ts` (**Talker** + `MarkerDraw`): interação por
  proximidade — espera um `TriggerZone` no mesmo objeto, detecta o player,
  desenha a dica "`[E]`" flutuante e abre o `DialogHost` ao apertar `E`.
- `demo/scripts/merchant.ts` (**Merchant**): vendedor que **reusa o `TriggerZone`**
  para detectar o player e cobra moedas em um diálogo de escolhas. O preço é lido
  do `GameState` no momento da fala; ao confirmar a compra: `spendCoins(3)` +
  `heal(1)` (novo método do `GameState`, teto em `maxLives`). Sem saldo → recusa
  explicando o saldo atual; com vida cheia → aviso sem cobrar.
- Wire no nível: NPC tutorial em (200,650) perto do spawn (explica os controles e
  o dash), 2 placas de dica (espinhos em (270,650), armadilha em (1760,650)) e o
  vendedor em (1180,650) — posições fora das patrulhas de slime/turret.

## Correção — caixa invisível fora do viewport

- **Sintoma** (navegador): a UI não aparecia e o "`[E]`" só surgia uma vez — a
  próxima placa não mostrava mais a dica.
- **Causa**: o `CanvasFitter` da demo usa o modo `fill` (escala por largura de 640).
  Numa janela 16:9 (1280×720), `logicalHeight = 360` — e o `DialogBox` default era
  **hardcoded em y=320..468** → a caixa desenhava **fora da área visível**: invisível,
  porém **ativa**, e o `DialogHost` ativo impediva qualquer outro `Talker` de abrir.
- **Fix 1** (`dialog-host.ts`): a caixa é hoje **ancorada no rodapé do viewport
  lógico real** — `y = camera.screenHeight - altura - 12`, lendo a câmera do
  `CameraFollow` da cena. Valida-se no teste (viewport 360 → caixa em y=200).
- **Fix 2** (`interact.ts`): um `Talker` só fecha o diálogo se **ele próprio o
  abriu** (`ownsDialog`) e o player saiu da zona. Antes, qualquer talker que
  visse o player longe fechava até diálogos de terceiros — quebrando tudo na
  primeira interação.

## Testes

- `tests/dialog-box.test.ts` (unidade): fila de linhas com typewriter avança até
  terminar na ordem certa e dispara `onEnd`; escolhas mudam para a fase `choice`,
  navegam cíclicas e confirmam por índice; `next` pula para a linha destino;
  texto longo quebra respeitando a largura da caixa; prompt pisca a cada 0.5s;
  `close` não dispara `onEnd`; `start` vazio não ativa; `render` emite fundo,
  borda, falante, texto e prompt.
- `tests/dialog-demo.test.ts` (integração headless): proximidade + `E` abre o
  tutorial e avança até a escolha final; `E` longe do NPC ou com diálogo aberto
  não reabre; o vendedor cobra 3 moedas, cura 1 vida e encadeia a confirmação;
  sem saldo recusa mostrando o saldo; com vida cheia não cobra; placas abrem
  diálogo de uma linha; `heal` respeita o teto; **a caixa ancora no rodapé do
  viewport lógico** (viewport curto → y calculado, não fixo); **sair da zona
  durante o diálogo fecha a caixa**.
  *Nota:* ao manipular `lives` nos testes, é preciso dar um `game.step()` antes de
  interagir — o `PlayerController.checkRespawn` teletransporta o player ao spawn
  sempre que vê a vida cair (comportamento correto do jogo: dano → respawn).

## Validação

- `npm run typecheck` (3 configs) limpo.
- `npm test`: **243 pass / 0 fail** (era 241 após o `feat-dialog`; +2 testes de
  regressão da correção do viewport).
- `npm run build` + `build:demo` + smoke 200 em `/`, `/main.js`,
  `/scripts/dialog-host.js`, `/scripts/interact.js`, `/scripts/merchant.js`,
  `/src/index.js`, `/src/core/ui/dialog-box.js`.