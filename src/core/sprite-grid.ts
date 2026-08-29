export interface SpriteRegion {
  sx: number
  sy: number
  sw: number
  sh: number
}

export class SpriteGrid {
  readonly width: number
  readonly height: number
  readonly frameWidth: number
  readonly frameHeight: number
  readonly cols: number
  readonly rows: number
  readonly frameCount: number

  constructor(
    width: number,
    height: number,
    frameWidth: number,
    frameHeight: number
  ) {
    if (frameWidth <= 0 || frameHeight <= 0) {
      throw new Error('frameWidth e frameHeight devem ser > 0')
    }
    this.width = width
    this.height = height
    this.frameWidth = frameWidth
    this.frameHeight = frameHeight
    this.cols = Math.floor(width / frameWidth)
    this.rows = Math.floor(height / frameHeight)
    this.frameCount = this.cols * this.rows
    if (this.frameCount === 0) {
      throw new Error('frame maior que a imagem: grid vazio')
    }
  }

  region(index: number): SpriteRegion {
    const cols = this.cols
    const n = ((index % this.frameCount) + this.frameCount) % this.frameCount
    const row = Math.floor(n / cols)
    const col = n % cols
    return {
      sx: col * this.frameWidth,
      sy: row * this.frameHeight,
      sw: this.frameWidth,
      sh: this.frameHeight,
    }
  }
}