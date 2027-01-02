import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { standingPerson } from './person-export'
import { standalone } from './landmark-export'
import { makeTower } from '../src/world/tower'
import { makeVehicle } from '../src/vehicles'
import { createStall } from '../src/shops'
import { district } from '../src/world/district'
import * as T from 'three'
export async function exportModel(name: string) {
  let root: T.Group
  if (
    [
      'wenchang',
      'heritage',
      'pagoda',
      'beimen',
      'post',
      'park',
      'wenfeng',
      'studio',
      'department',
      'academy',
      'library',
      'citrus',
      'aifei',
      'eastBites',
      'eastStay',
      'ximen',
      'longmen',
      'steam',
      'riverPot',
      'laneSnack',
      'youxiang',
      'dazhong',
      'donglu',
      'dechuan',
      'tashanGate',
      'huoran',
      'expo',
      'lize',
      'tangxi',
      'station',
      'gym',
      'mall',
      'huayan',
      'cheng',
      'sedan',
      'wugu',
    ].includes(name)
  )
    root = standalone(name)
  else if (name === 'bus') root = (await import('./bus-export')).standaloneBus()
  else if (name === 'walker' || name === 'elder') root = standingPerson(name)
  else if (name === 'tower-preview') root = makeTower().root
  else if (name === 'bike' || name === 'car') root = makeVehicle(name).root
  else if (name === 'bun' || name === 'pie') root = createStall(name).root
  else {
    root = district()
    for (const o of [...root.children]) {
      if (o instanceof T.Mesh && o.material.isShaderMaterial) root.remove(o)
    }
  }
  root.traverse((o) => {
    if (o instanceof T.Points) o.visible = false
  })
  root.name = name
  root.updateMatrixWorld(true)
  const data = (await new GLTFExporter().parseAsync(root, {
    binary: true,
    onlyVisible: true,
    animations: root.animations,
    maxTextureSize: 1024,
  })) as ArrayBuffer
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }))
  anchor.download = name + '.glb'
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 5000)
}
