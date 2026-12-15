import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import {meshopt,textureCompress} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import sharp from 'sharp'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
for(const file of process.argv.slice(2)){
 const doc=await io.read('assets/raw/'+(file==='pick'?'Pick-ready':file)+'.glb')
 await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',quality:92,resize:[file==='nordic'?1024:2048,file==='nordic'?1024:2048]}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeTexcoord:16}))
 await io.write('public/generated/'+file+'.glb',doc)
}
