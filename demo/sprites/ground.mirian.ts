// Mirian Sprite v1 — sprite por pixels da Mirian Engine (editável)
// Auto-tile de pedra: 16 frames indexados pela máscara de vizinhos
// (bit: cima=1, direita=2, baixo=4, esquerda=8). O interior ("meio")
// é contínuo (sem borda); bordas/crestas aparecem só nas faces expostas.
import type { PixelSpriteData } from '../../src/core/sprite/sprite-data.ts'

const W = 20
const B = 'B'
const D = 'D'
const L = 'L'
const H = 'H'

// Seixos por linha (só no interior) — mesmo padrão em todos os frames
// para não quebrar a continuidade entre células vizinhas.
const SPECKLES: Record<number, Array<[number, string]>> = {
  3: [
    [5, H],
    [14, H],
  ],
  6: [
    [2, D],
    [11, D],
  ],
  9: [
    [4, H],
    [8, H],
    [15, H],
  ],
  12: [
    [6, D],
    [16, D],
  ],
  15: [
    [3, H],
    [12, H],
  ],
  17: [[9, D]],
}

function interiorRow(r: number): string {
  const s: string[] = new Array(W).fill(L)
  for (const [c, ch] of SPECKLES[r] ?? []) {
    if (c > 0 && c < W - 1) s[c] = ch
  }
  return s.join('')
}

function buildFrame(mask: number): string[] {
  const topOpen = (mask & 1) === 0
  const rightOpen = (mask & 2) === 0
  const bottomOpen = (mask & 4) === 0
  const leftOpen = (mask & 8) === 0
  const rows: string[] = []
  for (let r = 0; r < W; r++) {
    const row = Array.from(
      r === 0
        ? topOpen
          ? B.repeat(W)
          : interiorRow(0)
        : r === 1
          ? topOpen
            ? D.repeat(W)
            : interiorRow(1)
          : r === 18
            ? bottomOpen
              ? D.repeat(W)
              : interiorRow(18)
            : r === 19
              ? bottomOpen
                ? B.repeat(W)
                : interiorRow(19)
              : interiorRow(r)
    )
    if (r > 1 && r < 18) {
      if (leftOpen) row[0] = D
      if (rightOpen) row[W - 1] = D
    }
    rows.push(row.join(''))
  }
  return rows
}

const ground: PixelSpriteData = {
  version: 1,
  name: "ground",
  palette: {
    B: "#2a3348",
    D: "#39455f",
    L: "#4a5a78",
    H: "#5c6f92"
  },
  frames: Array.from({ length: 16 }, (_, mask) => ({
    rows: buildFrame(mask),
  })),
}

export default ground