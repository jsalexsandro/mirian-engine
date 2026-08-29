import type { AssetSource } from '../../core/platform.ts'
import { ImageSprite } from './sprite.ts'

export class CanvasAssets implements AssetSource {
  private canvas: HTMLCanvasElement
  private sprites = new Map<string, ImageSprite>()
  private audios = new Map<string, HTMLAudioElement>()

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
  }

  loadSprite(path: string): Promise<ImageSprite> {
    const hit = this.sprites.get(path)
    if (hit) return Promise.resolve(hit)
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const sprite = new ImageSprite(img, img.naturalWidth, img.naturalHeight, this.canvas)
        this.sprites.set(path, sprite)
        resolve(sprite)
      }
      img.onerror = () => reject(new Error(`Falha ao carregar sprite: ${path}`))
      img.src = path
    })
  }

  loadAudio(path: string): Promise<HTMLAudioElement> {
    const hit = this.audios.get(path)
    if (hit) return Promise.resolve(hit)
    return new Promise((resolve, reject) => {
      const audio = new Audio()
      audio.preload = 'auto'
      audio.addEventListener(
        'canplaythrough',
        () => {
          this.audios.set(path, audio)
          resolve(audio)
        },
        { once: true }
      )
      audio.addEventListener('error', () => {
        reject(new Error(`Falha ao carregar áudio: ${path}`))
      })
      audio.src = path
    })
  }
}