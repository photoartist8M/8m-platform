// src/three/gallery/galleryMotion.ts
// 視点移動・回転の制限値と計算（Three.js に依存しない純粋な関数）
import { GALLERY_ROOM } from './layoutEngine'

export const EYE_HEIGHT = 1.55 // 鑑賞者の目の高さ（作品の中心と同じ）

export const MOTION = {
  walkSpeed: 1.6,         // 移動速度（m/秒）
  wheelStep: 0.004,       // ホイール1単位あたりの前後移動（m）
  pinchStep: 0.02,        // ピンチ1pxあたりの前後移動（m）
  lookSpeedYaw: 0.0045,   // 左右の回転（rad/px）
  lookSpeedPitch: 0.0035, // 上下の回転（rad/px）
  maxYaw: 1.9,            // 左右の回転限界（約±109°）
  maxPitch: 0.45,         // 上下の回転限界（約±26°）
  wallMargin: 0.5,        // 左右の壁からの距離
  frontMargin: 0.6,       // 正面の壁に近づける限界（作品に触れないため）
  openMargin: 0.4,        // 入口側（開いている側）の余白
} as const

export type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number }

export const ROOM_BOUNDS: Bounds = {
  minX: -GALLERY_ROOM.width / 2 + MOTION.wallMargin,
  maxX: GALLERY_ROOM.width / 2 - MOTION.wallMargin,
  minZ: -GALLERY_ROOM.depth / 2 + MOTION.frontMargin,
  maxZ: GALLERY_ROOM.depth / 2 - MOTION.openMargin,
}

export type Keys = { forward: boolean; back: boolean; left: boolean; right: boolean }

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function clampPosition(x: number, z: number, bounds: Bounds = ROOM_BOUNDS) {
  return { x: clamp(x, bounds.minX, bounds.maxX), z: clamp(z, bounds.minZ, bounds.maxZ) }
}

export const clampYaw = (yaw: number) => clamp(yaw, -MOTION.maxYaw, MOTION.maxYaw)
export const clampPitch = (pitch: number) => clamp(pitch, -MOTION.maxPitch, MOTION.maxPitch)

// 視線方向（yaw）を基準にした水平方向の移動量。斜め移動も速度が揃う。
export function movementDelta(yaw: number, keys: Keys, dt: number): { dx: number; dz: number } {
  let f = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0)
  let r = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
  if (f === 0 && r === 0) return { dx: 0, dz: 0 }
  const len = Math.hypot(f, r)
  f /= len
  r /= len
  const step = MOTION.walkSpeed * dt
  // 前方 = (-sin, -cos)、右方向 = (cos, -sin)
  const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) * step
  const dz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) * step
  return { dx, dz }
}