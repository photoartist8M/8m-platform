// 配置計算だけを行う純粋な TypeScript モジュール（Three.js に依存しない）

export const GALLERY_ROOM = {
  width: 8.0,   // 正面壁の幅（X方向）
  depth: 6.0,   // 左右の壁の長さ（Z方向）
  height: 3.5,  // 天井高
} as const

export const GALLERY_RULES = {
  wallEdgeMargin: 0.5,        // 壁の左右端から最初・最後の額縁まで
  frameGapMin: 0.35,          // 額縁同士の最低間隔
  frameGapPreferred: 0.8,     // 余裕があるときの額縁間隔
  floorClearance: 0.8,        // 額縁下端から床まで
  ceilingClearance: 0.4,      // 額縁上端から天井まで
  centerHeight: 1.55,         // 額の中心の高さ
  frameBorder: 0.05,          // 写真の各辺の余白（額の内側）
  frameDepth: 0.04,           // 額縁の厚み
  longSideDefault: 1.0,       // 写真の長辺の基準
  longSideMin: 0.6,           // 長辺の下限
  longSideMax: 1.2,           // 長辺の上限
  centerEmphasis: 1.15,       // 3枚のときの中央作品の拡大率
  frontOnlyMinLongSide: 0.8,  // 4〜6枚で正面壁のみを採用する最小の長辺
  photoSurfaceOffset: 0.002,  // 額縁の表面から写真までの微小な距離（ちらつき防止）
} as const

export type WallId = 'front' | 'left' | 'right'
export type Vec3 = { x: number; y: number; z: number }
export type ImageInput = { id: string; aspect: number } // aspect = 幅 / 高さ

export type Placement = {
  id: string
  index: number
  wall: WallId
  u: number                 // 壁の左端からの中心位置（m）
  v: number                 // 床からの中心高さ（m）
  longSide: number
  emphasized: boolean
  photo: { width: number; height: number }
  frame: { width: number; height: number; depth: number }
  framePosition: Vec3       // 世界座標
  photoPosition: Vec3       // 世界座標
  rotationY: number         // 壁の向き（ラジアン）
}

export type LayoutResult = {
  status: 'ok' | 'shrunk' | 'overflow'
  longSide: number | null
  placements: Placement[]
  warnings: string[]
}

const EPS = 1e-9
const WALL_LABEL: Record<WallId, string> = { front: '正面', left: '左', right: '右' }
const WALL_LENGTH: Record<WallId, number> = {
  front: GALLERY_ROOM.width,
  left: GALLERY_ROOM.depth,
  right: GALLERY_ROOM.depth,
}

// 壁ごとの座標系。u は壁の左端（部屋の中から見て）からの距離。
const WALL_FRAME: Record<WallId, { origin: (u: number) => { x: number; z: number }; normal: Vec3; rotationY: number }> = {
  front: {
    origin: (u) => ({ x: -GALLERY_ROOM.width / 2 + u, z: -GALLERY_ROOM.depth / 2 }),
    normal: { x: 0, y: 0, z: 1 },
    rotationY: 0,
  },
  left: {
    origin: (u) => ({ x: -GALLERY_ROOM.width / 2, z: -GALLERY_ROOM.depth / 2 + u }),
    normal: { x: 1, y: 0, z: 0 },
    rotationY: Math.PI / 2,
  },
  right: {
    origin: (u) => ({ x: GALLERY_ROOM.width / 2, z: GALLERY_ROOM.depth / 2 - u }),
    normal: { x: -1, y: 0, z: 0 },
    rotationY: -Math.PI / 2,
  },
}

const round2 = (n: number) => Math.round(n * 100) / 100

function photoSize(longSide: number, aspect: number) {
  return aspect >= 1
    ? { width: longSide, height: longSide / aspect }
    : { width: longSide * aspect, height: longSide }
}

// 3面に枚数を均等配分する（正面が余る分を優先）
function balancedCounts(n: number): [number, number, number] {
  const base = Math.floor(n / 3)
  const rem = n % 3
  return [base + (rem >= 1 ? 1 : 0), base + (rem >= 2 ? 1 : 0), base]
}

function assignWalls(n: number, mode: 'front' | 'balanced'): WallId[] {
  if (mode === 'front') return Array.from({ length: n }, () => 'front' as WallId)
  const [f, l] = balancedCounts(n)
  return Array.from({ length: n }, (_, i): WallId => (i < f ? 'front' : i < f + l ? 'left' : 'right'))
}

type Plan = { mode: 'front' | 'balanced'; minLongSide: number }

function plansFor(n: number): Plan[] {
  if (n <= 3) return [{ mode: 'front', minLongSide: GALLERY_RULES.longSideMin }]
  if (n <= 6) {
    return [
      { mode: 'front', minLongSide: GALLERY_RULES.frontOnlyMinLongSide },
      { mode: 'balanced', minLongSide: GALLERY_RULES.longSideMin },
    ]
  }
  return [{ mode: 'balanced', minLongSide: GALLERY_RULES.longSideMin }]
}

// 写真の長辺の候補（大きい順）。少数点数のときだけ上限まで拡大を許す
function candidateSizes(n: number): number[] {
  const top = n <= 2 ? GALLERY_RULES.longSideMax : GALLERY_RULES.longSideDefault
  const list: number[] = []
  for (let s = top; s >= GALLERY_RULES.longSideMin - EPS; s -= 0.05) list.push(round2(s))
  return list
}

type Entry = { input: ImageInput; index: number; wall: WallId; longSide: number; emphasized: boolean }
type WallItem = Entry & { photo: { width: number; height: number }; frameW: number; frameH: number; u: number }

// 1つの壁に作品を中央揃えで並べる。収まらなければ理由を返す
function layoutWall(wall: WallId, entries: Entry[]): { ok: true; items: WallItem[] } | { ok: false; reason: string } {
  const R = GALLERY_RULES
  const len = WALL_LENGTH[wall]
  const available = len - 2 * R.wallEdgeMargin
  const maxFrameH = 2 * Math.min(R.centerHeight - R.floorClearance, GALLERY_ROOM.height - R.ceilingClearance - R.centerHeight)

  const sized = entries.map((e) => {
    const photo = photoSize(e.longSide, e.input.aspect)
    return { ...e, photo, frameW: photo.width + 2 * R.frameBorder, frameH: photo.height + 2 * R.frameBorder }
  })
  if (sized.length === 0) return { ok: true, items: [] }

  for (const s of sized) {
    if (s.frameH > maxFrameH + EPS) return { ok: false, reason: `${WALL_LABEL[wall]}の壁: 作品の高さが収まりません` }
  }

  const n = sized.length
  const sumW = sized.reduce((acc, s) => acc + s.frameW, 0)
  if (sumW > available + EPS) return { ok: false, reason: `${WALL_LABEL[wall]}の壁: 作品の幅が壁に収まりません` }

  let gap: number = R.frameGapPreferred
  if (n > 1) {
    gap = Math.min(R.frameGapPreferred, (available - sumW) / (n - 1))
    if (gap < R.frameGapMin - EPS) return { ok: false, reason: `${WALL_LABEL[wall]}の壁: 作品間隔が最低値を下回ります` }
  }

  const blockW = sumW + gap * (n - 1)
  let cursor = (len - blockW) / 2
  const items = sized.map((s) => {
    const u = cursor + s.frameW / 2
    cursor += s.frameW + gap
    return { ...s, u }
  })
  return { ok: true, items }
}

function toPlacement(item: WallItem): Placement {
  const R = GALLERY_RULES
  const frame = WALL_FRAME[item.wall]
  const origin = frame.origin(item.u)
  const planePoint = { x: origin.x, y: R.centerHeight, z: origin.z }
  const offset = (d: number): Vec3 => ({
    x: planePoint.x + frame.normal.x * d,
    y: planePoint.y,
    z: planePoint.z + frame.normal.z * d,
  })
  return {
    id: item.input.id,
    index: item.index,
    wall: item.wall,
    u: item.u,
    v: R.centerHeight,
    longSide: item.longSide,
    emphasized: item.emphasized,
    photo: item.photo,
    frame: { width: item.frameW, height: item.frameH, depth: R.frameDepth },
    framePosition: offset(R.frameDepth / 2),
    photoPosition: offset(R.frameDepth + R.photoSurfaceOffset),
    rotationY: frame.rotationY,
  }
}

// 1つの（壁の割り当て・長辺）の組み合わせで配置を試す
function attempt(inputs: ImageInput[], walls: WallId[], base: number): { ok: true; placements: Placement[] } | { ok: false; reason: string } {
  const R = GALLERY_RULES
  const n = inputs.length
  const emphasisIndex = n === 3 ? 1 : -1
  const entries: Entry[] = inputs.map((input, index) => {
    const emphasized = index === emphasisIndex
    const longSide = emphasized ? Math.min(round2(base * R.centerEmphasis), R.longSideMax) : base
    return { input, index, wall: walls[index], longSide, emphasized }
  })

  const placements: Placement[] = []
  for (const wall of ['front', 'left', 'right'] as WallId[]) {
    const group = entries.filter((e) => e.wall === wall)
    const res = layoutWall(wall, group)
    if (!res.ok) return res
    placements.push(...res.items.map(toPlacement))
  }
  placements.sort((a, b) => a.index - b.index)
  return { ok: true, placements }
}

/**
 * 作品の縦横比（aspect = 幅/高さ）の配列から、3D空間内の配置を計算する。
 * 作品は index 順（order_index 順）に並ぶ。
 */
export function computeGalleryLayout(inputs: ImageInput[]): LayoutResult {
  const R = GALLERY_RULES
  const n = inputs.length
  if (n === 0) return { status: 'ok', longSide: null, placements: [], warnings: [] }

  if (inputs.some((i) => !Number.isFinite(i.aspect) || i.aspect <= 0)) {
    return { status: 'overflow', longSide: null, placements: [], warnings: ['画像の縦横比を取得できませんでした'] }
  }

  for (const plan of plansFor(n)) {
    const walls = assignWalls(n, plan.mode)
    for (const base of candidateSizes(n)) {
      if (base < plan.minLongSide - EPS) break
      const res = attempt(inputs, walls, base)
      if (res.ok) {
        const shrunk = base < R.longSideDefault - EPS
        return {
          status: shrunk ? 'shrunk' : 'ok',
          longSide: base,
          placements: res.placements,
          warnings: shrunk ? [`作品が多いため、写真の長辺を ${base.toFixed(2)}m に縮小しました`] : [],
        }
      }
    }
  }

  return {
    status: 'overflow',
    longSide: null,
    placements: [],
    warnings: [
      `${n}枚の作品は、長辺 ${R.longSideMin}m まで縮小しても壁に収まりません。作品数を減らすか、部屋を増やしてください`,
    ],
  }
}

/**
 * 配置結果が寸法ルールを満たしているか検査する（テスト用）。違反の一覧を返す。
 */
export function validateLayout(result: LayoutResult, inputs: ImageInput[]): string[] {
  const R = GALLERY_RULES
  const errors: string[] = []
  if (result.status === 'overflow') {
    if (result.placements.length > 0) errors.push('overflow なのに配置が存在する')
    return errors
  }
  if (result.placements.length !== inputs.length) errors.push('配置数が入力数と一致しない')

  const aspectById = new Map(inputs.map((i) => [i.id, i.aspect]))
  for (const p of result.placements) {
    const aspect = aspectById.get(p.id)
    if (aspect === undefined) { errors.push(`${p.id}: 入力に存在しない`); continue }
    if (Math.abs(p.photo.width / p.photo.height - aspect) > 1e-6) errors.push(`${p.id}: 縦横比が変わっている`)

    const longSide = Math.max(p.photo.width, p.photo.height)
    if (longSide < R.longSideMin - 1e-6 || longSide > R.longSideMax + 1e-6) errors.push(`${p.id}: 長辺が範囲外 (${longSide.toFixed(3)})`)

    const bottom = p.v - p.frame.height / 2
    const top = p.v + p.frame.height / 2
    if (bottom < R.floorClearance - 1e-6) errors.push(`${p.id}: 床との間隔不足`)
    if (top > GALLERY_ROOM.height - R.ceilingClearance + 1e-6) errors.push(`${p.id}: 天井との間隔不足`)

    const len = WALL_LENGTH[p.wall]
    const left = p.u - p.frame.width / 2
    const right = p.u + p.frame.width / 2
    if (left < R.wallEdgeMargin - 1e-6 || right > len - R.wallEdgeMargin + 1e-6) errors.push(`${p.id}: 壁の端の余白不足`)
  }

  for (const wall of ['front', 'left', 'right'] as WallId[]) {
    const list = result.placements.filter((p) => p.wall === wall).sort((a, b) => a.u - b.u)
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1]
      const cur = list[i]
      const gap = (cur.u - cur.frame.width / 2) - (prev.u + prev.frame.width / 2)
      if (gap < R.frameGapMin - 1e-6) errors.push(`${prev.id}/${cur.id}: 作品間隔不足 (${gap.toFixed(3)})`)
      if (gap < -1e-6) errors.push(`${prev.id}/${cur.id}: 作品が重なっている`)
    }
  }
  return errors
}