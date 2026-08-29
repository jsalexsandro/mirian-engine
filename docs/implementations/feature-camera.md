# feat-camera — Camera2D para navegação

> Referência: [`plan.md`](../plan.md) → `feat-camera`

## Objetivo

Câmera **agnóstica** (`src/core/`) que converte a posição do mundo em transform de tela **sem tocar em canvas**. Desenha-se o mundo transladado por ela.

## API

```ts
class Camera2D {
  position: Vec2
  rotation: number
  zoom: number
  screenWidth / screenHeight

  follow(entity, opts?: { offset?: Vec2; smooth?: number }): this
  update(dt: number): void   // dt em segundos; smooth trava (0) ou interpola
  apply(renderer): void      // pushTransform centralizando o alvo na tela
  pop(renderer): void        // popTransform
  setViewport / clearFollow
}
```

Smooth é **independente de fps**: `t = min(1, smooth * dt * 60)` — `smooth 0.12` ≈ 12% por frame a 60fps, e segue correto em telas de 30/120/144Hz.

`apply` calcula o offset de tela: `screenW/2 - pos.x, screenH/2 - pos.y` — o mundo corre sob a câmera.

## Uso na demo

Os **eventos** do `Game` fazem o push/pop (script do usuário, sem mudar a engine):

```ts
game.events.on('frameStart', () => { renderer.clear('#151a25'); camera.apply(renderer) })
game.events.on('frameEnd', () => camera.pop(renderer))
```

o componente `CameraFollow` (demo) chama `camera.follow(...)` no attach e `camera.update(dt)` por frame.

## Testes a cobrir (`feat-tests`)

- [x] follow trava na entidade; com offset desloca; smooth interpola; `clearFollow` solta; `apply`/`pop` contam transform no `CountingRenderer`