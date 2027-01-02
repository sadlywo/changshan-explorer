import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The game shaders encode panel id and repeat counts in instanceColor.
// glTF readers only understand vertex colours and ordinary texture UVs.
// Make one quad for each repeat, sampling entirely within its atlas cell.
export const shopPrint = '老城 · 橱窗与老招牌'
export const streetPanel = '常山街屋 · 共享招牌与构件'

export function bakeAtlas(source: T.InstancedMesh, material: T.Material) {
  const shop = material.name === shopPrint
  if (!source.instanceColor || source.geometry.attributes.position.count !== 4)
    throw Error('Missing panel geometry')
  const transform = new T.Matrix4(),
    tile = new T.Color()
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < source.count; i++) {
    source.getMatrixAt(i, transform)
    source.getColorAt(i, tile)
    const id = tile.r
    const label = id < 32
    if (!Number.isInteger(id) || id < 0 || id >= (shop ? 32 : 72)) throw Error('Bad texture id ' + id)
    const cols = shop || label ? 4 : 8
    const height = shop ? 1 / 8 : label ? 1 / 18 : 1 / 9
    const offsetX = (id % cols) / cols
    const offsetY = 1 - height * (1 + Math.floor(id / cols))
    const marginX = shop ? 0.006 : 0.013,
      marginY = shop ? 0.012 : 0.013
    const nx = Math.max(1, tile.g),
      ny = Math.max(1, tile.b)
    for (let row = 0; row < ny; row++)
      for (let col = 0; col < nx; col++) {
        const g = source.geometry.clone()
        const { position, uv } = g.attributes
        for (let j = 0; j < 4; j++) {
          const u = uv.getX(j),
            v = uv.getY(j)
          position.setXYZ(j, (col + u) / nx - 0.5, (row + v) / ny - 0.5, 0)
          uv.setXY(
            j,
            offsetX + (marginX + (1 - 2 * marginX) * u) / cols,
            offsetY + height * (marginY + (1 - 2 * marginY) * v),
          )
        }
        parts.push(g.applyMatrix4(transform))
      }
  }
  const geometry = mergeGeometries(parts)
  if (!geometry) throw Error('Could not export atlas')
  const mat = material.clone()
  mat.vertexColors = false
  return new T.Mesh(geometry, mat)
}

// The plaster shader derives the UV scale from the side of each box.
export function plasterUV(g: T.BufferGeometry, transform: T.Matrix4) {
  const widths = new T.Vector3().setFromMatrixScale(transform)
  const { uv, normal } = g.attributes
  for (let j = 0; j < uv.count; j++) {
    const x = Math.abs(normal.getX(j)) > 0.5 ? widths.z : widths.x
    const y = Math.abs(normal.getY(j)) > 0.5 ? widths.z : widths.y
    uv.setXY(j, (uv.getX(j) * x) / 4.65, (uv.getY(j) * y) / 4.65)
  }
}
