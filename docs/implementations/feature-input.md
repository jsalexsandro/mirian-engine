# feat-input — Backend teclado/mouse

> Referência: [`plan.md`](../plan.md) → `feat-input`

## Objetivo

Ler teclado e mouse em `KeyboardMouseInput implements InputSource`. Distingue **pressionado contínuo** (`isDown`) de **borda de evento** (`isPressed` — TRUE só no frame em que a tecla foi apertada).

## Contrato (mudança no núcleo)

`InputSource` ganhou o hook opcional

```ts
flushFrame?(): void
```

`Game.drawFrame` chama `this.input?.flushFrame?.()` no fim de cada frame. Assim o conceito de **frame** (que pertence ao núcleo) dita quando a "borda" expira — funcionando do mesmo jeito em qualquer backend.

## `KeyboardMouseInput`

- `keydown` (ignora `e.repeat`) → adiciona a `down` **e** a `pressed`; `keyup` → remove de `down`.
- `flushFrame()` limpa `pressed` (borda só dura 1 frame).
- Normalização de tecla: 1 caractere → minúscula (`a`); nomes multi-char preservados (`ArrowLeft`).
- Mouse: `mousemove` atualiza `mouse` (`Vec2` vivo); botões como chaves `mouse0/1/2` com `down`/`pressed`.

## Uso

```ts
if (game.input?.isDown('ArrowLeft') || game.input?.isDown('a')) ...
if (game.input?.isPressed('mouse0')) ...   // clique deu exatamente uma vez
```

## Critério de aceite

- [x] Testado indiretamente: `tests/demo-integration` (headless com input nulo não quebra)