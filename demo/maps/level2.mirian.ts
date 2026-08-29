// Mirian Map v1 — nível 2 (escalada em torre de plataformas)
import type { MapData } from '../../src/core/map/map-data.ts'
import ground from '../sprites/ground.mirian.ts'

const SOLID = '#'
const EMPTY = '.'
const ROWS = [
  SOLID.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(30) + SOLID.repeat(2) + EMPTY.repeat(28),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  EMPTY.repeat(60),
  SOLID.repeat(60),
]
const data = ROWS.flatMap((row) =>
  [...row].map((cell) => (cell === SOLID ? 1 : 0))
)

const level2: MapData = {
  version: 1,
  name: "level2",
  size: {
    x: 2400,
    y: 720
  },
  background: "#1a2029",
  palette: {
    "1": {
      color: "#4a5a78",
      solid: true,
      auto: "ground"
    }
  },
  sprites: {
    ground
  },
  layers: [{ name: "world", z: 0, cols: 60, rows: 18, data }],
  objects: [
    { id: "obj-1", type: "platform", x: 300, y: 588, w: 140, h: 32 },
    { id: "obj-2", type: "platform", x: 520, y: 476, w: 140, h: 32 },
    { id: "obj-3", type: "platform", x: 740, y: 368, w: 140, h: 32 },
    { id: "obj-4", type: "platform", x: 940, y: 260, w: 140, h: 32 },
    { id: "obj-5", type: "platform", x: 1150, y: 146, w: 140, h: 16, props: { oneWay: true } },
    { id: "obj-6", type: "platform", x: 1360, y: 300, w: 140, h: 16, props: { oneWay: true } },
    { id: "obj-7", type: "platform", x: 1560, y: 420, w: 140, h: 16, props: { oneWay: true } },
    { id: "obj-8", type: "platform", x: 1760, y: 536, w: 140, h: 16, props: { oneWay: true } },
    { id: "obj-9", type: "spike", x: 1940, y: 666, w: 20, h: 28 },
    { id: "obj-10", type: "spike", x: 1962, y: 666, w: 20, h: 28 },
    { id: "obj-11", type: "spike", x: 1984, y: 666, w: 20, h: 28 },
    { id: "obj-12", type: "spike", x: 2006, y: 666, w: 20, h: 28 },
    { id: "obj-13", type: "spike", x: 2028, y: 666, w: 20, h: 28 },
    { id: "obj-14", type: "enemy", x: 1050, y: 655, props: { maxX: 1280, minX: 900, speed: 55 } },
    { id: "obj-15", type: "enemy", x: 1650, y: 655, props: { maxX: 1850, minX: 1450, speed: 60 } },
    { id: "obj-16", type: "turret", x: 1500, y: 600, props: { dir: -1, interval: 2, speed: 300 } },
    { id: "obj-17", type: "coin", x: 320, y: 500 },
    { id: "obj-18", type: "coin", x: 530, y: 390 },
    { id: "obj-19", type: "coin", x: 750, y: 280 },
    { id: "obj-20", type: "coin", x: 960, y: 175 },
    { id: "obj-21", type: "coin", x: 1180, y: 70 },
    { id: "obj-22", type: "coin", x: 1240, y: 120 },
    { id: "obj-23", type: "coin", x: 1780, y: 460 },
    { id: "obj-24", type: "coin", x: 1900, y: 580 },
    { id: "obj-25", type: "checkpoint", x: 1350, y: 640, w: 32, h: 48 },
    { id: "obj-26", type: "goal", x: 2140, y: 650, w: 44, h: 60 }
  ],
  zones: [],
  tileSize: 40,
  spawns: {
    game: [90, 640],
    player: [90, 540]
  }
}

export default level2