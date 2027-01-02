import type { Pose } from '../save/game'
import type { LocalBox } from './landmarkShapes'
import spec from '../../data/overrides/clock-tower.json' with { type: 'json' }

const p = spec.preview
export const faceX = (p.bayWidth * (p.baysLeft - p.baysRight)) / 2,
  faceZ = p.depth / 2 + 1.05,
  faceWidth = p.baysClock * p.bayWidth

export const lobbyWidth = faceWidth - 2.05,
  counterDistance = 6.57,
  opening = 2.34

// The separate tower viewer and city use the same ground-floor footprint.
const edge = (p.bayWidth * (p.baysLeft + p.baysRight + p.baysClock) + 0.31) / 2,
  half = lobbyWidth / 2,
  roof = p.groundHeight + p.storeyHeight * p.officeStoreys + 0.8,
  rear = -p.depth / 2 - 0.195,
  counterEdge = faceZ - counterDistance + 0.34

export const postShell: LocalBox[] = [
  [faceX, (counterEdge + rear) / 2, lobbyWidth, counterEdge - rear, roof],
  // Public writing shelf, waiting bench and the leaflet stand near the doors.
  [faceX - 2.57, faceZ - 3.39, 0.62, 2.08, 1.52],
  [faceX + 2.54, faceZ - 3.35, 0.67, 2.13, 1.4],
  [faceX - 2.55, faceZ - 0.94, 0.64, 0.66, 1.95],
]
for (const e of [-1, 1]) {
  const side = faceX + e * half,
    door = faceX + (e * opening) / 2,
    tip = faceX + (e * faceWidth) / 2
  postShell.push(
    [(e * edge + side) / 2, 0, Math.abs(e * edge - side), p.depth + 0.39, roof],
    [(door + tip) / 2, faceZ + 0.06, Math.abs(tip - door), 0.32, 3.2],
    [
      (tip + side) / 2,
      faceZ - 0.52,
      Math.abs(tip - side),
      1.35,
      roof + p.dialAboveRoof + p.capAboveDial,
    ],
  )
}

export function postLobbyAt(post: Pose | undefined, x: number, z: number) {
  if (!post || Math.abs(x - post.x) > 12 || Math.abs(z - post.z) > 12) return false
  const dx = x - post.x,
    dz = z - post.z,
    c = Math.cos(post.a),
    s = Math.sin(post.a)
  const v = dx * s + dz * c - faceZ
  return Math.abs(dx * c - dz * s - faceX) < lobbyWidth / 2 && v > -counterDistance && v <= 0
}

export function postHeight(post: Pose | undefined, x: number, z: number) {
  if (!post || Math.abs(x - post.x) > 24 || Math.abs(z - post.z) > 24) return
  const dx = x - post.x,
    dz = z - post.z,
    c = Math.cos(post.a),
    s = Math.sin(post.a)
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  if (Math.abs(u - faceX) < lobbyWidth / 2 && v > faceZ - counterDistance && v <= faceZ) return 0.44
  if (v < 6 || v > 16.25 || u < -22 || u > 21) return
  if (v >= faceZ - 0.1)
    for (let i = 2; i >= 0; i--)
      if (v <= faceZ + 3.29 - 0.37 * i && Math.abs(u - faceX) <= (faceWidth + 0.74 - 0.22 * i) * 0.5)
        return 0.15 * (i + 1)
  if (Math.abs(u + (p.bayWidth * p.baysLeft) / 2) < 2.06 && v < p.depth / 2 + 1.25) return 0.224
  return 0.126
}
