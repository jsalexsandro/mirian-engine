// Mirian Sprite v1 — sprite por pixels da Mirian Engine (editável)
import type { PixelSpriteData } from '../../src/core/sprite/sprite-data.ts'

const spike: PixelSpriteData = {
  version: 1,
  name: "spike",
  palette: { B: "#922b21", D: "#c0392b", g: "#e74c3c", w: "#ff8a80" },
  frames: [
    {
      rows: [
        "....gg....",
        "...gDDg...",
        "..gDDDDg..",
        ".gDDDDDDg.",
        ".gDDDDDDg.",
        ".gwDDDDDg.",
        ".gDDDDDDg.",
        ".gDDDDDDg.",
        ".gDDDDDDg.",
        ".gDDDDDDg.",
        ".gDDDDDDg.",
        ".gDDDDDDg.",
        ".gDDDDDDg.",
        ".gBBBBBBg."
      ]
    }
  ]
}

export default spike