import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress, prune, dedup, resample, quantize, weld } from '@gltf-transform/functions'; import sharp from 'sharp';
const A=process.argv[2]+'/',O=process.argv[3]+'/' /* folder of Meshy downloads, folder to write to */;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const d=await io.read(A+'farmhand2.glb'),r=d.getRoot(),buf=r.listBuffers()[0],nodes=new Map(r.listNodes().map(n=>[n.getName(),n]));
for(const a of r.listAnimations())a.setName({Running:'run',Walking:'walk'}[a.getName()]);
for(const [f,n] of [[3,'idle'],[4,'plant'],[5,'pick'],[6,'hoe'],[7,'water'],[9,'brow']]){
 const s=await io.read(A+`farmhand${f}.glb`),src=s.getRoot().listAnimations()[0],an=d.createAnimation(n);
 for(const c of src.listChannels()){const t=nodes.get(c.getTargetNode().getName());if(!t){console.log('no node',c.getTargetNode().getName());continue}
  const q=c.getSampler(),cp=x=>d.createAccessor().setArray(x.getArray().slice()).setType(x.getType()).setNormalized(x.getNormalized()).setBuffer(buf);
  if(c.getTargetPath()==='scale')continue;
  const ns=d.createAnimationSampler().setInput(cp(q.getInput())).setOutput(cp(q.getOutput())).setInterpolation(q.getInterpolation());
  an.addSampler(ns).addChannel(d.createAnimationChannel().setTargetNode(t).setTargetPath(c.getTargetPath()).setSampler(ns))}
}
for(const m of r.listMaterials()){m.setNormalTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null).setMetallicFactor(0).setRoughnessFactor(.9).setEmissiveFactor([0,0,0])}
await d.transform(resample(),dedup(),prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:82}));
await io.write(O+'farmhand.glb',d);
console.log(r.listAnimations().map(a=>a.getName()).join());
// tractor: find shells
const t=await io.read(A+'tractor.glb');await t.transform(weld());const p=t.getRoot().listMeshes()[0].listPrimitives()[0],P=p.getAttribute('POSITION').getArray(),I=p.getIndices().getArray();
const key=new Map(),same=[];for(let i=0;i<P.length/3;i++){const k=[0,1,2].map(j=>P[i*3+j].toFixed(4)).join();if(!key.has(k))key.set(k,i);same.push(key.get(k))}
const par=same.map((_,i)=>i),find=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x};for(let i=0;i<I.length;i+=3)for(const j of [1,2])par[find(same[I[i]])]=find(same[I[i+j]]);
const S=new Map();for(let i=0;i<I.length;i+=3){const k=find(same[I[i]]);let s=S.get(k);if(!s)S.set(k,s={n:0,lo:[9,9,9],hi:[-9,-9,-9]});s.n++;for(let q=0;q<3;q++)for(let j=0;j<3;j++){const v=P[I[i+q]*3+j];s.lo[j]=Math.min(s.lo[j],v);s.hi[j]=Math.max(s.hi[j],v)}}
console.log('shells',S.size,t.getRoot().listNodes().map(n=>[n.getTranslation(),n.getScale(),n.getRotation()]).join('|'));for(const s of [...S.values()].sort((a,b)=>b.n-a.n).slice(0,24))console.log(s.n,s.lo.map(v=>v.toFixed(2)).join(),s.hi.map(v=>v.toFixed(2)).join());
