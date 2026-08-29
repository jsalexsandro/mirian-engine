# feat-demo — Mini game "Player + colisão"

> Referência: [`plan.md`](../plan.md) → `feat-demo`

## Objetivo

Primeiro jogo usando a API pública: player que anda, colide com paredes e é seguido por câmera — tudo como **scripts** (`demo/`), sem tocar na engine.

## Estrutura

```
demo/
├── index.html            # canvas + hint WASD
├── main.ts               # boot: createBrowserGame + câmera via eventos + moedas animadas + game.run()
└── scripts/
    ├── build-level.ts    # quarto 1200×800 + paredes + player + PhysicsWorld
    ├── player-controller.ts  # input → velocity.x; pulo (Space/W/↑) se onGround
    ├── body-draw.ts      # desenha o AABBCollider colorido (onDraw)
    ├── camera-follow.ts  # cam.follow no attach + cam.update(dt) por frame
    ├── animate.ts        # componente genérico AnimatedSprite (sheet + Animation)
    └── coins.ts          # spritesheet de moeda procedural (canvas) + entidades moeda
```

> `box-collider.ts` da Rodada 2 foi absorvido pelo núcleo: hoje é `AABBCollider` (`feat-physics`).

## Mapa do mundo

- 1200×800, paredes nas 4 bordas (40px) + 4 obstáculos
- player 32×32 ciano **com física** (gravidade + pulo pelo `PhysicsWorld`), paredes azul-acinzentado, fundo escuro
- moedas douradas animadas (spritesheet procedural 8 quadros) espalhadas pelo mundo
- câmera 640×480 segue com `smooth: 0.12`

## Servir (zero deps)

- `server.mjs` — infra de `node:http` (sem dependências): serve `build/` com regras simples
  - `/` → `demo/index.html`
  - `/src/*` → `build/src/*`
  - demais (main.js, scripts/*) → `build/demo/*`
- `tsconfig.demo.json` — estende o base, `rootDir "."`, `outDir build`, compila `demo`+`src`; `rewriteRelativeImportExtensions` gera imports `.js` consumíveis pelo browser
- `npm run serve` → build + build:demo + sobe em `http://localhost:8000`

## Agnosticismo (prova real)

`tests/demo-integration.test.ts` importa `buildLevel`/`BoxCollider` da demo e roda 300 frames num `Game` com `FakeClock` e **renderer nulo** — o mesmo código do jogo roda no Node sem DOM. Para isso, os componentes da demo **evitam parameter properties** do TypeScript (Node strip-only não as suporta).

## Critério de aceite

- [x] `npm run serve` abre a demo; grafo completo de módulos responde 200
- [x] player não atravessa paredes após simulação headless