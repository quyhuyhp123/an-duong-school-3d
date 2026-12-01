import React,{useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {CylinderCollider,RigidBody} from '@react-three/rapier';
import * as THREE from 'three';
import {CAMPFIRE_POS} from './live';
import {nightFactor} from './DayCycle';

const TIERS=8;
const GOLDEN_ANGLE=Math.PI*(3-Math.sqrt(5));
const BAUBLES=['#ce2443','#f7cc6c','#7ce3ef','#faf2df'];
const BULBS=['#ffd68b','#ff929e','#91e6ff','#fff3c5'];
const GIFTS=['#ae173d','#1a735a','#3565a0','#e3ac4f','#efe3cb'];
const SIDE_GIFT_COUNT=22;
const REAR_GIFT_END=34;
const FRONT_GIFTS=[
 [-3.5,1.1],[-3.28,1.95],[-2.75,2.65],[-3.55,2.9],
 [3.55,1.05],[4.38,1.22],[5.18,1.45],[3.17,1.95],
 [3.98,2.15],[4.8,2.32],[2.83,2.75],[3.68,2.97],
];
const GIFT_COUNT=REAR_GIFT_END+FRONT_GIFTS.length;
const BRANCH_COUNT=TIERS*9;
const LIGHT_COUNT=240;

// Use each instance's own pigment for the low-light fill, preserving shaded faces.
const nightFill={value:0};
function tintedFill(strength){
 return shader=>{
  shader.uniforms.christmasNightFill=nightFill;
  shader.fragmentShader='uniform float christmasNightFill;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
   `#include <emissivemap_fragment>
    totalEmissiveRadiance += diffuseColor.rgb * ${strength} * christmasNightFill;`);
 };
}
const giftFill=tintedFill('0.62'),foliageFill=tintedFill('0.24');
const giftProgram=()=> 'christmas-gift-fill';
const foliageProgram=()=> 'christmas-foliage-fill';
function bulbNightSize(shader){
 shader.uniforms.christmasNightFill=nightFill;
 shader.vertexShader='uniform float christmasNightFill;\n'+shader.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n transformed *= 1.0 + 0.18605 * christmasNightFill;');
}

export function ChristmasTree(){
 const branches=useRef(),ornaments=useRef(),lights=useRef([]),star=useRef();
 const gifts=useRef(),ribbons=useRef(),bows=useRef();
 const starShape=useMemo(()=>{
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
   const angle=Math.PI/2+i*Math.PI/5,r=i%2?.33:.78;
   if(i===0)shape.moveTo(r*Math.cos(angle),r*Math.sin(angle));
   else shape.lineTo(r*Math.cos(angle),r*Math.sin(angle));
  }
  shape.closePath();
  return shape;
 },[]);
 const starOptions=useMemo(()=>({depth:.16,bevelSize:.045,bevelThickness:.04,bevelSegments:2,steps:1}),[]);
 useEffect(()=>{
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  const place=(mesh,index,x,y,z,sx,sy,sz,tint,yaw=0)=>{
   dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.y=yaw;dummy.updateMatrix();
   mesh.setMatrixAt(index,dummy.matrix);mesh.setColorAt(index,color.set(tint));
  };
  for(let tier=0;tier<TIERS;tier++){
   const base=.8+tier*1.02,radius=3.65-tier*.46;
   place(branches.current,tier,0,base+1.18,0,radius,2.36,radius,tier%2?'#20754e':'#175c40',tier*.25);
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4+tier*.39,d=radius*.74;
    place(branches.current,TIERS+tier*8+j,d*Math.cos(a),base+.45,d*Math.sin(a),radius*.26,1.3,radius*.26,j%2?'#246c4b':'#1c6543',a);
   }
   for(let j=0;j<16;j++){
    const i=tier*16+j,a=i*GOLDEN_ANGLE,y=base+.24+(j%4)*.1,r=radius*(1-(y-base)/2.36)+.08;
    place(ornaments.current,i,r*Math.cos(a),y,r*Math.sin(a),.13,.13,.13,BAUBLES[(j+tier)%4]);
   }
  }
  for(let i=0;i<LIGHT_COUNT;i++){
   const progress=i/(LIGHT_COUNT-1),y=1.05+progress*8.4,a=progress*Math.PI*18;
   const tier=Math.min(TIERS-1,Math.floor((y-.8)/1.02));
   const r=(3.65-tier*.46)*(1-(y-.8-tier*1.02)/2.36)+.26;
   const channel=i%4;
   place(lights.current[channel],Math.floor(i/4),r*Math.cos(a),y,r*Math.sin(a),.086,.086,.086,BULBS[channel]);
  }
  for(let i=0;i<GIFT_COUNT;i++){
   // Quà nằm ở hai vai sau và dọc mép sau, chừa trục đi giữa x=0.
   const side=i%2===0?-1:1,slot=Math.floor(i/2),row=Math.floor(slot/4),column=slot%4;
   const behind=i>=SIDE_GIFT_COUNT;
   const front=FRONT_GIFTS[i-REAR_GIFT_END];
   const x=front?.[0]??side*(behind?1.3+(slot-SIDE_GIFT_COUNT/2)*.91:3.75+column*.88+(row%2)*.24);
   const z=front?.[1]??((behind?-3.55:-.48-row*.98)+Math.sin(slot*2)*.09);
   const w=.45+(i%5)*.09,d=.45+(i%4)*.1,h=.33+(i%6)*.1;
   const ground=.085,y=ground+h/2;
   const yaw=i*.71,ribbon=i%3?'#ffdc85':'#f7f1df';
   place(gifts.current,i,x,y,z,w,h,d,GIFTS[i%GIFTS.length],yaw);
   place(ribbons.current,i*2,x,y,z,w+.016,h+.016,.075,ribbon,yaw);
   place(ribbons.current,i*2+1,x,y+.005,z,.075,h+.016,d+.018,ribbon,yaw);
   for(let j=0;j<2;j++){
    const offset=j===0?-.073:.073;
    place(bows.current,i*2+j,x+Math.cos(yaw)*offset,ground+h+.054,z-Math.sin(yaw)*offset,.085,.045,.038,ribbon,yaw);
   }
  }
  for(const mesh of [branches.current,ornaments.current,...lights.current,gifts.current,ribbons.current,bows.current]){
   mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
  }
 },[]);
 useFrame(({clock})=>{
  const night=nightFactor();
  nightFill.value=night;
  lights.current.forEach((mesh,i)=>{
   const low=.18+.34*night;
   if(mesh)mesh.material.opacity=low+(1-low)*Math.pow(.5+.5*Math.sin(clock.elapsedTime*4.2+i*Math.PI/2),2);
  });
  if(star.current)star.current.rotation.y=clock.elapsedTime*.36;
 });
 return <group position={CAMPFIRE_POS}>
  <mesh position={[0,.18,0]} receiveShadow><cylinderGeometry args={[3.3,3.4,.36,24]}/><meshStandardMaterial color="#63453d"/></mesh>
  <mesh position={[0,.42,0]} castShadow><cylinderGeometry args={[.31,.45,.9,12]}/><meshStandardMaterial color="#593a29"/></mesh>
  <instancedMesh ref={branches} args={[undefined,undefined,BRANCH_COUNT]} castShadow receiveShadow>
   <coneGeometry args={[1,1,20]}/><meshStandardMaterial roughness={.95} onBeforeCompile={foliageFill} customProgramCacheKey={foliageProgram}/>
  </instancedMesh>
  <instancedMesh ref={ornaments} args={[undefined,undefined,TIERS*16]}>
   <sphereGeometry args={[1,10,8]}/><meshStandardMaterial roughness={.26} metalness={.3} emissive="#402214" emissiveIntensity={.45} onBeforeCompile={foliageFill} customProgramCacheKey={foliageProgram}/>
  </instancedMesh>
  {BULBS.map((color,i)=><instancedMesh key={color} ref={mesh=>{lights.current[i]=mesh;}} args={[undefined,undefined,LIGHT_COUNT/4]}>
   <sphereGeometry args={[1,8,6]}/><meshBasicMaterial transparent depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} onBeforeCompile={bulbNightSize}/>
  </instancedMesh>)}
  <instancedMesh ref={gifts} args={[undefined,undefined,GIFT_COUNT]} castShadow receiveShadow>
   <boxGeometry/><meshStandardMaterial roughness={.58} emissive="#35202b" emissiveIntensity={.45} onBeforeCompile={giftFill} customProgramCacheKey={giftProgram}/>
  </instancedMesh>
  <instancedMesh ref={ribbons} args={[undefined,undefined,GIFT_COUNT*2]}>
   <boxGeometry/><meshStandardMaterial roughness={.42} metalness={.24} emissive="#67451b" emissiveIntensity={.6} onBeforeCompile={giftFill} customProgramCacheKey={giftProgram}/>
  </instancedMesh>
  <instancedMesh ref={bows} args={[undefined,undefined,GIFT_COUNT*2]}>
   <sphereGeometry args={[1,10,8]}/><meshStandardMaterial roughness={.4} metalness={.23} onBeforeCompile={giftFill} customProgramCacheKey={giftProgram}/>
  </instancedMesh>
  <group ref={star} position={[0,10.85,0]}>
   <mesh position={[0,0,-.08]}><extrudeGeometry args={[starShape,starOptions]}/><meshStandardMaterial color="#ffcf60" emissive="#ff9d16" emissiveIntensity={1.4} metalness={.25}/></mesh>
  </group>
  <RigidBody type="fixed" colliders={false}>
   <CylinderCollider args={[2,3.45]} position={[0,2,0]}/>
  </RigidBody>
 </group>;
}
