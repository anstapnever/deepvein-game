import { NodeIO } from '@gltf-transform/core'
import { weld,simplify,textureCompress } from '@gltf-transform/functions'
import {MeshoptSimplifier} from 'meshoptimizer'
import sharp from 'sharp'
await MeshoptSimplifier.ready
const name=process.argv[2]||'Deepvein_TempMiner'
const io=new NodeIO()
const doc=await io.read('assets/raw/'+name+'.glb')
const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0]
console.log('Before',prim.getAttribute('POSITION').getCount(),prim.getIndices()?.getCount())
await doc.transform(textureCompress({encoder:sharp,resize:[2048,2048],targetFormat:'jpeg',quality:95}),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.012,error:.003}))
console.log('After',prim.getAttribute('POSITION').getCount(),prim.getIndices()?.getCount())
await io.write('assets/raw/'+name+'-low.glb',doc)
