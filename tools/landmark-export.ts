import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildPost } from '../src/city/postOffice'
import { landmarks } from '../src/city/landmarks'
import { oldFront } from '../src/city/oldFronts'
import { pagoda } from '../src/city/pagoda'
import { Batch } from '../src/world/batch'
import { night } from '../src/world/materials'
import { bakeAtlas, shopPrint, streetPanel, plasterUV } from './atlas-export'
import { setback } from '../src/city/sedanFloor'

// Keep the high-detail model and bake instance tints to ordinary COLOR_0.
// This makes the GLBs usable in editors without EXT_mesh_gpu_instancing support.
export function bake(source: T.InstancedMesh) {
  if (Array.isArray(source.material)) throw Error('Expected a single batch material')
  if ([shopPrint, streetPanel].includes(source.material.name)) return bakeAtlas(source, source.material)
  const parts: T.BufferGeometry[] = []
  const mat = source.material.clone()
  const m = new T.Matrix4(),
    tint = new T.Color()
  for (let i = 0; i < source.count; i++) {
    source.getMatrixAt(i, m)
    const g = source.geometry.clone()
    if (mat.name === '常山街屋 · 粉刷墙与水渍') plasterUV(g, m)
    g.applyMatrix4(m)
    if (source.instanceColor) source.getColorAt(i, tint)
    const colors = g.getAttribute('color')
    const out = new T.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3)
    for (let j = 0; j < out.count; j++)
      out.setXYZ(
        j,
        tint.r * (colors?.getX(j) ?? 1),
        tint.g * (colors?.getY(j) ?? 1),
        tint.b * (colors?.getZ(j) ?? 1),
      )
    g.setAttribute('color', out)
    parts.push(g)
  }
  const merged = mergeGeometries(parts)
  if (!merged) throw Error('Incompatible geometry attributes')
  mat.vertexColors = true
  return new T.Mesh(merged, mat)
}
export function standalone(key: string) {
  const group = new T.Group(),
    b = new Batch(group)
  if (key === 'post') buildPost(b)(7.25)
  else if (key === 'pagoda') pagoda(b)
  else if (key === 'studio') oldFront(b, 11, 10, 8.4, 9156, '红旗街', 0)
  else if (key === 'department') oldFront(b, 15.4, 12, 15, 8762, '大街', 8)
  else landmarks[key].build(b)
  // In the game the return sign mounts on the back of the neighbouring
  // shop. Give it two supports when the lane stands alone in an editor.
  if (key === 'sedan')
    for (const x of [-10.917, -9.705]) b.box(x, 1.196, 13.631 + setback, 0.122, 2.392, 0.131, '#644126')
  b.finish()
  for (const m of night) m.emissiveIntensity = 0.048
  group.traverse((o) => {
    if (o.userData.liveActor) o.visible = false
    if (o instanceof T.LOD) o.levels.forEach(({ object }, index) => (object.visible = index === 0))
  })
  group.updateMatrixWorld(true)
  const result = new T.Group()
  group.traverseVisible((o) => {
    if (!(o instanceof T.Mesh)) return
    const m = o instanceof T.InstancedMesh ? bake(o) : new T.Mesh(o.geometry, o.material)
    m.applyMatrix4(o.matrixWorld)
    m.name = key + '-' + result.children.length
    result.add(m)
  })
  return result
}
