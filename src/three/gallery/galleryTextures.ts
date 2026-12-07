import * as THREE from 'three'

export type RenderQuality = 'high' | 'low'
type Disposable = { dispose: () => void }

const canvasFor = (width: number, height: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

const seededRandom = (seed: string) => {
  let state = 2166136261
  for (let index = 0; index < seed.length; index += 1) {
    state = Math.imul(state ^ seed.charCodeAt(index), 16777619)
  }
  return () => {
    state = Math.imul(state ^ (state >>> 15), state | 1)
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61)
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296
  }
}

function makeSurfaceCanvas(kind: string, baseColor: string, size: number): HTMLCanvasElement {
  const canvas = canvasFor(size, size)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D context is unavailable')

  const random = seededRandom(`${kind}:${baseColor}`)
  const scale = size / 512
  const speckCount = (count: number, alpha: number, maximumSize: number) => {
    const adjustedCount = Math.max(50, Math.round(count * scale * scale))
    for (let index = 0; index < adjustedCount; index += 1) {
      const shade = random() < 0.5 ? '0,0,0' : '255,255,255'
      context.fillStyle = `rgba(${shade},${random() * alpha})`
      const speckSize = (0.5 + random() * maximumSize) * scale
      context.fillRect(random() * size, random() * size, speckSize, speckSize)
    }
  }
  const blots = (count: number, radius: number, alpha: number) => {
    for (let index = 0; index < count; index += 1) {
      const x = random() * size
      const y = random() * size
      const blotRadius = radius * scale
      const gradient = context.createRadialGradient(x, y, 0, x, y, blotRadius)
      const shade = random() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha * 0.8})`
      gradient.addColorStop(0, shade)
      gradient.addColorStop(1, 'rgba(0,0,0,0)')
      context.fillStyle = gradient
      context.fillRect(x - blotRadius, y - blotRadius, blotRadius * 2, blotRadius * 2)
    }
  }

  context.fillStyle = baseColor
  context.fillRect(0, 0, size, size)

  if (kind === 'concrete' || kind === 'slab') {
    blots(qualityCount(size, 14, 28), 90, 0.1)
    speckCount(1800, 0.12, 2)
    context.fillStyle = 'rgba(0,0,0,0.12)'
    context.fillRect(0, size / 2, size, Math.max(1, scale))
    if (kind === 'concrete') {
      context.fillRect(size / 2, 0, Math.max(1, scale), size)
      for (const [x, y] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        context.beginPath()
        context.arc(x * size, y * size, 4 * scale, 0, Math.PI * 2)
        context.fill()
      }
    }
  } else if (kind === 'plaster') {
    speckCount(3400, 0.045, 1.2)
  } else if (kind === 'limewash') {
    blots(qualityCount(size, 18, 46), 120, 0.07)
    speckCount(1700, 0.04, 2)
  } else if (kind === 'mortar') {
    speckCount(4400, 0.16, 2.5)
    blots(qualityCount(size, 8, 18), 70, 0.06)
  } else if (kind === 'linen') {
    for (let coordinate = 0; coordinate < size; coordinate += Math.max(1, 2 * scale)) {
      context.fillStyle = `rgba(0,0,0,${random() * 0.06})`
      context.fillRect(coordinate, 0, Math.max(1, scale), size)
      context.fillStyle = `rgba(255,255,255,${random() * 0.06})`
      context.fillRect(0, coordinate, size, Math.max(1, scale))
    }
  } else if (kind === 'washi') {
    blots(qualityCount(size, 12, 24), 100, 0.05)
    for (let index = 0; index < qualityCount(size, 350, 700); index += 1) {
      const x = random() * size
      const y = random() * size
      const angle = random() * Math.PI * 2
      const length = (8 + random() * 34) * scale
      context.strokeStyle = `rgba(${random() < 0.5 ? '0,0,0' : '255,255,255'},${random() * 0.12})`
      context.lineWidth = Math.max(0.5, scale)
      context.beginPath()
      context.moveTo(x, y)
      context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
      context.stroke()
    }
  } else if (kind === 'brickw' || kind === 'brickr') {
    const brickHeight = size / 8
    const brickWidth = size / 4
    context.fillStyle = kind === 'brickw' ? 'rgba(0,0,0,0.18)' : 'rgba(225,220,210,0.55)'
    context.fillRect(0, 0, size, size)
    for (let row = 0; row < 8; row += 1) {
      for (let column = -1; column < 5; column += 1) {
        const x = column * brickWidth + (row % 2 ? brickWidth / 2 : 0)
        const light = 232 - Math.round(random() * 14)
        context.fillStyle = kind === 'brickw'
          ? `rgb(${light},${light - 3},${light - 8})`
          : `hsl(${8 + random() * 10},${38 + random() * 10}%,${30 + random() * 10}%)`
        context.fillRect(x + 2 * scale, row * brickHeight + 2 * scale, brickWidth - 4 * scale, brickHeight - 4 * scale)
      }
    }
    speckCount(1200, 0.08, 1.5)
  } else if (kind === 'stripe') {
    const stripeWidth = size / 16
    for (let stripe = 0; stripe < 16; stripe += 1) {
      context.fillStyle = stripe % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'
      context.fillRect(stripe * stripeWidth, 0, stripeWidth, size)
      context.fillStyle = 'rgba(0,0,0,0.12)'
      context.fillRect(stripe * stripeWidth, 0, Math.max(1, 1.2 * scale), size)
    }
    speckCount(1200, 0.04, 1.5)
  } else if (kind === 'damask') {
    const spacing = size / 4
    for (let row = -1; row < 5; row += 1) {
      for (let column = -1; column < 5; column += 1) {
        const centerX = column * spacing + (row % 2 ? spacing / 2 : 0) + spacing / 2
        const centerY = row * spacing + spacing / 2
        context.fillStyle = 'rgba(255,230,210,0.13)'
        context.beginPath()
        context.moveTo(centerX, centerY - spacing * 0.34)
        context.bezierCurveTo(centerX + spacing * 0.3, centerY - spacing * 0.12, centerX + spacing * 0.24, centerY + spacing * 0.17, centerX, centerY + spacing * 0.34)
        context.bezierCurveTo(centerX - spacing * 0.24, centerY + spacing * 0.17, centerX - spacing * 0.3, centerY - spacing * 0.12, centerX, centerY - spacing * 0.34)
        context.fill()
      }
    }
    speckCount(1200, 0.04, 1.5)
  } else if (kind === 'marble') {
    blots(qualityCount(size, 15, 30), 110, 0.07)
    for (let vein = 0; vein < 14; vein += 1) {
      context.strokeStyle = `rgba(70,72,80,${0.08 + random() * 0.12})`
      context.lineWidth = (0.6 + random() * 1.8) * scale
      context.beginPath()
      let x = random() * size
      let y = random() * size
      context.moveTo(x, y)
      for (let segment = 0; segment < 12; segment += 1) {
        x += (random() - 0.35) * 70 * scale
        y += (random() - 0.5) * 50 * scale
        context.lineTo(x, y)
      }
      context.stroke()
    }
  } else if (kind === 'wood') {
    const plankWidth = size / 6
    for (let plank = 0; plank < 6; plank += 1) {
      context.fillStyle = `rgba(0,0,0,${random() * 0.12})`
      context.fillRect(plank * plankWidth, 0, plankWidth, size)
      for (let grain = 0; grain < 24; grain += 1) {
        const x = plank * plankWidth + random() * plankWidth
        context.strokeStyle = `rgba(0,0,0,${random() * 0.1})`
        context.beginPath()
        context.moveTo(x, 0)
        for (let y = 0; y <= size; y += 16 * scale) {
          context.lineTo(x + Math.sin(y / (50 * scale) + plank + grain) * 3 * scale, y)
        }
        context.stroke()
      }
    }
  } else {
    speckCount(1800, 0.04, 1.2)
  }
  return canvas
}

function qualityCount(size: number, low: number, high: number): number {
  return size <= 256 ? low : high
}

function makeGradientCanvas(size: number, draw: (context: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = canvasFor(size, size)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D context is unavailable')
  draw(context)
  return canvas
}

function fitText(context: CanvasRenderingContext2D, text: string, maxWidth: number, font: string): string {
  context.font = font
  if (context.measureText(text).width <= maxWidth) return text
  let shortened = text
  while (shortened.length > 1 && context.measureText(`${shortened}…`).width > maxWidth) {
    shortened = shortened.slice(0, -1)
  }
  return `${shortened}…`
}

export function createGalleryTextureFactory(
  quality: RenderQuality,
  resources: Set<Disposable>,
  maxAnisotropy: number,
) {
  const size = quality === 'low' ? 256 : 512
  const surfaceCache = new Map<string, THREE.CanvasTexture>()
  const texture = (canvas: HTMLCanvasElement, colorSpace = THREE.SRGBColorSpace) => {
    const value = new THREE.CanvasTexture(canvas)
    value.colorSpace = colorSpace
    value.anisotropy = quality === 'low' ? Math.min(2, maxAnisotropy) : Math.min(8, maxAnisotropy)
    resources.add(value)
    return value
  }

  return {
    surface(kind: string, baseColor: string, repeatX: number, repeatY: number) {
      const key = `${kind}:${baseColor}:${repeatX}:${repeatY}:${size}`
      const cached = surfaceCache.get(key)
      if (cached) return cached
      const value = texture(makeSurfaceCanvas(kind, baseColor, size))
      value.wrapS = THREE.RepeatWrapping
      value.wrapT = THREE.RepeatWrapping
      value.repeat.set(repeatX, repeatY)
      surfaceCache.set(key, value)
      return value
    },
    wallEdge() {
      const edgeSize = quality === 'low' ? 64 : 128
      return texture(makeGradientCanvas(edgeSize, (context) => {
        const edge = edgeSize * 0.2
        const gradients = [
          [0, 0, 0, edge, 'vertical'],
          [0, edgeSize, 0, edgeSize - edge, 'vertical'],
          [0, 0, edge, 0, 'horizontal'],
          [edgeSize, 0, edgeSize - edge, 0, 'horizontal'],
        ] as const
        for (const [x1, y1, x2, y2, direction] of gradients) {
          const gradient = context.createLinearGradient(x1, y1, x2, y2)
          gradient.addColorStop(0, 'rgba(0,0,0,0.38)')
          gradient.addColorStop(1, 'rgba(0,0,0,0)')
          context.fillStyle = gradient
          if (direction === 'vertical') context.fillRect(0, Math.min(y1, y2), edgeSize, edge)
          else context.fillRect(Math.min(x1, x2), 0, edge, edgeSize)
        }
      }))
    },
    innerShadow() {
      const shadowSize = quality === 'low' ? 64 : 128
      return texture(makeGradientCanvas(shadowSize, (context) => {
        const edge = shadowSize * 0.12
        const edges = [
          [0, 0, 0, edge],
          [0, shadowSize, 0, shadowSize - edge],
          [0, 0, edge, 0],
          [shadowSize, 0, shadowSize - edge, 0],
        ]
        for (const [x1, y1, x2, y2] of edges) {
          const gradient = context.createLinearGradient(x1, y1, x2, y2)
          gradient.addColorStop(0, 'rgba(0,0,0,0.42)')
          gradient.addColorStop(1, 'rgba(0,0,0,0)')
          context.fillStyle = gradient
          context.fillRect(0, 0, shadowSize, shadowSize)
        }
      }))
    },
    softShadow() {
      const shadowSize = quality === 'low' ? 64 : 128
      return texture(makeGradientCanvas(shadowSize, (context) => {
        const center = shadowSize / 2
        const gradient = context.createRadialGradient(center, center, 0, center, center, center)
        gradient.addColorStop(0, 'rgba(0,0,0,0.62)')
        gradient.addColorStop(0.48, 'rgba(0,0,0,0.28)')
        gradient.addColorStop(1, 'rgba(0,0,0,0)')
        context.fillStyle = gradient
        context.fillRect(0, 0, shadowSize, shadowSize)
      }))
    },
    lightPool() {
      const poolSize = quality === 'low' ? 128 : 256
      const canvas = canvasFor(poolSize, poolSize)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas 2D context is unavailable')
      const center = poolSize / 2
      const gradient = context.createRadialGradient(center, center, 0, center, center, center)
      gradient.addColorStop(0, 'rgba(255,244,224,0.56)')
      gradient.addColorStop(0.42, 'rgba(255,244,224,0.25)')
      gradient.addColorStop(1, 'rgba(255,244,224,0)')
      context.fillStyle = gradient
      context.fillRect(0, 0, poolSize, poolSize)
      return texture(canvas)
    },
    glass() {
      const glassSize = quality === 'low' ? 64 : 128
      return texture(makeGradientCanvas(glassSize, (context) => {
        const gradient = context.createLinearGradient(0, 0, glassSize, glassSize)
        gradient.addColorStop(0, 'rgba(255,255,255,0)')
        gradient.addColorStop(0.35, 'rgba(255,255,255,0.22)')
        gradient.addColorStop(0.48, 'rgba(255,255,255,0)')
        gradient.addColorStop(0.62, 'rgba(255,255,255,0.12)')
        gradient.addColorStop(0.72, 'rgba(255,255,255,0)')
        context.fillStyle = gradient
        context.fillRect(0, 0, glassSize, glassSize)
      }))
    },
    floorUnderlay(color: string, strength: number) {
      const underSize = quality === 'low' ? 64 : 128
      const canvas = canvasFor(underSize, underSize)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas 2D context is unavailable')
      const image = context.createImageData(underSize, underSize)
      const channels = color.match(/[0-9a-f]{2}/gi)?.map((channel) => Number.parseInt(channel, 16)) ?? [180, 180, 180]
      for (let y = 0; y < underSize; y += 1) {
        for (let x = 0; x < underSize; x += 1) {
          const edge = Math.min(x / underSize * 8, (underSize - 1 - x) / underSize * 8, y / underSize * 6)
          const normalized = Math.min(1, Math.max(0, edge / 5))
          const alpha = normalized * normalized * (3 - 2 * normalized) * strength * 255
          const offset = (y * underSize + x) * 4
          image.data[offset] = channels[0]
          image.data[offset + 1] = channels[1]
          image.data[offset + 2] = channels[2]
          image.data[offset + 3] = alpha
        }
      }
      context.putImageData(image, 0, 0)
      return texture(canvas)
    },
    sky() {
      const width = quality === 'low' ? 256 : 512
      const height = width / 2
      const canvas = canvasFor(width, height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas 2D context is unavailable')
      const gradient = context.createLinearGradient(0, 0, 0, height)
      gradient.addColorStop(0, '#b9d4f0')
      gradient.addColorStop(0.55, '#e6f0fa')
      gradient.addColorStop(1, '#dfe8ee')
      context.fillStyle = gradient
      context.fillRect(0, 0, width, height)
      const random = seededRandom('window-sky')
      for (let index = 0; index < qualityCount(width, 20, 46); index += 1) {
        const x = width * (0.28 + random() * 0.72)
        const y = height * (0.64 + random() * 0.34)
        const radius = width * (0.04 + random() * 0.09)
        const foliage = context.createRadialGradient(x, y, 0, x, y, radius)
        foliage.addColorStop(0, 'rgba(86,122,86,0.48)')
        foliage.addColorStop(1, 'rgba(86,122,86,0)')
        context.fillStyle = foliage
        context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      }
      return texture(canvas)
    },
    caption(title: string, artist: string) {
      const width = quality === 'low' ? 256 : 512
      const height = quality === 'low' ? 96 : 148
      const canvas = canvasFor(width, height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas 2D context is unavailable')
      context.fillStyle = '#f6f5f1'
      context.fillRect(0, 0, width, height)
      context.strokeStyle = '#d2d0c8'
      context.strokeRect(0.5, 0.5, width - 1, height - 1)
      const scale = width / 512
      context.fillStyle = '#222222'
      context.font = `600 ${Math.round(22 * scale)}px "Yu Gothic", "Noto Sans", sans-serif`
      context.fillText(fitText(context, title || 'Untitled', width - 28 * scale, context.font), 14 * scale, 36 * scale)
      context.fillStyle = '#666666'
      context.font = `300 ${Math.round(17 * scale)}px Arial, sans-serif`
      context.fillText(fitText(context, artist || 'Photograph', width - 28 * scale, context.font), 14 * scale, 66 * scale)
      context.fillStyle = '#888888'
      context.font = `400 ${Math.round(11 * scale)}px Arial, sans-serif`
      context.fillText('8M INFINITY MOMENT', 14 * scale, 89 * scale)
      return texture(canvas)
    },
    entranceSign(label: string, title: string, artist: string, dark: boolean) {
      const width = quality === 'low' ? 256 : 512
      const height = quality === 'low' ? 320 : 640
      const canvas = canvasFor(width, height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas 2D context is unavailable')
      const scale = width / 512
      context.fillStyle = dark ? '#15171e' : '#f5f4ef'
      context.fillRect(0, 0, width, height)
      context.strokeStyle = dark ? '#727fba' : '#cbc8bf'
      context.lineWidth = Math.max(1, 2 * scale)
      context.strokeRect(10 * scale, 10 * scale, width - 20 * scale, height - 20 * scale)
      context.fillStyle = dark ? '#e5e9ff' : '#25262a'
      context.font = `600 ${Math.round(20 * scale)}px Arial, sans-serif`
      context.fillText(`8M ${label}`, 28 * scale, 64 * scale)
      context.font = `500 ${Math.round(15 * scale)}px Arial, sans-serif`
      context.fillText(label, 28 * scale, 104 * scale)
      context.fillStyle = dark ? '#ffffff' : '#161719'
      context.font = `600 ${Math.round(25 * scale)}px "Yu Gothic", "Noto Sans", sans-serif`
      context.fillText(fitText(context, title || 'Untitled exhibition', width - 56 * scale, context.font), 28 * scale, 180 * scale)
      context.fillStyle = dark ? '#bfc6e5' : '#65676b'
      context.font = `400 ${Math.round(17 * scale)}px Arial, sans-serif`
      context.fillText(fitText(context, artist || 'Photographer', width - 56 * scale, context.font), 28 * scale, 222 * scale)
      context.fillStyle = dark ? '#8e9be0' : '#99958c'
      context.fillRect(28 * scale, 252 * scale, 50 * scale, Math.max(1, 2 * scale))
      return texture(canvas)
    },
  }
}

