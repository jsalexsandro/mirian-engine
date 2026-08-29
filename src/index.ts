export { Vec2 } from './core/vec2.ts'
export { MAP_VERSION } from './core/map/map-data.ts'
export type {
  MapData,
  MapSize,
  TileDef,
  TilePalette,
  LayerData,
  ObjectData,
  ZoneData,
  Spawns,
  Props,
  PropValue,
  ValidateResult,
} from './core/map/map-data.ts'
export { validateMap, assertValidMap } from './core/map/map-data.ts'
export type { MapSprites } from './core/map/map-data.ts'
export type { PrefabDef, PrefabContext, PrefabContextBase, PrefabPropDef, PrefabCategory } from './core/map/map-registry.ts'
export { PrefabRegistry } from './core/map/map-registry.ts'
export { MapStamp, MapRuntime, TileLayerDraw, TileSpriteLayer, ZoneSensor } from './core/map/map-components.ts'
export type { TileRun, TileSpriteStamp, ZoneSensorOptions } from './core/map/map-components.ts'
export { MapLoader } from './core/map/map-loader.ts'
export type { LoadMapContext, LoadMapOptions, LoadMapResult } from './core/map/map-loader.ts'
export { MapSerializer } from './core/map/map-serializer.ts'
export type { MapToObjectOptions, MapToScriptOptions } from './core/map/map-serializer.ts'
export { MapBuilder } from './core/map/map-builder.ts'
export type { MapBuilderOptions, MapObjectOptions, MapZoneOptions } from './core/map/map-builder.ts'
export { CellIndex } from './core/map/cell-index.ts'
export type { CellRect } from './core/map/cell-index.ts'
export { SPRITE_VERSION } from './core/sprite/sprite-data.ts'
export type {
  PixelSpriteData,
  SpriteFrame,
  SpritePalette,
  SpriteSize,
  SpriteValidateResult,
  SpriteAnimation,
} from './core/sprite/sprite-data.ts'
export { validateSprite, assertValidSprite, spriteSize, isHexColor } from './core/sprite/sprite-data.ts'
export type { RgbaSurface } from './core/sprite/sprite-raster.ts'
export { hexToRgba, rasterizeSpriteFrame, rasterizeSprite } from './core/sprite/sprite-raster.ts'
export { spriteToScript } from './core/sprite/sprite-serializer.ts'
export type { SpriteToScriptOptions } from './core/sprite/sprite-serializer.ts'
export { SpriteAnimator } from './core/sprite/sprite-animator.ts'
export type { SpriteAnimatorPlayOptions } from './core/sprite/sprite-animator.ts'
export { Emitter } from './core/events.ts'
export { StateMachine } from './core/ai/state-machine.ts'
export type { AiState } from './core/ai/state-machine.ts'
export { Alarm } from './core/ai/alarm.ts'
export { Blackboard } from './core/ai/blackboard.ts'
export { steerVelocity, accelerateToward, facing, distSq } from './core/ai/steer.ts'
export { canSee, findNamed, lineOfSightClear, solidsOfScene } from './core/ai/perception.ts'
export type { SenseOptions } from './core/ai/perception.ts'
export { Component } from './core/component.ts'
export { Entity } from './core/entity.ts'
export { Scene } from './core/scene.ts'
export { Game } from './core/game.ts'
export { GameLoop } from './core/loop.ts'
export { AABB } from './core/aabb.ts'
export { Camera2D } from './core/camera.ts'
export type { CameraFollowOptions } from './core/camera.ts'
export { AABBCollider, PhysicsWorld, RigidBody } from './core/physics.ts'
export type { RigidBodyOptions, PhysicsWorldOptions } from './core/physics.ts'
export { Animation } from './core/animation.ts'
export type { AnimationOptions } from './core/animation.ts'
export { ParticleEmitter } from './core/particle/emitter.ts'
export type {
  Particle,
  ParticleEmitOptions,
  ParticleEmission,
} from './core/particle/emitter.ts'
export {
  PARTICLE_VERSION,
  validateParticle,
  assertValidParticle,
  gradientT,
  lerpColor,
} from './core/particle/particle-data.ts'
export type {
  ParticleDef,
  ParticleGradient,
  ParticleRange,
  ParticleValidateResult,
} from './core/particle/particle-data.ts'
export { particleToScript } from './core/particle/particle-serializer.ts'
export type { ParticleToScriptOptions } from './core/particle/particle-serializer.ts'
export { SpriteGrid } from './core/sprite-grid.ts'
export type { SpriteRegion } from './core/sprite-grid.ts'
export type { GameOptions, GameEvents } from './core/game.ts'
export type {
  Clock,
  Renderer,
  InputSource,
  AssetSource,
  Sprite,
  Color,
} from './core/platform.ts'
export { TextLabel } from './core/ui/text-label.ts'
export type { TextLabelOptions, TextAlign } from './core/ui/text-label.ts'
export { Bar } from './core/ui/bar.ts'
export type { BarOptions } from './core/ui/bar.ts'
export { Button } from './core/ui/button.ts'
export type { ButtonOptions } from './core/ui/button.ts'
export { Flash } from './core/ui/flash.ts'
export type { FlashOptions } from './core/ui/flash.ts'
export { DialogBox } from './core/ui/dialog-box.ts'
export type {
  DialogBoxOptions,
  DialogLine,
  DialogChoice,
  DialogPhase,
} from './core/ui/dialog-box.ts'
export { TriggerZone } from './core/trigger-zone.ts'
export type { TriggerZoneOptions } from './core/trigger-zone.ts'
export { SceneFlags } from './core/flags.ts'
export { Easings, Tween, TweenVec } from './core/tween.ts'
export type { EasingFn, TweenOptions } from './core/tween.ts'
export { CameraShake } from './core/camera-shake.ts'
export type { CameraShakeOptions } from './core/camera-shake.ts'
export { Projectile } from './core/projectile.ts'
export type { ProjectileOptions } from './core/projectile.ts'
export { applyKnockback } from './core/knockback.ts'
export type { KnockbackOptions } from './core/knockback.ts'
export { Session, FadeOverlay, GameFlow } from './core/game-flow.ts'
export type {
  FadeOverlayOptions,
  FadeOptions,
  GameFlowOptions,
  GameFlowPhase,
} from './core/game-flow.ts'