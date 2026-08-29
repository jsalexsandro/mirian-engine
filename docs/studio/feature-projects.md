# Studio — Módulo Projetos (R1)

> Documento do módulo **Projetos**: a tela principal do estúdio — home,
> assistente, manifesto, templates e a API de disco via Node.

## Modelo e manifesto

Projeto = pasta `content/<slug>` no disco. O manifesto `project.mirian.json`
(v1) é o coração: guarda fonte de verdade (nome, template, engine, entry,
`assets`) e o que o editor salva por operação. Regras:

- `version` fixa em 1; `slug` do manifesto deve casar com o slug da rota;
- `assets` lista caminhos relativos que o Sprite/Map Editor gerenciam
  (os `.mirian.ts` de `sprites/` e `maps/`);
- `updatedAt` é regravado em toda gravação (`PUT`/`PUT files`).

## Templates

Cada template (`buildProject(name, slug, template)`) monta a árvore inicial:

- **Empty** — jogo mínimo: manifesto + `main.ts` + um sprite placeholder
  (para o usuário já experimentar o Sprite Editor).
- **Platformer** — jogo de plataforma de exemplo: sprite do jogador, mapa
  inicial e `main.ts` de boot com physics.

## Cliente no navegador (`projects/store.ts`)

O editor **nunca toca o disco**: tudo passa pela API do `server.mjs`. O
cliente HTTP:

| Método | Chama | Falha |
|---|---|---|
| `list()` | `GET /api/projects` | `ApiError(500)` se servidor desligado (mensagem clara) |
| `get(slug)` | `GET /api/projects/:slug` | `ApiError(404)` se não existe |
| `create({slug, files[]})` | `POST /api/projects` | `ApiError(409)` slug duplicado |
| `readFile(slug, path)` | `GET /api/projects/:slug/files/*path` | `ApiError(404)` |
| `saveFile(slug, path, text)` | `PUT /api/projects/:slug/files/*path` | `ApiError(404)` |
| `remove(slug)` | `DELETE /api/projects/:slug` | `ApiError(404)` |

`ApiError` carrega `status` para a UI decidir a mensagem (409 → “slug já
existe”, 404 → “projeto não encontrado”, conexão recusada → “estúdio offline”).

## Fluxos da tela principal

- **Home** (`projects/home.ts`): lista recentes (grade), botão novo,
  abrir/duplicar/excluir por projeto. O vazio mostra um “primeiro projeto”.
- **Assistente** (`projects/wizard.ts`, 2 passos): (1) nome + slug
  (auto-gerado do nome, editável, valida `^[a-z0-9]+(?:-[a-z0-9]+)*$`) +
  template + destino `content/<slug>`; (2) resumo + criar.
- **Criar**: monta os arquivos do template + manifesto → `create()` → abre o
  workspace. Erros (409 etc.) aparecem em toast no próprio assistente.
- **Duplicar**: gera um slug novo (sufixo `-2`, `-3`…), copia os arquivos e
  **reescreve o `project.mirian.json` da cópia** (`slug`, `name`,
  `createdAt`/`updatedAt` novos). Pode falhar por 409 se o sufixo esbarrar.
- **Excluir**: confirma em diálogo antes de `DELETE`.
- **Abrir** → **workspace** (`app/workspace.ts`): activity bar (Projetos /
  Sprites / Mapas) + sidebar (árvore de arquivos; listagem de assets) + stage.

## API de disco (`server.mjs`)

Contrato completo na tabela de `docs/studio/plan.md`. Detalhes de
implementação:

- `slug` revalidado no servidor (`^[a-z0-9]+(?:-[a-z0-9]+)*$` — **o cliente e
  o servidor validam igual**);
- caminhos de arquivo sempre resolvidos com `path.join(root, path)` e
  **rejeitando `..`** (path traversal fora da pasta do projeto → 400);
- Node grava via `fs.writeFile` — **bytes exatos (LF)**, sem risco de CRLF
  (git e o editor dependem disso para os `.mirian.ts`);
- `content/` está no `.gitignore` (dados de usuário);
- `POST /api/projects` aceita `{slug, files[]}` porque a criação grava a
  árvore inteira de uma vez; as rotas `files/*` (R2) cobrem o save granular.

## Testes

- `project-manifest.test.ts` (R1) — validação do manifesto da própria home
  (slug, assets, campos de tempo) e o template `buildProject` round-trip.
- Smoke manual: criar → abrir → duplicar → excluir com a UI em
  `http://localhost:8000` e os arquivos conferidos em `content/<slug>`.