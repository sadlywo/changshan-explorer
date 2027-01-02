import * as T from 'three'
import { makePerson } from '../src/vehicles/person'

// The game solves each segment independently in model space. Its unposed
// vertices all sit around individual joint origins. Convert this rigid skin
// to a standing bind pose and a connected bone tree for ordinary glTF editors.
export function standingPerson(name: 'walker' | 'elder') {
  const actor = name === 'walker' ? makePerson(94, 'commuter') : makePerson(21, 'elder')
  actor.update(0.42, 0)
  return bindCharacter(actor.root)
}

// Also used to preserve seated characters in the bus. The supplied group
// must be detached so that its pose is relative to its own model origin.
export function bindCharacter(actor: T.Group) {
  if (actor.parent) throw Error('Detach the actor before binding')
  actor.updateMatrixWorld(true)
  const mesh = actor.children.find((o): o is T.SkinnedMesh => o instanceof T.SkinnedMesh)
  if (!mesh) throw Error('Missing actor skin')
  const { position, normal, skinIndex, skinWeight } = mesh.geometry.attributes
  const bones = mesh.skeleton.bones
  const normalMatrices = bones.map((b) => new T.Matrix3().getNormalMatrix(b.matrixWorld))
  const p = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    if (skinWeight.getX(i) !== 1) throw Error('Expected rigid game joints')
    const index = skinIndex.getX(i)
    p.fromBufferAttribute(position, i).applyMatrix4(bones[index].matrixWorld)
    position.setXYZ(i, p.x, p.y, p.z)
    p.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrices[index])
    normal.setXYZ(i, p.x, p.y, p.z)
  }

  // Keep the mesh and skeleton as siblings at unit scale. Drop the ground
  // contact sprite, which belongs to the game lighting, not the character.
  const group = new T.Group()
  const scale = new T.Vector3()
  for (const bone of bones) {
    bone.matrixWorld.decompose(bone.position, bone.quaternion, scale)
    bone.scale.setScalar(1)
    group.add(bone)
  }
  const joint = (key: string) => {
    const found = bones.find((b) => b.name === key)
    if (!found) throw Error('Missing ' + key)
    return found
  }
  const link = (...chain: string[]) => {
    for (let i = 1; i < chain.length; i++) joint(chain[i - 1]).attach(joint(chain[i]))
  }
  link('spine', 'head', 'eyelids')
  for (const s of [-1, 1]) {
    link('spine', 'thigh' + s, 'shin' + s, 'shoe' + s)
    link('spine', 'upperArm' + s, 'forearm' + s, 'hand' + s)
  }
  group.add(mesh)
  group.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  mesh.computeBoundingBox()
  mesh.computeBoundingSphere()
  return group
}
