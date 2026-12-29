// Convert Bob's Z-up OBJ to indexed Y-up arrays, with millimetre vertices.
// bob eval pylon.pipe --scene --out pylon.obj && node mesh.mjs
import { readFileSync,writeFileSync } from 'node:fs'
const vertices=[],faces={}
let object
for(const line of readFileSync('pylon.obj','utf8').split('\n')){
 const [tag,...a]=line.split(' ')
 if(tag==='o')faces[object=a[0]]=[]
 if(tag==='v')vertices.push(...[a[0],a[2],-a[1]].map(x=>Math.round(x*1000)))
 if(tag==='f')for(let i=2;i<a.length;i++)faces[object].push(a[0]-1,a[i-1]-1,a[i]-1)
}
writeFileSync('pylon.js','export default '+JSON.stringify({vertices,faces})+'\n')
