import { Game } from '../../core/game.ts'
import { FixedClock } from './fixed-clock.ts'
import { HeadlessInput } from './headless-input.ts'
import { HeadlessRenderer } from './headless-renderer.ts'

export interface CreateHeadlessGameOptions {
  stepMs?: number
  width?: number
  height?: number
  maxDeltaTime?: number
}

export function createHeadlessGame(
  options: CreateHeadlessGameOptions = {}
): Game {
  return new Game({
    clock: new FixedClock(options.stepMs ?? 16.6),
    renderer: new HeadlessRenderer(
      options.width ?? 640,
      options.height ?? 480
    ),
    input: new HeadlessInput(),
    maxDeltaTime: options.maxDeltaTime,
  })
}