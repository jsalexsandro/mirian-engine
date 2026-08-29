import type {
  Color,
  Renderer,
  Sprite,
} from '../../src/core/platform.ts'

export class CountingRenderer implements Renderer {
  width = 320
  height = 240
  clearCount = 0
  rectCount = 0
  circleCount = 0
  spriteCount = 0
  textCount = 0
  transformCount = 0

  clear(_color: Color): void {
    this.clearCount++
  }

  fillRect(): void {
    this.rectCount++
  }

  strokeRect(): void {
    this.rectCount++
  }

  fillCircle(): void {
    this.circleCount++
  }

  drawSprite(_sprite: Sprite): void {
    this.spriteCount++
  }

  fillText(): void {
    this.textCount++
  }

  pushTransform(): void {
    this.transformCount++
  }

  popTransform(): void {
    this.transformCount++
  }
}