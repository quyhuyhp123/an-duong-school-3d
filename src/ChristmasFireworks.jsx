import React,{useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {CAMPFIRE_POS} from './live';

export const FIREWORK_DURATION=26000;
const MAIN_BURSTS=[
 [0,-5,12,'ring','#ffcb64'],[1.4,5,13,'heart','#ff6098'],[3,-4,14,'sphere','#76e6ff'],
 [4.5,4,12,'ring','#ad93ff'],[6,0,15,'heart','#ff7b98'],[7.8,6,14,'sphere','#ffca61'],
 [9.2,-6,13,'sphere','#b2f6ff'],[10.8,0,15,'ring','#ffcf6b'],[12.4,-5,13,'heart','#ff79ae'],
 [14,5,14,'heart','#c097ff'],[15.6,0,13,'sphere','#ffcf78'],
];
const BURSTS=MAIN_BURSTS.flatMap(([start,x,y,shape,color],i)=>[
 [start,x,y,shape,color,0,1],
 [start+.14,x===0?-6:-x*.98,y+1.3,shape==='heart'?'sphere':'heart',i%2?'#ffc15f':'#ff83b4',-1.4,.78],
 [start+.33,x===0?6:x*.48,y-1.45,'ring',i%2?'#85d9ff':'#c4a1ff',1,.64],
]);

function pointTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
 gradient.addColorStop(0,'#fff');gradient.addColorStop(.27,'rgba(255,255,255,.94)');gradient.addColorStop(.56,'rgba(255,255,255,.32)');gradient.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 return new THREE.CanvasTexture(canvas);
}

function Burst({spec,completedAt,clockOffset,texture}){
 const ref=useRef(),[start,x,y,shape,color,z,scale]=spec;
 const count=shape==='sphere'?144:100;
 const {points,positions}=useMemo(()=>{
  const points=new Float32Array(count*3);
  for(let i=0;i<count;i++){
   const angle=i/count*Math.PI*2,j=i*3;
   if(shape==='heart'){
    points[j]=Math.sin(angle)**3*2.9;
    points[j+1]=(13*Math.cos(angle)-5*Math.cos(2*angle)-2*Math.cos(3*angle)-Math.cos(4*angle))* .175;
   }else if(shape==='sphere'){
    const v=1-2*(i+.5)/count,r=Math.sqrt(1-v*v),a=i*2.39996;
    points[j]=Math.cos(a)*r*3.35;points[j+1]=v*3.35;points[j+2]=Math.sin(a)*r*3.35;
   }else{
    const radius=i%2?3:2.74;
    points[j]=Math.cos(angle)*radius;points[j+1]=Math.sin(angle)*radius;
   }
  }
  return {points,positions:new Float32Array(count*3)};
 },[count,shape]);
 useFrame(()=>{
  const mesh=ref.current;if(!mesh)return;
  const age=(Date.now()+clockOffset-completedAt)/1000-start;
  mesh.visible=age>=0&&age<3.1;
  if(!mesh.visible)return;
  const expansion=scale*(1-Math.exp(-Math.max(0,age-.45)*2.65));
  mesh.material.opacity=age<.6?1:Math.min(1,(3.1-age)/1.1);
  mesh.material.size=shape==='sphere'?.35:.26;
  for(let i=0;i<count;i++){
   const j=i*3;
   positions[j]=x+points[j]*expansion;
   positions[j+1]=age<.45?1+age/.45*(y-1):y+points[j+1]*expansion-Math.max(0,age-1.2)**2*.45;
   positions[j+2]=z+points[j+2]*expansion;
  }
  mesh.geometry.attributes.position.needsUpdate=true;
 });
 return <points ref={ref} visible={false} frustumCulled={false} userData={{mergedAway:true}}>
  <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry>
  <pointsMaterial map={texture} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/>
 </points>;
}

function Finale({completedAt,clockOffset,texture}){
 const ref=useRef(),word=useRef();
 const {targets,positions,wordTexture}=useMemo(()=>{
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=144;
  const ctx=canvas.getContext('2d');
  ctx.font='900 76px Arial';ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.fillStyle='#fff';ctx.strokeStyle='#fff';ctx.lineWidth=2;
  ctx.strokeText('AN DƯƠNG',256,76,470);ctx.fillText('AN DƯƠNG',256,76,470);
  const pixels=ctx.getImageData(0,0,512,144).data,points=[];
  for(let y=1;y<144;y+=4)for(let x=1;x<512;x+=4)if(pixels[(y*512+x)*4+3]>110)points.push((x-256)*.036,(72-y)*.036,0);
  return {targets:new Float32Array(points),positions:new Float32Array(points.length),wordTexture:new THREE.CanvasTexture(canvas)};
 },[]);
 useEffect(()=>()=>wordTexture.dispose(),[wordTexture]);
 useFrame(()=>{
  const mesh=ref.current;if(!mesh)return;
  const age=(Date.now()+clockOffset-completedAt)/1000-18;
  mesh.visible=age>=0&&age<FIREWORK_DURATION/1000-18;
  word.current.visible=mesh.visible&&age>.4;
  if(!mesh.visible)return;
  const spread=1-Math.exp(-age*3.3);
  for(let i=0;i<targets.length;i+=3){
   positions[i]=targets[i]*spread;
   positions[i+1]=targets[i+1]*spread-Math.max(0,1-age*2)*2;
   positions[i+2]=0;
  }
  mesh.geometry.attributes.position.needsUpdate=true;
  mesh.material.opacity=Math.min(1,(FIREWORK_DURATION/1000-18-age)/1.5)*(.88+.12*Math.sin(age*8)**2);
  word.current.material.opacity=mesh.material.opacity*.44*Math.min(1,Math.max(0,(age-.4)*2.5));
 });
 return <>
 <mesh ref={word} position={[0,15.2,.36]} visible={false} userData={{mergedAway:true}}>
  <planeGeometry args={[512*.036,144*.036]}/>
  <meshBasicMaterial map={wordTexture} color="#ffc86c" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/>
 </mesh>
 <points ref={ref} position={[0,15.2,.4]} visible={false} frustumCulled={false} userData={{mergedAway:true}}>
  <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry>
  <pointsMaterial map={texture} color="#ffe49a" size={.29} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/>
 </points></>;
}

export function ChristmasFireworks({completedAt,clockOffset}){
 const texture=useMemo(pointTexture,[]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 return <group position={CAMPFIRE_POS}>
  {BURSTS.map(spec=><Burst key={spec[0]} spec={spec} completedAt={completedAt} clockOffset={clockOffset} texture={texture}/>)}
  <Finale completedAt={completedAt} clockOffset={clockOffset} texture={texture}/>
 </group>;
}
