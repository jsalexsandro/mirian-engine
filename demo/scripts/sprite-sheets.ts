import { PixelSpriteSheet } from '../../src/platform/browser/pixel-sprite.ts'
import coin from '../sprites/coin.mirian.ts'
import player from '../sprites/player.mirian.ts'
import spike from '../sprites/spike.mirian.ts'
import slime from '../sprites/slime.mirian.ts'
import ground from '../sprites/ground.mirian.ts'

export interface SpriteSheets {
  coinSheet: PixelSpriteSheet
  playerSheet: PixelSpriteSheet
  spikeSheet: PixelSpriteSheet
  slimeSheet: PixelSpriteSheet
  groundSheet: PixelSpriteSheet
}

/** Monta as sheets a partir dos sprites-script (browser: precisa de canvas). */
export function makeSpriteSheets(canvas: HTMLCanvasElement): SpriteSheets {
  return {
    coinSheet: new PixelSpriteSheet(coin, canvas),
    playerSheet: new PixelSpriteSheet(player, canvas),
    spikeSheet: new PixelSpriteSheet(spike, canvas),
    slimeSheet: new PixelSpriteSheet(slime, canvas),
    groundSheet: new PixelSpriteSheet(ground, canvas),
  }
}