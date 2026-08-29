// Mirian Sprite v1 — sprite por pixels da Mirian Engine (editável)
import type { PixelSpriteData } from '../../src/core/sprite/sprite-data.ts'

const player: PixelSpriteData = {
  version: 1,
  name: "player",
  palette: {
    B: "#0d47a1",
    p: "#4fc3f7",
    L: "#e1f5fe",
    D: "#2b9fd6",
    K: "#1a2639",
    W: "#ffffff"
  },
  frames: [
    {
      rows: [
        ".......BB.......",
        "......BppB......",
        ".....BppppB.....",
        ".....BWKppB.....",
        ".....BppKWB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        "....BppppppB....",
        "....BppppppB....",
        "....BpLLpDDB....",
        "....BppppDDB....",
        "....BpppDDDB....",
        "....BpDDDDDB....",
        "...BBppppppBB...",
        "...BBppppppBB...",
        "...BBBKKKKBBB..."
      ]
    },
    {
      rows: [
        ".......BB.......",
        "......BppB......",
        ".....BppppB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        "....BppppppB....",
        "....BppppppB....",
        "....BpLLpDDB....",
        "....BppppDDB....",
        "....BpppDDDB....",
        "....BpDDDDDB....",
        "...BBppppppBB...",
        "...BBppppppBB...",
        "...BBBKKKKBBB..."
      ]
    },
    {
      rows: [
        ".......BB.......",
        "......BppB......",
        ".....BppppB.....",
        ".....BWKppB.....",
        ".....BppKWB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        "....BppppppB....",
        "....BppppppB....",
        "....BpLLpDDB....",
        "....BppppDDB....",
        "....BpppDDDB....",
        "....BpDDDDDB....",
        "...BBppppppBB...",
        "...BBppppppBB...",
        "...BBBKKKKBBB..."
      ]
    },
    {
      rows: [
        ".......BB.......",
        "......BppB......",
        ".....BppppB.....",
        ".....BWKppB.....",
        ".....BppKWB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        "....BppppppB....",
        "....BppppppB....",
        "....BpLLpDDB....",
        "....BppppDDB....",
        "....BpppDDDB....",
        "....BpDDDDDB....",
        "...BBppppppBB...",
        "....BBppppBB....",
        ".....BBKKBB....."
      ]
    },
    {
      rows: [
        ".......BB.......",
        "......BppB......",
        ".....BppppB.....",
        ".....BWKppB.....",
        ".....BppKWB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        "....BppppppB....",
        "....BppppppB....",
        "....BpLLpDDB....",
        "....BppppDDB....",
        "....BpppDDDB....",
        "....BpDDDDDB....",
        "...BBppppppBB...",
        "...BBppppBB.....",
        "....BBK..KBB...."
      ]
    },
    {
      rows: [
        ".......BB.......",
        "......BppB......",
        ".....BppppB.....",
        ".....BWKppB.....",
        ".....BppKWB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        "....BppppppB....",
        "....BppppppB....",
        "....BpLLpDDB....",
        "....BppppDDB....",
        "....BpppDDDB....",
        "....BpDDDDDB....",
        "...BBppppppBB...",
        "....BBppppBB....",
        ".....BBKKBB....."
      ]
    },
    {
      rows: [
        ".......BB.......",
        "......BppB......",
        ".....BppppB.....",
        ".....BWKppB.....",
        ".....BppKWB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        "....BppppppB....",
        "....BppppppB....",
        "....BpLLpDDB....",
        "....BppppDDB....",
        "....BpppDDDB....",
        "....BpDDDDDB....",
        "...BBppppppBB...",
        ".....BppppB.....",
        ".....BBKKBB....."
      ]
    },
    {
      rows: [
        ".......BB.......",
        "......BppB......",
        ".....BppppB.....",
        ".....BWKppB.....",
        ".....BppKWB.....",
        ".....BppppB.....",
        ".....BppppB.....",
        "....BppppppB....",
        "....BppppppB....",
        "....BpLLpDDB....",
        "....BppppDDB....",
        "....BpppDDDB....",
        "....BpDDDDDB....",
        "...BBppppppBB...",
        "...BBpp..ppBB...",
        "...BBKK..KKBB..."
      ]
    }
  ],
  animations: {
    idle: { frames: [0, 1], fps: 1.5 },
    run: { frames: [2, 3, 4, 5], fps: 12 },
    jump: { frames: [6], loop: false },
    fall: { frames: [7], loop: false }
  }
}

export default player