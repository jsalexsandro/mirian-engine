# Arquitetura & Filosofia da Engine

Regra de ouro: **primitiva avulsa + wrapper fino de `Component` quando precisa viver no loop.**

## Component ou classe avulsa?

| O que é | É... | Por quê |
|---|---|---|
| `Vec2`, `AABB` | classe pura de dados / matemática | sem ciclo de vida, sem entity |
| `ParticleEmitter`, `Animation`, `SpriteGrid`, `SpriteSheet`, `Camera2D` | classe avulsa de engine (recurso) | ferramenta agnóstica; entra no loop só via wrapper |
| `Alarm`, `Blackboard`, `StateMachine` (+ steering/percepção) | classes avulsas embutíveis | compõem dentro de um controller sem entity própria |
| `RigidBody`, `AABBCollider`, `PhysicsWorld` | `Component` | precisam de estado por frame e movem a entity |
| `PlayerController`, `SlimeController`, `SlimeDust`, `PlayerDust`, `AnimatedSprite`, `CameraFollow` | `Component` | comportamento / draw / efeito que o loop faz rodar |

## Por que "nem tudo é Component"

`Component` é o bloco **vivo**: preso a uma `Entity` (posição + scene + `onUpdate`/`onDraw` no game loop). Colisão já é toda componente — as peças que precisam de física **são** componentes. Transformar matemática, emitters e timers em Component traria ciclo de vida e acoplamento a entity sem nenhum ganho.

## O padrão wrapper

Primitiva (que não sabe de DOM nem de loop) + Component fino que a pluga na cena:

- `ParticleEmitter` (classe) -> `SlimeDust` / `PlayerDust` (componentes que emitem no palco)
- `Animation` (classe) -> `AnimatedSprite` (componente de draw)
- `Camera2D` (classe) -> `CameraFollow` (componente de câmera)

## Regra prática

- Precisa de `this.entity` (posição, scene, serviços) ou roda todo frame? -> **Component**
- É puro, opcional ou embutível dentro de outro componente? -> **classe avulsa**

Se amanhã um recurso entrar no loop, o caminho é criar o wrapper, não militarizar o recurso.