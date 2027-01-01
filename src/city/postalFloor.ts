import type { Pose } from '../save/game'
import spec from '../../data/overrides/clock-tower.json' with { type: 'json' }

const p = spec.preview
export const faceX = (p.bayWidth * (p.baysLeft - p.baysRight)) / 2,
  faceZ = p.depth / 2 + 1.05,
  faceWidth = p.baysClock * p.bayWidth

export function postHeight(post: Pose | undefined, x: number, z: number) {
  if (!post || Math.abs(x - post.x) > 24 || Math.abs(z - post.z) > 24) return
  const dx = x - post.x,
    dz = z - post.z,
    c = Math.cos(post.a),
    s = Math.sin(post.a)
  const u = dx * c - dz * s,
    v = dx * s + dz * c
  if (v < 6 || v > 16.25 || u < -22 || u > 21) return
  if (v >= faceZ - 0.1)
    for (let i = 2; i >= 0; i--)
      if (v <= faceZ + 3.29 - 0.37 * i && Math.abs(u - faceX) <= (faceWidth + 0.74 - 0.22 * i) * 0.5)
        return 0.15 * (i + 1)
  if (Math.abs(u + (p.bayWidth * p.baysLeft) / 2) < 2.06 && v < p.depth / 2 + 1.25) return 0.224
  return 0.126
}
