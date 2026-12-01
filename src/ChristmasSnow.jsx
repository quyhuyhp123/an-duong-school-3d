import React,{useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {isSnowTime} from './eventSchedule';
import {MathUtils} from 'three';

const COUNT=1200;
const HEIGHT=17;

export function ChristmasSnow({enabled=false,always=false}){
 const flakes=useRef(),cover=useRef(),amount=useRef(0);
 const check=useRef(0),active=useRef(false);
 const {base,positions,speeds}=useMemo(()=>{
  const base=new Float32Array(COUNT*3),speeds=new Float32Array(COUNT);
  for(let i=0;i<COUNT;i++){
   base[i*3]=(Math.random()-.5)*64;
   base[i*3+1]=Math.random()*HEIGHT;
   base[i*3+2]=(Math.random()-.5)*76-1;
   speeds[i]=.75+Math.random()*1.25;
  }
  return {base,positions:base.slice(),speeds};
 },[]);
 useFrame(({clock},dt)=>{
  if(!flakes.current)return;
  const t=clock.elapsedTime;
  if(t>=check.current||!enabled||always&&!active.current){
   check.current=t+1;
   active.current=enabled&&(always||isSnowTime());
   flakes.current.visible=active.current;
  }
  if(active.current||amount.current>.003){
   amount.current=MathUtils.damp(amount.current,active.current?.96:0,active.current?.85:.65,Math.min(dt,.1));
   cover.current.material.opacity=amount.current;
   cover.current.visible=amount.current>.003;
  }
  if(!active.current)return;
  for(let i=0;i<COUNT;i++){
   const j=i*3;
   positions[j]=base[j]+Math.sin(t*.8+i)*.52;
   positions[j+1]=((base[j+1]-t*speeds[i])%HEIGHT+HEIGHT)%HEIGHT+.1;
   positions[j+2]=base[j+2]+Math.cos(t*.45+i)*.6;
  }
  flakes.current.geometry.attributes.position.needsUpdate=true;
 });
 return <>
 <mesh ref={cover} position={[0,.084,-4]} rotation={[-Math.PI/2,0,0]} receiveShadow visible={false} userData={{mergedAway:true}}>
  <planeGeometry args={[65.9,77.9]}/>
  <meshStandardMaterial color="#f0f8ff" emissive="#bbd8ef" emissiveIntensity={.37} roughness={.94} transparent opacity={0} depthWrite={false}/>
 </mesh>
 <points ref={flakes} visible={false} frustumCulled={false} userData={{mergedAway:true}}>
  <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry>
  <pointsMaterial color="#f1f8ff" size={.17} transparent opacity={.9} depthWrite={false} toneMapped={false}/>
 </points></>;
}
