// Mirian Sprite v1 - slime (edit with care)
import type { PixelSpriteData } from '../../src/core/sprite/sprite-data.ts'

const slime: PixelSpriteData = {
  version: 1,
  name: 'slime',
  palette: {
    G: '#3ecb77',
    g: '#8af0b5',
    D: '#1f8a4c',
    W: '#ffffff',
    K: '#123b23',
  },
  frames: [
    {
      rows: [
        '.......GGGGGG.......',
        '.....GGGGGGGGGG.....',
        '....GGggggggggGG....',
        '...GGGggGGGGggGGG...',
        '...GGggWWWWWWggGG...',
        '...GGgWWKKKKWWgGG...',
        '...GGggDDDDDDggGG...',
        '...GGggGGGGGGggGG...',
        '....GGggggggggGG....',
        '....GGGGGGGGGGGG....',
        '......DDDDDDDD......',
        '........DDDD........',
      ],
    },
    {
      rows: [
        '....................',
        '.......GGGGGG.......',
        '.....GGGGGGGGGG.....',
        '...GGGGggggggGGGG...',
        '..GGgggGGGGGGgggGG..',
        '..GGggWWWWWWWWggGG..',
        '..GGgWWKKKKKKWWgGG..',
        '..GGggDDDDDDDDggGG..',
        '..GGggGGGGGGGGggGG..',
        '..GGGGGGGGGGGGGGGG..',
        '...DDDDDDDDDDDDDD...',
        '......DDDDDDDD......',
      ],
    },
  ],
  animations: {
    idle: { frames: [0, 1], fps: 2 },
  },
}

export default slime