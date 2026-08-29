import { Vec2 } from '../../src/core/vec2.ts'
import type { Camera2D } from '../../src/core/camera.ts'
import type { InputSource } from '../../src/core/platform.ts'

/**
 * Ponto do mouse na escala lógica do HUD: pega as coordenadas do client,
 * subtrai a origem do canvas e mapeia para a janela virtual definida pela
 * viewport da câmera (padrão do `CanvasFitter`). Em modo `fill` a altura
 * lógica varia com o aspecto da janela — usar 640x480 fixo erra o Y.
 */
export function canvasPointer(
  canvas: HTMLCanvasElement,
  camera: Camera2D,
  input: InputSource | null
): () => Vec2 | null {
  return () => {
    if (!input) return null
    const rect = canvas.getBoundingClientRect()
    const m = input.mouse
    return new Vec2(
      ((m.x - rect.left) / Math.max(1, rect.width)) * camera.screenWidth,
      ((m.y - rect.top) / Math.max(1, rect.height)) * camera.screenHeight
    )
  }
}