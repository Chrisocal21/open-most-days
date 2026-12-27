import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress, prune, dedup, weld, unpartition } from '@gltf-transform/functions'; import sharp from 'sharp';
const A=process.argv[2]+'/',O=process.argv[3]+'/' /* folder of Meshy downloads, folder to write to */;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),out=new Document(),buf=out.createBuffer(),scene=out.createScene();
const WH={rearL:[.915,.875,-.87],rearR:[-.915,.875,-.87],frontL:[.95,.655,1.56],frontR:[-.95,.655,1.56]};
for(const f of ['tractor','plow2']){
 const s=await io.read(A+f+'.glb');await s.transform(weld());const pr=s.getRoot().listMeshes()[0].listPrimitives()[0],P=pr.getAttribute('POSITION').getArray(),N=pr.getAttribute('NORMAL').getArray(),U=pr.getAttribute('TEXCOORD_0').getArray(),I=pr.getIndices().getArray();
 const src=pr.getMaterial(),mat=out.createMaterial(f==='plow2'?'plow':f).setRoughnessFactor(.75).setMetallicFactor(0).setBaseColorTexture(out.createTexture(f).setImage(src.getBaseColorTexture().getImage()).setMimeType(src.getBaseColorTexture().getMimeType()));
 const key=new Map(),same=[];for(let i=0;i<P.length/3;i++){const k=[0,1,2].map(j=>P[i*3+j].toFixed(4)).join();if(!key.has(k))key.set(k,i);same.push(key.get(k))}
 const par=same.map((_,i)=>i),find=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x};for(let i=0;i<I.length;i+=3)for(const j of [1,2])par[find(same[I[i]])]=find(same[I[i+j]]);
 const B=new Map();for(let i=0;i<P.length/3;i++){const k=find(same[i]);let b=B.get(k);if(!b)B.set(k,b={lo:[9,9,9],hi:[-9,-9,-9]});for(let j=0;j<3;j++){b.lo[j]=Math.min(b.lo[j],P[i*3+j]);b.hi[j]=Math.max(b.hi[j],P[i*3+j])}}
 let low=9;for(let i=1;i<P.length;i+=3)low=Math.min(low,P[i]);console.log(f,'lowest',low);
 // a shell wholly inside a tyre's box turns with that wheel
 const part=k=>{if(f!=='tractor')return'plow';const b=B.get(k);for(const[n,c]of Object.entries(WH)){const r=c[1]+.02;if(Math.sign(b.lo[0]+b.hi[0])===Math.sign(c[0])&&Math.min(Math.abs(b.lo[0]),Math.abs(b.hi[0]))>.6&&[1,2].every(j=>b.lo[j]>=c[j]-r&&b.hi[j]<=c[j]+r)&&Math.hypot((b.lo[1]+b.hi[1])/2-c[1],(b.lo[2]+b.hi[2])/2-c[2])<.12)return n}return'body'};
 const parts={};for(let i=0;i<I.length;i+=3)(parts[part(find(same[I[i]]))]??=[]).push(I[i],I[i+1],I[i+2]);
 for(const[n,idx]of Object.entries(parts)){const c=WH[n]??[0,low,0],map=new Map(),p=[],no=[],u=[],ix=[];for(const v of idx){if(!map.has(v)){map.set(v,map.size);p.push(P[v*3]-c[0],P[v*3+1]-c[1],P[v*3+2]-c[2]);no.push(N[v*3],N[v*3+1],N[v*3+2]);u.push(U[v*2],U[v*2+1])}ix.push(map.get(v))}
  console.log(n,idx.length/3);const acc=(a,t)=>out.createAccessor().setArray(a).setType(t).setBuffer(buf);
  scene.addChild(out.createNode(n).setTranslation(WH[n]??[0,0,0]).setMesh(out.createMesh(n).addPrimitive(out.createPrimitive().setMaterial(mat).setIndices(acc(new Uint16Array(ix),'SCALAR')).setAttribute('POSITION',acc(new Float32Array(p),'VEC3')).setAttribute('NORMAL',acc(new Float32Array(no),'VEC3')).setAttribute('TEXCOORD_0',acc(new Float32Array(u),'VEC2')))))}
}
await out.transform(dedup(),prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:84}));await io.write(O+'tractor.glb',out);
