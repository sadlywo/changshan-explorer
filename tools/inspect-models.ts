import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Box3, Vector3 } from 'three'
export async function inspect(name:string){
 const { scene }=await new GLTFLoader().loadAsync('/output/models/'+name+'.glb')
 const bounds=new Box3().setFromObject(scene)
 const size=bounds.getSize(new Vector3()).toArray()
 let nodes=0
 scene.traverse(o=>{if((o as any).isMesh)nodes++})
 if(!nodes || !size.every(x=>Number.isFinite(x)&&x>0)) throw Error('无法读取 '+name)
 return {name,size,nodes}
}
