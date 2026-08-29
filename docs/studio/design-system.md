# Design System — Mirian Engine (GameEditor / IDE)

> Design system **padrão** do GameEditor e da UI web da Mirian Engine.
> Tutorial de uso: um `<style data-theme>`? Não — tokens são CSS custom
> properties em `:root` / `[data-theme]`; componentes são classes utilitárias
> simples (`${ds.button}`) em TS puro, sem framework. Tema **escuro** default
> e **claro** alternativo (`data-theme="light"`).

## Princípios

1. **Compacto e denso** — IDE: densidade alta (linhas de ~24px em painéis).
2. **Atenção a interpretação da tela** — cor reservada para estado/ênfase;
   estrutura vem de bordas e superfícies, não de sombras carregadas.
3. **Acessível** — foco visível sempre; contraste AA nos pares de texto;
   tela não é única via (kbd hints, tooltips, aria em controles form).
4. **Determinístico** — nenhum layout depende de largura de fonte/emoji;
   tudo em px no sistema de espaçamento.
5. **API-first de novo** — componentes são funções TS (`h('button',{cls:...})`),
   nunca HTML duplicado (same builder usado em demo e editor).

## Tokens

### Cores (tema escuro)

```css
:root, [data-theme="dark"] {
  /* superfícies */
  --ds-bg-0: #0e1116;   /* app/activity bar/fundo */
  --ds-bg-1: #141922;   /* workspace, painéis */
  --ds-bg-2: #1a2130;   /* inputs, item hover, flut  </-->
  --ds-bg-3: #212b3d;   /* selecionado */
  --ds-overlay: rgba(10, 13, 19, 0.72);

  /* texto */
  --ds-text-1: #e6ecf5;
  --ds-text-2: #9fb0c7;
  --ds-text-3: #5f6f8a;
  --ds-text-muted: rgba(159, 176, 199, 0.45);

  /* bordas/divisores */
  --ds-border: #20293a;
  --ds-border-strong: #2c3952;

  /* marca */
  --ds-accent: #3ecb77;            /* slime green (paleta da engine) */
  --ds-accent-strong: #4ddb8a;
  --ds-accent-ink: #0b2417;        /* texto sobre accent */

  /* semânticas */
  --ds-info: #58a6ff;
  --ds-success: #3ecb77;
  --ds-danger: #f2545d;
  --ds-warn: #f0a959;

  /* misc */
  --ds-checker-a: #1b2230;   /* fundo de transparência */
  --ds-checker-b: #10141b;
  --ds-shadow: rgba(0, 0, 0, 0.4);
}
```

### Tema claro (delta)

```css
[data-theme="light"] {
  --ds-bg-0: #f4f6f9; --ds-bg-1: #ffffff; --ds-bg-2: #eef1f5; --ds-bg-3: #e6f3ec;
  --ds-overlay: rgba(20, 30, 45, 0.35);
  --ds-text-1: #17202e; --ds-text-2: #4a5768; --ds-text-3: #8592a5;
  --ds-text-muted: rgba(74, 87, 104, 0.45);
  --ds-border: #d6dce6; --ds-border-strong: #b9c2d0;
  --ds-accent: #1f9d57; --ds-accent-strong: #178a4c; --ds-accent-ink: #ffffff;
  --ds-checker-a: #e7ebf1; --ds-checker-b: #d8dee8;
}
```

### Tipografia / espaçamento / raio / movimento

```css
:root {
  /* tipografia */
  --ds-font-ui: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --ds-font-code: ui-monospace, "Cascadia Code", Consolas, monospace;
  --ds-text-xs: 11px; --ds-text-sm: 12px; --ds-text-md: 13px;
  --ds-text-lg: 15px; --ds-text-xl: 17px;
  --ds-mono: 12px;            /* código / números em canvases */

  /* espaçamento (base 4) */
  --ds-space-1: 4px;  --ds-space-2: 8px;  --ds-space-3: 12px;
  --ds-space-4: 16px; --ds-space-5: 24px; --ds-space-6: 32px;
  --ds-space-7: 48px;

  /* raio / foco */
  --ds-radius-sm: 4px; --ds-radius-md: 6px; --ds-radius-lg: 8px;
  --ds-radius-pill: 999px;
  --ds-focus: 0 0 0 2px var(--ds-accent);

  /* movimento */
  --ds-dur-fast: 120ms; --ds-dur: 180ms; --ds-dur-slow: 260ms;
  --ds-ease: cubic-bezier(0.2, 0, 0.2, 1);

  /* profundidade */
  --ds-z-static: 0; --ds-z-sticky: 100; --ds-z-dropdown: 1000;
  --ds-z-tooltip: 1200; --ds-z-toast: 1500; --ds-z-modal: 2000;
}
```

Resumo de regras de uso:

- **Sampling/accent:** nunca em texto corrido; só em status, foco, ênfase do
  item ativo e canvas seleção.
- **Sombra:** apenas sobreposições (dropdown/modal/toast) com `--ds-shadow`.
- **Texto:** `--ds-text-1` (títulos/corpo), `--ds-text-2` (secundária),
  `--ds-text-3` (labels de propriedade), `--ds-text-muted` (placeholders).

## Layout do shell (IDE)

Medidas padrão (px): titlebar `40`, activity bar `48`, sidebar `260`
(colapsada `44`), tabbar `36`, toolbar `40`, statusbar `24`, icon `16`,
icon-button `28`.

```
┌ titlebar ──────────────── (logo · projeto · ações salvar/rodar)
├ activity │ tabbar ─────── ┬
│   bar    │ toolbar         │
│  (48)    │ ┌sidebar─────┬──┤ camada de canvas/trabalho
│          │ │ (260)esc.  │  │
│          │ └────────────┴──┤
├ statusbar ─────────────────┴
```

- A camada de trabalho ocupa o resto; sidebar agrupa **Explorer / Palette /
  Properties / Layers** (abas ou colapsáveis).
- Modelo de densidade: comando/toolbar `32`, linha de lista `24`, célula de
  tela `--ds-space-2` de padding.

## Componentes

Regra geral: `focus-visible` sempre aplica `--ds-focus`; bordas `1px` com
`--ds-border`; hover troca `--ds-bg-3`; desabilitado = `--ds-text-muted` +
cursor `not-allowed`.

- **Button** — variantes `primary` (fundo `--ds-accent`, texto
  `--ds-accent-ink`), `default` (bg-2), `ghost` (transparente, só hover),
  `danger` (borda/texto danger). Denso `24`, normal `32`. Ícone à esquerda.
- **IconButton** — `28×28`, `--radius-sm`, só ícone (tooltip informa).
- **Input / Textarea / Select** — bg-2, borda border-strong, foco focus;
  label de propriedade em `--ds-text-3`, valor texto-1; `font-code` p/ campos
  de código; placeholder `--ds-text-muted`.
- **Checkbox / Toggle** — toggle 28×16 com thumb circulado; label à direita.
- **Toolbar** — linha `40`, expansível no overflow, separador vertical
  `--ds-divider`.
- **Tabs** — tabbar `36`, aba ativa: fundo bg-1, borda inferior 2px accent,
  botão fechar `×` aparece no hover.
- **Panel** — bg-1, header `32` com título xs + ações à direita; corpo
  scrollável.
- **List / Tree** — linha `24`, nível indentado 12, ícone 14-16, item
  selecionado `--ds-bg-3` + accent tick; hover bg-2.
- **Statusbar** — bg-0, texto xssm, segmentos: posição do cursor,
  zoom, formato ativo, tema, mantenha tooltip junto.
- **Dialog (modal)** — overlay `--ds-overlay`, painel bg-1 com titlebar,
  `--radius-lg`, `--ds-shadow`, foco preso, Esc fecha (com cancel handle).
- **Toast** — `--radius-md`, duração 2.4s, sucesso=success/danger=&c.
- **Tooltip** — aparecer em 250ms, onClick só foco; TIP em `--ds-font-code`.
- **Kbd** — `--ds-font-code`, borda solid bg-3, `--ds-radius-sm` (ex. `Ctrl+S`).

## Ícones

SVG inline, stroke, 16×16, stroke-width `1.5`, round caps/joins; nomes por
função (não por desenho): `icon('play')`. Conjunto inicial:

```
project folder  file  sprite(grid)  map  particle  script
new  open  save  save-as  run  stop  playtest
undo  redo  zoom-in  zoom-out  zoom-fit  grid  ruler
brush  eraser  eyedropper  move  layers  collapse  expand
plus  trash  chevron-left/right/down  close  check  gear  theme
```

## Tela de canvas de trabalho

- Fundo **checkerboard** com `--ds-checker-a/b` (transparência); pixel de
  desenho sempre em escala inteira (nearest-neighbor).
- **Grid**: visível ou não (`grid`), cor `--ds-border-strong` @ 40%.
- Seleção / hover: `--ds-accent` a 25% de preenchimento e borda 1px accent.
- Linhas de medição/espiral no zoom-fit: no máximo 1.5px ao rasterizar para
  tela (não desenhe sub-pixel).

## Como consumir

- **Shim CSS**: `editor/styles.css` carrega os dois blocos de tokens acima; em
  `demo` apenas o de marca/superfícies (a UI do jogo não precisa do sistema).
- **Componentes TS**: `editor/app/ui.ts` exporta helpers (`button()`,
  `icon(name)`, `h(selector, props, children)`) usados por todos os módulos;
  NUNCA crie classes estilo novo fora do design system.
- **Tema**: `theme.ts` alterna `data-theme` no `<html>`; preferência
  persistida (localStorage) com fallback `prefers-color-scheme` e nunca
  piscando no boot (inline NO HEAD).