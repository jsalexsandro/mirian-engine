# feat-events — Emitter tipado

> Referência: [`plan.md`](../plan.md) → `feat-events`

## Objetivo

Base de comunicação da engine ("**tudo é scripts**" = scripts reagem a eventos). Um `Emitter` genérico mapeia nome de evento → tipo do payload, dando **tipagem completa** ao emissor.

## API

```ts
// src/core/events.ts
type Listener<T> = (payload: T) => void

export class Emitter<Events extends Record<keyof Events, unknown>> {
  on<K extends keyof Events>(name: K, fn: Listener<Events[K]>): () => void
  //    retorna função "off" inline: const off = ev.on('x', h); off()

  off<K extends keyof Events>(name: K, fn: Listener<Events[K]>): void
  once<K extends keyof Events>(name: K, fn: Listener<Events[K]>): void
  emit<K extends keyof Events>(name: K, payload: Events[K]): void
  clear(): void
  readonly listenerCount: number
}
```

## Decisões

- `on` retorna um **cancelador** (design ergonômico: `onDestroy` = chamar o cancelador).
- `once` remove o listener após `emit` (por referência de função — `useRef` style).
- `emit` roda os listeners na ordem de registro; exceções de um listener **não** impedem os demais (erros são re-thrown após o lote, para o dev ver).
- `clear` remove todos (usado no teardown de cena).

## Uso previsto

```ts
type GameEvents = { sceneChange: { from: Scene | null; to: Scene } }
const events = new Emitter<GameEvents>()
events.on('sceneChange', ({ to }) => console.log(to))
```

## Testes a cobrir (`feat-tests`)

- `on`/`emit` chamam com payload correto
- cancelador retornado por `on` des-registra
- `off` por referência remove apenas aquele listener
- `once` dispara exatamente 1 vez
- nenhuma operação quebra sem listeners
- `clear` zera listeners
- erro em um listener não silencia os demais