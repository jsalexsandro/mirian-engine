import { Component } from '../../src/core/component.ts'

export class RecordingComponent extends Component {
  readonly log: string[] = []

  override onAttach(): void {
    this.log.push('attach')
  }

  override onUpdate(dt: number): void {
    this.log.push(`update:${dt}`)
  }

  override onDraw(dt: number): void {
    this.log.push(`draw:${dt}`)
  }

  override onDestroy(): void {
    this.log.push('destroy')
  }
}