import {
  createManifest,
  type ProjectManifest,
  type ProjectTemplate,
} from './manifest.ts'

export interface TemplateFile {
  path: string
  content: string
}

export interface ProjectTemplateSet {
  manifest: ProjectManifest
  files: TemplateFile[]
}

const BOOT = `// Boot do projeto — criado pelo GameEditor (template).
// O playtest completo (mapa + sprites + registros de prefab) chega junto do
// Map Editor (Rodada R3); até lá, rodar a pasta depende só deste script.
import { createBrowserGame } from 'mirian-engine/browser'
import { Scene } from 'mirian-engine'

const canvas = document.getElementById('game') as HTMLCanvasElement
if (!canvas) throw new Error('Elemento <canvas id="game"> nao encontrado')

const game = createBrowserGame(canvas)
game.loadScene(new Scene())
game.run()
`

const HERO = `// Mirian Sprite v1 — sprite por pixels da Mirian Engine (editável)
import type { PixelSpriteData } from 'mirian-engine'

const hero: PixelSpriteData = {
  version: 1,
  name: "hero",
  palette: {
    B: "#0d47a1",
    p: "#4fc3f7",
    W: "#e1f5fe",
    K: "#1a2639"
  },
  frames: [
    {
      rows: [
        "....BB....",
        "...BppB...",
        "..BppppB..",
        "..BWKppB..",
        "..BppKWB..",
        "..BppppB..",
        "..BppppB..",
        "...BBBB...",
        "..BpKKpB..",
        "..BpKKpB.."
      ]
    }
  ]
}

export default hero
`

const GROUND_ROWS = [...Array.from({ length: 15 }, () => 'G'.repeat(16)), 'g'.repeat(16)]

const GROUND = `// Mirian Sprite v1 — sprite por pixels da Mirian Engine (editável)
import type { PixelSpriteData } from 'mirian-engine'

const ground: PixelSpriteData = {
  version: 1,
  name: "ground",
  palette: {
    G: "#4a5a78",
    g: "#394963"
  },
  frames: [
    {
      rows: [
${GROUND_ROWS.map((r) => `        "${r}"`).join(',\n')}
      ]
    }
  ]
}

export default ground
`

const MAP_GROUND = '1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1'
const MAP_SKY = '0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0'
const MAP_LEDGE = '0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0'

const MAP = `// Mirian Map v1 — mapa por dados da Mirian Engine (editável)
import type { MapData } from 'mirian-engine'
import ground from './sprites/ground.mirian.ts'

const level: MapData = {
  version: 1,
  name: "level",
  size: { x: 640, y: 360 },
  background: "#151a25",
  palette: {
    "1": { color: "#4a5a78", solid: true, auto: "ground" }
  },
  sprites: { ground },
  layers: [
    {
      name: "world",
      z: 0,
      cols: 16,
      rows: 9,
      data: [
        ${MAP_SKY},
        ${MAP_SKY},
        ${MAP_SKY},
        ${MAP_SKY},
        ${MAP_SKY},
        ${MAP_SKY},
        ${MAP_SKY},
        ${MAP_LEDGE},
        ${MAP_GROUND}
      ]
    }
  ],
  objects: [],
  zones: [],
  tileSize: 40,
  spawns: {
    game: [20, 300],
    player: [40, 280]
  }
}

export default level
`

/**
 * Monta a árvore inicial de um projeto novo: manifesto + script de boot
 * (+ sprite/mapa no template platformer). O manifesto é o que regista os
 * assets (.mirian.ts) listados.
 */
export function buildProject(input: {
  name: string
  slug: string
  template: ProjectTemplate
}): ProjectTemplateSet {
  const manifest = createManifest(input)
  const files: TemplateFile[] = []
  if (input.template === 'platformer') {
    files.push(
      { path: 'sprites/hero.mirian.ts', content: HERO },
      { path: 'sprites/ground.mirian.ts', content: GROUND },
      { path: 'maps/level.mirian.ts', content: MAP }
    )
  }
  manifest.assets = files.map((f) => f.path)
  files.push({ path: 'main.ts', content: BOOT })
  files.unshift({
    path: 'project.mirian.json',
    content: JSON.stringify(manifest, null, 2) + '\n',
  })
  return { manifest, files }
}