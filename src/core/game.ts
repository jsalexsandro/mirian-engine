import { Emitter } from './events.ts'
import { GameLoop } from './loop.ts'
import type {
  AssetSource,
  Clock,
  InputSource,
  Renderer,
} from './platform.ts'
import { Scene } from './scene.ts'

export interface GameEvents {
  sceneChange: { from: Scene | null; to: Scene | null }
  frameStart: { frame: number; dt: number; time: number }
  frameEnd: { frame: number; dt: number; time: number }
}

export interface GameOptions {
  clock: Clock
  renderer?: Renderer | null
  input?: InputSource | null
  assets?: AssetSource | null
  maxDeltaTime?: number
}

export class Game {
  readonly clock: Clock
  readonly renderer: Renderer | null
  readonly input: InputSource | null
  readonly assets: AssetSource | null
  readonly events = new Emitter<GameEvents>()

  private loop: GameLoop
  private currentScene: Scene | null = null

  constructor(options: GameOptions) {
    this.clock = options.clock
    this.renderer = options.renderer ?? null
    this.input = options.input ?? null
    this.assets = options.assets ?? null
    this.loop = new GameLoop({
      clock: this.clock,
      maxDeltaTime: options.maxDeltaTime,
      update: (dt, time) => this.updateFrame(dt, time),
      draw: (dt, time) => this.drawFrame(dt, time),
    })
  }

  get scene(): Scene | null {
    return this.currentScene
  }

  get frame(): number {
    return this.loop.frame
  }

  get dt(): number {
    return this.loop.dt
  }

  get time(): number {
    return this.loop.time
  }

  /** Escala de tempo do mundo (1 = normal). */
  get timeScale(): number {
    return this.loop.timeScale
  }

  set timeScale(value: number) {
    this.loop.timeScale = Math.max(0, value)
  }

  /** Congela o mundo (hitstop) por `seconds` de tempo real. */
  freeze(seconds: number): void {
    this.loop.freeze(seconds)
  }

  loadScene(scene: Scene): void {
    if (this.currentScene === scene) return
    const from = this.currentScene
    if (from) {
      from.deactivate()
      from.setGame(null)
    }
    this.currentScene = scene
    scene.setGame(this)
    scene.activate()
    this.events.emit('sceneChange', { from, to: scene })
  }

  unloadScene(): void {
    if (!this.currentScene) return
    const from = this.currentScene
    from.deactivate()
    from.setGame(null)
    this.currentScene = null
    this.events.emit('sceneChange', { from, to: null })
  }

  step(): void {
    this.loop.tick()
  }

  run(): void {
    this.loop.run()
  }

  stop(): void {
    this.loop.stop()
  }

  private updateFrame(dt: number, time: number): void {
    this.events.emit('frameStart', { frame: this.loop.frame, dt, time })
    if (this.currentScene) this.currentScene.update(dt)
  }

  private drawFrame(dt: number, time: number): void {
    if (this.renderer && this.currentScene) {
      this.currentScene.draw(dt)
    }
    this.events.emit('frameEnd', { frame: this.loop.frame, dt, time })
    this.input?.flushFrame?.()
  }
}