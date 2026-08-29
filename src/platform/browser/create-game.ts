import { Game } from '../../core/game.ts'
import type { AssetSource } from '../../core/platform.ts'
import { BrowserClock } from './browser-clock.ts'
import { CanvasAssets } from './canvas-assets.ts'
import { CanvasRenderer } from './canvas-renderer.ts'
import { KeyboardMouseInput } from './keyboard-mouse-input.ts'

export interface CreateBrowserGameOptions {
  maxDeltaTime?: number
  assets?: AssetSource | null
}

export function createBrowserGame(
  canvas: HTMLCanvasElement,
  options: CreateBrowserGameOptions = {}
): Game {
  const renderer = new CanvasRenderer(canvas)
  return new Game({
    clock: new BrowserClock(),
    renderer,
    input: new KeyboardMouseInput(),
    assets: options.assets === undefined ? new CanvasAssets(canvas) : options.assets,
    maxDeltaTime: options.maxDeltaTime,
  })
}