// src/three/gallery/galleryControls.ts
// 一人称の視点操作。PC：ドラッグで見回す・WASD/矢印で移動・ホイールで前後。
// スマホ：1本指で見回す・2本指のピンチで前後。
import * as THREE from 'three'
import { EYE_HEIGHT, MOTION, clampPitch, clampPosition, clampYaw, movementDelta, type Keys } from './galleryMotion'

const KEY_MAP: Record<string, keyof Keys> = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
}

export type Controller = {
  update: (dt: number) => boolean // 移動中なら true（連続描画が必要）
  dispose: () => void
}

type Options = {
  element: HTMLElement
  camera: THREE.PerspectiveCamera
  start: { x: number; z: number; yaw: number }
  requestRender: () => void
  onInteract: () => void
}

export function createController({ element, camera, start, requestRender, onInteract }: Options): Controller {
  const state = { x: start.x, z: start.z, yaw: start.yaw, pitch: 0 }
  const keys: Keys = { forward: false, back: false, left: false, right: false }
  const pointers = new Map<number, { x: number; y: number }>()
  let pinchDistance = 0
  let hovered = false

  const apply = () => {
    camera.position.set(state.x, EYE_HEIGHT, state.z)
    camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ')
  }

  // amount が正なら前進、負なら後退。壁を越えないよう必ず範囲内に収める
  const dolly = (amount: number) => {
    const p = clampPosition(state.x - Math.sin(state.yaw) * amount, state.z - Math.cos(state.yaw) * amount)
    state.x = p.x
    state.z = p.z
  }

  const currentPinch = () => {
    const [a, b] = [...pointers.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    element.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 2) pinchDistance = currentPinch()
    onInteract()
  }

  const onPointerMove = (e: PointerEvent) => {
    const prev = pointers.get(e.pointerId)
    if (!prev) return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointers.size === 1) {
      state.yaw = clampYaw(state.yaw - (e.clientX - prev.x) * MOTION.lookSpeedYaw)
      state.pitch = clampPitch(state.pitch - (e.clientY - prev.y) * MOTION.lookSpeedPitch)
    } else if (pointers.size === 2) {
      const d = currentPinch()
      dolly((d - pinchDistance) * MOTION.pinchStep)
      pinchDistance = d
    } else {
      return
    }
    apply()
    requestRender()
  }

  const onPointerUp = (e: PointerEvent) => {
    pointers.delete(e.pointerId)
    if (pointers.size === 2) pinchDistance = currentPinch()
  }

  const onWheel = (e: WheelEvent) => {
    e.preventDefault()
    dolly(-e.deltaY * MOTION.wheelStep)
    apply()
    requestRender()
    onInteract()
  }

  const isActive = () => hovered || document.activeElement === element

  const onKeyDown = (e: KeyboardEvent) => {
    const key = KEY_MAP[e.code]
    if (!key || !isActive()) return
    e.preventDefault()
    if (!keys[key]) {
      keys[key] = true
      onInteract()
      requestRender()
    }
  }

  const onKeyUp = (e: KeyboardEvent) => {
    const key = KEY_MAP[e.code]
    if (key) keys[key] = false
  }

  const clearKeys = () => {
    keys.forward = keys.back = keys.left = keys.right = false
  }

  element.style.touchAction = 'none' // 1本指の操作でページがスクロールしないようにする
  element.tabIndex = 0
  const onEnter = () => { hovered = true }
  const onLeave = () => { hovered = false }

  element.addEventListener('pointerdown', onPointerDown)
  element.addEventListener('pointermove', onPointerMove)
  element.addEventListener('pointerup', onPointerUp)
  element.addEventListener('pointercancel', onPointerUp)
  element.addEventListener('pointerenter', onEnter)
  element.addEventListener('pointerleave', onLeave)
  element.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', clearKeys)

  apply()

  const update = (dt: number) => {
    const moving = keys.forward || keys.back || keys.left || keys.right
    if (moving) {
      const d = movementDelta(state.yaw, keys, Math.min(dt, 0.05))
      const p = clampPosition(state.x + d.dx, state.z + d.dz)
      state.x = p.x
      state.z = p.z
      apply()
    }
    return moving
  }

  const dispose = () => {
    element.style.touchAction = ''
    element.removeEventListener('pointerdown', onPointerDown)
    element.removeEventListener('pointermove', onPointerMove)
    element.removeEventListener('pointerup', onPointerUp)
    element.removeEventListener('pointercancel', onPointerUp)
    element.removeEventListener('pointerenter', onEnter)
    element.removeEventListener('pointerleave', onLeave)
    element.removeEventListener('wheel', onWheel)
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', clearKeys)
  }

  return { update, dispose }
}