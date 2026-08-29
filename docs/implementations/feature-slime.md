# feat-slime — Slime (Rodada 11) + Slime salta (Rodada 12)

O inimigo da demo deixa de ser **apenas um bloco laranja** (`BodyDraw('#e67e22')`) e vira um
**slime verde** que **pula de verdade** e espalha **particulas** ao saltar e aterrissar.

## Rodada 11 — virar slime (visual)

- **`demo/sprites/slime.mirian.ts`** (novo): sprite-script 20x12. Palette: `G #3ecb77`
  (corpo), `g #8af0b5` (luz), `D #1f8a4c` (sombra), `W #ffffff` / `K #123b23` (olhos).
  Dois frames (normal e "espremido"), todos 20x12 (mesma dimensao — frame menor quebrava
  o `PixelSpriteSheet` no boot do browser). Animacao `idle: { frames: [0, 1], fps: 2 }`.
- **`demo/scripts/slime-draw.ts`** (novo): componente `SlimeDraw` — no browser usa o
  `PixelSpriteSheet`; sem sheet (headless/testes) desenha um bloco colorido de fallback.
- **`demo/scripts/level-registry.ts`**: `enemyPrefab` busca `extras['slimeSheet']` e troca
  o `BodyDraw` por `new SlimeDraw('#3ecb77', slimeSheet ?? null)`.
- **`demo/scripts/sprite-sheets.ts`**: `slimeSheet` adicionada ao `makeSpriteSheets`.

## Rodada 12 — slime salta + particulas

- **`demo/scripts/enemy.ts`**: `EnemyController` virou **`SlimeController`** — decola do
  chao a cada `hopDelay` (0.5s base, com jitter 0.7x-1.3x) com impulso vertical
  `-hopSpeed` (300) pela fisica do `RigidBody`, patrulha `minX..maxX` (`speed` 90 por hop)
  e pausa no chao ao pousar. `EnemyContact` (pisar remove + bounce; toque lateral da dano)
  inalterado.
- **`demo/scripts/slime-draw.ts`**: **squash/stretch procedural** — `squash` interpola para
  `1.12` ao subir, `0.96` caindo e `0.8` ao aterrissar (`landTimer` 0.14s); desenha o
  retangulo ancorado no chao com `scaleY = squash`, `scaleX = 2 - scaleY` (area conservada).
- **`demo/particles/slime-jump.mirian.ts`** / **`slime-land.mirian.ts`**: `ParticleDef`
  verdes (leque para baixo `70..110` ao decolar; respingo lateral `-55..55` ao pousar),
  gradiente da luz `#8af0b5` para a sombra `#1f8a4c`.
- **`demo/scripts/slime-dust.ts`**: `SlimeDust` — espelho do `PlayerDust`: `ParticleEmitter`
  e detecta transicoes do corpo (decolar → `slime-jump`, aterrissar → `slime-land`),
  emissao nos pes do slime.

## Regras de desenho

- Sem `SpriteSheet`/`PixelSpriteSheet` (Node/testes): `fillRect` com a cor de fallback
  (com squash aplicado no retangulo, igual ao sprite).
- Com sheet (browser): `sheet.draw(renderer, x, y, w, h, frame)` no retangulo escalado.

## Particulas

Reuso total da arquitetura da Rodada 10 (`ParticleEmitter` + `ParticleDef` declarativos):
so a orquestracao de direcao/posicao e propria do slime (`SlimeDust`).

## Testes

- `tests/sprite.test.ts`: slime incluso na validacao dos sprites da demo (dimensoes 20x12,
  frames iguais) — pega sprite quebrado no CI, nao no boot do browser.
- `tests/particles.test.ts`: `slime-jump` e `slime-land` passam em `assertValidParticle`.
- `tests/gameplay.test.ts`: slime tem `SlimeDraw` + `SlimeDust`; **decola de verdade**
  (fica no chao primeiro, depois some dele subindo com `velocity.y < -100`) e emite
  particulas. Total: 166 green.

## Validacao

`npm run typecheck` (3 configs), `npm test` (166/166), `npm run build`, `npm run build:demo`,
serve + smoke 200 em `sprites/slime.mirian.js`, `particles/slime-jump|land.mirian.js` e
`scripts/slime-dust.js`/`slime-draw.js`/`enemy.js`.