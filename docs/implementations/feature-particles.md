# Partículas — `feat-particles`

Rodada 10. Partículas por código: um emissor no **núcleo agnóstico** cujas "animações" são **dados declarativos** (`.mirian.ts`) — como sprites e seus clipes.

## Conclusão da rodada

### Dados — as partículas são scripts (`src/core/particle/particle-data.ts`)

`PARTICLE_VERSION` + `ParticleDef`: um def declarativo editável, espelhando `PixelSpriteData`:
- `name`, `colors[]` (ton sorteado no nascimento), ranges `size`/`speed`/`life`, `angle` **em graus** (+x direita, -y cima; convertido para rad na emissão), `gravity`, `drag?`, `shrink?`, `count?` (burst).
- **`gradient?`** — a "animação" da partícula ao longo da vida: `{ from, to, steps?, loop? }` — a cor começa em `from` e evolui até `to`; `steps` discretiza em passos retro; `loop` faz ida-e-volta pelo tempo de vida (como um clipe que loopa).
- **`validateParticle`/`assertValidParticle`** — mesmos erros PT de `validateSprite`: version, name, cores hex, `0 <= min <= max` (exceto `angle`, que admite negativos), gravity, drag >= 0, count inteiro, gradient válido.
- Utilitários exportados: `gradientT(t, steps?, loop?)` (remapa t no ciclo/degraus) e `lerpColor(from, to, t)` (interpola hex por byte).

### Serializador (`src/core/particle/particle-serializer.ts`)

`particleToScript(def)` emite `.mirian.ts` determinístico (ordem canônica, números limpos, `import type { ParticleDef }`) com **round-trip** — mesmo pedigree de `spriteToScript`/`MapSerializer`.

### Emissor (`src/core/particles.ts`)

`ParticleEmitter` continua **classe avulsa (não `Component`)**: `update(dt)` no loop, `draw(renderer)` no render, cap `maxParticles` descartando as antigas.
- `emit(x, y, options)` — opções avulsas (ângulos em **rad**).
- **`emitDef(x, y, def, emission?)`** — usa um `ParticleDef`: sorteia ranges, converte graus→rad; `emission` só orquestra a emissão (não faz parte dos dados): `{ ox?, oy?, mirror? }` — `mirror` espelha o ângulo horizontalmente (voluta sai para trás dos dois lados).
- Por partícula: `gravity`/`drag` integram, `shrink` encolhe com a vida e o **gradient** avança `color` ao longo da vida (headless loga a cor corrente via `fillRect`).

### Demo (`demo/particles/*.mirian.ts`)

- `dust-run.mirian.ts` (voluta p/ trás-cima, gradient 3 passos), `dust-jump.mirian.ts` (cunha −135°..−45°), `dust-land.mirian.ts` (cunha −144°..−36°) — **defs declarados, ângulos legíveis em graus**.
- `PlayerDust` só decide **direção/posição** (`mirror` e offset `-back*10`); todo o resto vem dos scripts. Gated por `GameState.phase === 'playing'`.

### Exports (`src/index.ts`)

`ParticleEmitter` (+ `Particle`, `ParticleEmitOptions`, `ParticleEmission`, `ParticleRange`), `PARTICLE_VERSION`, `validateParticle`, `assertValidParticle`, `gradientT`, `lerpColor`, tipos `ParticleDef`/`ParticleGradient`/`ParticleValidateResult`, `particleToScript` (+ options).

## Testes (162 verdes)

`tests/particles.test.ts` (22):
- emissor: count, integração exata (`x=105`, `y=101`), expiração, shrink, cap, clear, `fillRect` por partícula;
- def: graus→rad (`0° = +x`), `mirror` preserva vertical e inverte horizontal, gradient anima cor; `gradientT` steps/loop;
- validação: version, name vazio, cores, min>max, count, gradient;
- round-trip: `particleToScript` → eval do literal → `assertValidParticle` + `deepEqual` com o def original; ângulos legíveis em graus no emitido.

`tests/gameplay.test.ts` (integração na demo, inalteradas): parado não levanta poeira; correndo `active > 0`; salto → descarga e expiração.

## Aceite da rodada

- [x] Partículas são scripts: `ParticleDef` declarado + validação + serializer com round-trip
- [x] "Animação" de partícula via `gradient` (cores por byte ao longo da vida, steps retro/loop)
- [x] Ângulos em graus na autoria; `emitDef` com `emission.mirror` para direção
- [x] Demo: poeira nos 3 casos com defs em `demo/particles/`
- [x] `npm run typecheck` (3 configs) limpo; `npm test` 162/0; `build` + `build:demo` + smoke 200
- [x] Docs atualizadas (`plan.md` Rodada 10 refino + este arquivo)

## Próximos passos naturais

- **Puff pixel-art**: `gradient` já anima cor; falta `Sprite` por partícula (`PixelSpriteData` de fumaça), desenhado via interface `Sprite` com `flip`/escala.
- **Trail** reutilizando `emitDef` com `rate` (hoje o stream é do componente).
- Faísca/rebote ao **destruir** inimigos ou saltar sobre eles (já há `bounce`).
- `fillCircle` para fumaça redonda (basta a interface `Renderer`/desenho por `shape`).