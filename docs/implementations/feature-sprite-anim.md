# feat-sprite-anim — Animações por dados no sprite

> Referência: [`plan.md`](../plan.md) → `feat-sprite-anim`

## Objetivo

A rodada 7 fez os **sprites serem scripts** (grid de chars + palette). Falta dar vida a eles: **animações declaradas nos dados** do sprite, com o jogo decidindo **o quê tocar** ("disparar de acordo com X") chamando `play('run')`. O runtime da engine toca e resolve quando mudar de frame — a arte permanece 100% do script.

Decisões-chave (aprovadas com o usuário):
- **Clipes são dados**: `animations` no `PixelSpriteData`, com `frames` por **índices** no array plano de frames (reusa e reordena à vontade — editor-friendly), `fps` e `loop` por clipe.
- **`play()` no jogo**: o `SpriteAnimator` é só o relógio/resolvedor; quem decide o quê tocar é o componente (`!onGround → jump/fall`, input → `run`, parado → `idle`).
- **FlipX incluso**: o player espelha ao mudar de direção (via `PixelSpriteSheet.draw(..., flip)`), sem tocar em `core/platform.ts`.
- **Sem `animations` → clipe `'default'` implícito** (todos os frames) — a moeda (6 frames) e o espinho (1 frame) seguem rodando intactos sem ganhar clipes.

## Arquitetura — dados + resolvedor (espelha mapas/`Animation`)

### 1. Clipes no dado — `src/core/sprite/sprite-data.ts`

```ts
interface SpriteAnimation {
  frames: number[]   // índices no array plano `frames` (ordem de reprodução)
  fps?: number       // padrão do `Animation` (12)
  loop?: boolean     // padrão true
}
interface PixelSpriteData {
  ...                  // versão anterior
  animations?: Record<string, SpriteAnimation>
}
```

Validação em `validateSprite` (mantém o mesmo rigor de erro-com-caminho):
- `animations` é objeto com **pelo menos 1 clip**; nomes não vazios;
- cada clip com `frames` **lista não vazia** de **inteiros no range** do sprite (`0 <= idx < frames.length` → `animations.<name>: frame 4 fora do range`);
- `fps > 0`, `loop` booleano.

### 2. Resolvedor — `src/core/sprite/sprite-animator.ts` (novo)

`SpriteAnimator` é **núcleo puro** (sem DOM) — a ponte entre os clipes e o frame real:

```ts
const anim = new SpriteAnimator(sprite)        // clipe = 1º de `animations` ou 'default'
anim.play('run')                                // troca de clipe (idempotente)
anim.play('idle', { restart: true })            // força recomeço do clipe atual
anim.update(dt)                                 // avança o timeline master
anim.frame  // índice real em `frames` (clip.frames[timeline.index] ?? 0)
anim.clip · anim.finished · anim.animations · anim.has(name)
```

- **Idempotente**: chamar `play` com o clipe atual não reinicia (a não ser com `restart: true`) — evitando resetar animação a cada frame de update.
- **Frames internos**: usa um `Animation` interno com `fps`/`loop` do clipe; o `frame` resolve o índice **real** no array plano — o timeline master continua contando.
- Clip desconhecido lança `Animação "<name>" não existe` (erro claro em dev).
- `SpriteAnimator` exportado em `src/index.ts` junto com o tipo `SpriteAnimation`.

### 3. Browser — `src/platform/browser/pixel-sprite.ts`

- `PixelSpriteSheet.draw(_, x, y, w, h, frame?, flip?)` — `flip=true` espelha em X ao redor do centro (via `save/translate/scale(-1,1)/restore`), mantendo `imageSmoothingEnabled = false`.
- A sheet agora **expõe o `sprite` fonte** (`readonly sprite`) — o `PlayerDraw` constrói o `SpriteAnimator` a partir dela.

### 4. Serializer — `src/core/sprite/sprite-serializer.ts`

`spriteToScript` emite `animations` **ordenadas por nome** (determinismo e round-trip preservados), com `frames` inline e `fps`/`loop` apenas quando declarados.

## Demo — player de 8 frames e flip

- **`demo/sprites/player.mirian.ts`** cresceu para **8 frames** 16×16, mesma palette e corpo, variando olhos (idle) e pernas (passos/pulo):
  - `0` idle aberto, `1` idle blink, `2-5` run (4 passos), `6` jump, `7` fall;
  - `animations: { idle {[0,1] 1.5fps}, run {[2,3,4,5] 12fps}, jump {[6] sem loop}, fall {[7] sem loop} }`.
- **`demo/scripts/player-draw.ts`** — ganhou o `SpriteAnimator`: `onUpdate` dirige o clipe pelo estado (`!onGround` → `vel.y < 0 ? 'jump' : 'fall'`; input em chão → `'run'`; parado → `'idle'`); `onDraw` chama `sheet.draw(..., frame, facing < 0)`. O blink de invulnerabilidade continua. Sem sheet → retângulo (headless).
- **`demo/scripts/player-controller.ts`** — expôs getter **`facing`** (renomeando o campo privado `facing` → `facingDir` para acessor não conflitar).
- **`demo/scripts/build-level.ts`** — `playerSheet` agora casta p/ `PixelSpriteSheet` (não mais `SpriteSheet`).

## Critérios de aceite

- [x] `validateSprite` rejeitando clipes ruins (vazio, índice fora do range, nível, `fps` 0, `loop` errado) e aceitando clipes válidos
- [x] `SpriteAnimator`: default implícito, 1º clipe como inicial, troca/`restart`, **idempotência** do `play`, avanço por `dt` respeitando o `fps`, não-loop `finished` travado no último frame, throw em clipe desconhecido
- [x] `PixelSpriteSheet.draw` com `flip` espelhando ao redor do centro e expondo o `sprite`; `index.ts` exportando `SpriteAnimator` + `SpriteAnimation`
- [x] `spriteToScript` emite `animations` **ordenadas e determinísticas** com round-trip do import
- [x] Player da demo em **8 frames + clipes**, dirigido pelo estado com **flip**; `build-level`/`player-controller` atualizados
- [x] `typecheck` (3 tsconfigs) limpo; suite **131 testes verdes** (9 novos em `sprite-anim.test.ts`); build/`build:demo` e smoke de serve OK

## Próximos passos naturais (fora desta rodada)

- Oferecer mais poses (dash como clipe `dash` ao invés de estado fixo, dano/ida ao aceite) — o dado já suporta.
- `feat-sprite-editor` editando também os clipes (grade de frames + linha do tempo por índices).