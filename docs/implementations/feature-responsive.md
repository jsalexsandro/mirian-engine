# feat-responsive — Janela virtual + DPR

> Referência: [`plan.md`](../plan.md) → `feat-responsive`

## Objetivo

O jogo usa **resolução lógica fixa** (a demo: 640×480) e o canvas é **escalado para a janela do navegador** com dois modos:

- **`contain` (letterbox)**: preserva a proporção 4:3 e deixa barras ao redor.
- **`fill` (width-control, padrão da demo)**: preenche a janela **sem barras** — a largura do mundo fica presa em 640 e a **altura lógica se expande** (a câmera passa a enxergar mais mundo na vertical). Nada é esticado/distorcido.

Com **devicePixelRatio**, texto/linhas ficam nítidos em telas retina. Mundo, câmera e coordenadas de desenho usam **unidades lógicas** o tempo todo.

## Como funciona

1. A janela real (`window.innerWidth/innerHeight`) é comparada com a largura lógica (`640`).
   - `contain`: `scale = min(availW / logicalW, availH / logicalH)`.
   - `fill`: `scale = availW / logicalW`; a altura lógica vira `availH / scale`.
2. O buffer interno do canvas vira `round(cssW * dpr) × round(cssH * dpr)`; o CSS exibe `cssW × cssH`.
3. `ctx.setTransform(dpr * scale, ...)` → o desenho continua em coordenadas **lógicas**, mas rasteriza em `dpr×` de (5000 linhas a mais que o mundo); cada unidade lógica = `scale` px de tela, nítida em retina.
4. No modo `fill`, o `CanvasFitter` também chama `camera.setViewport(logicalWidth, fit.logicalHeight)` para a câmera acompanhar a altura extra.
5. O CSS do contêiner (grid `place-items: center`) centraliza o canvas; o fundo da página vira as "barras" (só no `contain`).

## API

```ts
// src/platform/browser/canvas-renderer.ts
class CanvasRenderer {
  resize(cssWidth: number, cssHeight: number, dpr: number, scale = 1): void
  // transform resultante = dpr * scale (é o que "liga" o fit ao desenho)
}

// src/platform/browser/fit.ts
computeFit(availW, availH, logicalW, logicalH, mode = 'contain'):
  { scale, width, height, logicalWidth, logicalHeight }  // pura, testável

class CanvasFitter extends Component {
  constructor(options: {
    width?: number; height?: number; maxDpr?: number;
    mode?: 'contain' | 'fill'; camera?: Camera2D  // fill: sync do viewport
  })
}
```

**Detalhe do `clear()`**: setting `canvas.width` zera o estado do contexto; o `clear()` passa por transformação identidade (`fillRect` do buffer inteiro) e retorna ao `setTransform(dpr * scale)` — sem isso, em escalas < 1 sobraria uma faixa não-limpa.

> **Bug corrigido**: antes o `resize` aplicava só `setTransform(dpr)` — em `contain` o jogo desenhava 640 lógicos dentro de um canvas de `640·scale` css, deixando "bordas" internas no eixo largo. Agora o `scale` entra na transform e o desenho cobre o canvas inteiro.

## Uso (demo)

```ts
scene.add(new Entity('ui').addComponent(
  new CanvasFitter({ width: 640, height: 480, mode: 'fill', camera })
))
```

## Critérios de aceite

- [x] `contain` preserva a proporção 4:3 e não estoura a janela (`computeFit` puro)
- [x] `fill` preenche a janela inteira sem barras: largura lógica fixa em 640, altura lógica adapta (nada de esticar)
- [x] transform = `dpr * scale` → o desenho lógico cobre o canvas inteiro em ambos os modos
- [x] buffer ≥ exibição (DPR ≥ 1) → sem serrilhado em retina (cap `maxDpr` 2)
- [x] redimensionar a janela re-aplica o fit em tempo real (`window.resize` + `apply()` + `setViewport`)
- [x] `clear()` cobre o buffer inteiro em qualquer escala (transform identidade → volta ao `dpr * scale`)
- [x] no `fill` a câmera acompanha a altura lógica extra via `setViewport`