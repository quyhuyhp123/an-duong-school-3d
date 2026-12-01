import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {serverUrl} from './serverUrl';
import {ChristmasFireworks,FIREWORK_DURATION} from './ChristmasFireworks';
import {SCREEN_HUD} from './multiplayer';

const SIGN=[-8.25,.085,-3.35];
const SNOW_AREA=[-6.5,.095,-6.25];
const ROPE_POSTS=[[-8.65,-8.35],[-4.35,-8.35],[-4.35,-4.15],[-5.55,-4.15],[-7.45,-4.15],[-8.65,-4.15]];
const FAMILY=[
 {x:-6.3,z:-5.8,scale:1.15,color:'#bb243a',quota:34},
 {x:-4.95,z:-6.2,scale:.9,color:'#25738d',quota:33},
 {x:-5.35,z:-4.7,scale:.61,color:'#a8416a',quota:33},
];

function Ball({position,radius,scale,color}){
 return <mesh position={position} scale={scale}><sphereGeometry args={[radius,16,12]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.19}/></mesh>;
}

function SnowArea({count}){
 const ropes=useMemo(()=>ROPE_POSTS.map(([x,z],i)=>{
  if(i===3)return null; // chừa một lối mở ở mặt trước
  const [nx,nz]=ROPE_POSTS[(i+1)%ROPE_POSTS.length];
  return new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,.79,z),new THREE.Vector3((x+nx)/2,.45,(z+nz)/2),new THREE.Vector3(nx,.79,nz));
 }),[]);
 return <>
  {count>0&&<group position={SNOW_AREA}>
   <Ball position={[0,.015,0]} radius={1} scale={[2.05,.085,1.96]} color="#f1f9ff"/>
   {Array.from({length:8},(_,i)=>{
    const angle=i*Math.PI/4;
    return <Ball key={i} position={[Math.cos(angle)*1.58,.04,Math.sin(angle)*1.51]} radius={1} scale={[.48,.1,.42]} color={i%2?'#e6f3ff':'#f9fcff'}/>;
   })}
  </group>}
  {ROPE_POSTS.map(([x,z],i)=><group key={i} position={[x,.085,z]}>
   <mesh position={[0,.47,0]} castShadow><cylinderGeometry args={[.071,.095,.94,9]}/><meshStandardMaterial color="#684b39"/></mesh>
   <Ball position={[0,.95,0]} radius={.099} color="#d9aa65"/>
  </group>)}
  {ropes.map((curve,i)=>curve&&<mesh key={i} position={[0,.085,0]}>
   <tubeGeometry args={[curve,16,.027,6,false]}/><meshStandardMaterial color="#ecd4a1" emissive="#74613e" emissiveIntensity={.28}/>
  </mesh>)}
 </>;
}

function Snowman({spec,progress}){
 if(progress<=0)return null;
 const snow='#f1f7ff',grow=(start,end)=>Math.max(.045,Math.min(1,(progress-start)/(end-start)));
 const body=grow(0,.58),head=grow(.54,.83);
 return <group position={[spec.x,.085,spec.z]} scale={spec.scale}>
  <Ball position={[0,.73*body,0]} radius={.78} scale={[body,body,body]} color={snow}/>
  {progress>.54&&<Ball position={[0,1.5+.28*head,0]} radius={.51} scale={[head,head,head]} color={snow}/>}
  {progress>.83&&<>
   {[-.17,.17].map(x=><Ball key={x} position={[x,1.87,.467]} radius={.045} color="#202431"/>)}
   <Ball position={[0,1.77,.51]} radius={.085} color="#ef4b45"/>
   {[-.12,-.06,0,.06,.12].map(x=><Ball key={x} position={[x,1.645+x*x*2,.48]} radius={.018} color="#332a38"/>)}
  </>}
  {progress>.9&&<>
   <mesh position={[0,1.46,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.42,.086,8,24]}/><meshStandardMaterial color={spec.color}/></mesh>
   <mesh position={[-.25,1.24,.44]} rotation={[0,0,-.25]}><boxGeometry args={[.14,.43,.065]}/><meshStandardMaterial color={spec.color}/></mesh>
   <Ball position={[0,2.15,0]} radius={.48} scale={[1,.59,1]} color={spec.color}/>
   <Ball position={[0,2.44,0]} radius={.11} color="#ffedc7"/>
  </>}
 </group>;
}

function browserId(){
 try{
  const key='school-snowmen-id';
  const saved=localStorage.getItem(key);
  if(saved&&/^[a-f0-9-]{36}$/i.test(saved))return saved;
  const id=crypto.randomUUID();localStorage.setItem(key,id);return id;
 }catch{return null;}
}

export const Snowmen=React.memo(function Snowmen({position,interactive,watching,onWatch}){
 const signShape=useMemo(()=>{
  const shape=new THREE.Shape();
  shape.moveTo(-1.08,-.41);shape.lineTo(-1.04,.4);shape.lineTo(.67,.41);
  shape.lineTo(.66,.59);shape.lineTo(1.26,0);shape.lineTo(.66,-.58);shape.lineTo(.67,-.41);shape.closePath();
  return shape;
 },[]);
 const signBevel=useMemo(()=>({depth:.13,bevelThickness:.025,bevelSize:.025,bevelSegments:1}),[]);
 const [id]=useState(browserId),[state,setState]=useState(null),[offset,setOffset]=useState(0),[tick,setTick]=useState(Date.now()),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const distance=Math.hypot(position.x-SIGN[0],position.z-SIGN[2]);
 const nearby=distance<32;
 const update=useMemo(()=>data=>{setState(old=>!old||data.serverTime>=old.serverTime?data:old);setOffset(data.serverTime-Date.now());setTick(Date.now());},[]);
 useEffect(()=>{
  if(!nearby||!id)return;
  let active=true;
  const refresh=async()=>{
   try{
    const res=await fetch(serverUrl('/api/snowmen'),{headers:{'X-Client-Id':id}});
    if(res.ok){const data=await res.json();if(active)update(data);}
   }catch{}
  };
  refresh();
  const poll=setInterval(refresh,4000),clock=setInterval(()=>setTick(Date.now()),1000);
  return()=>{active=false;clearInterval(poll);clearInterval(clock);};
 },[nearby,id,update]);
 async function build(){
  if(busy||!id)return;
  setBusy(true);setError('');
  try{
   const res=await fetch(serverUrl('/api/snowmen'),{method:'POST',headers:{'X-Client-Id':id,'Content-Type':'application/json'},body:'{}'});
   const data=await res.json();
   if(typeof data.count==='number')update(data);
   else throw new Error(data.error||'Chưa đắp được tuyết.');
  }catch(e){setError(e.message);}
  finally{setBusy(false);}
 }
 const now=tick+offset;
 const count=state?.resetAt&&now>=state.resetAt?0:state?.count??0;
 const remaining=Math.max(0,Math.ceil(((state?.nextAt??0)-now)/1000));
 const countdown=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;
 const fireworks=nearby&&state?.completedAt&&now-state.completedAt<FIREWORK_DURATION;
 let used=0;
 return <>
  <SnowArea count={count}/>
  <group position={SIGN}>
   <mesh position={[0,.86,-.1]} rotation={[0,0,-.035]} castShadow><boxGeometry args={[.2,1.72,.22]}/><meshStandardMaterial color="#765137" emissive="#483623" emissiveIntensity={.34}/></mesh>
   <mesh position={[0,1.38,-.05]} castShadow><extrudeGeometry args={[signShape,signBevel]}/><meshStandardMaterial color="#b48050" emissive="#88522e" emissiveIntensity={.34}/></mesh>
   {[-.29,-.2,.23,.31].map((y,i)=><mesh key={y} position={[-.2,1.38+y,.108]} rotation={[0,0,i%2?.016:-.016]}>
    <boxGeometry args={[1.55-i*.08,.011,.009]}/><meshStandardMaterial color={i%2?'#d9a873':'#765036'}/>
   </mesh>)}
   {[-.28,.28].map(y=><Ball key={y} position={[.5,1.38+y,.11]} radius={.043} color="#9a9b97"/>)}
   <Html position={[-.22,1.38,.12]} transform occlude={false} scale={.39} zIndexRange={[12,0]} style={{pointerEvents:interactive&&distance<4?'auto':'none'}}>
    <div className="snowmen-sign">
     <strong>Đắp người tuyết</strong><span>{state?`${count} / 100 lượt`:'Đang tải…'}</span>
     {interactive&&distance<4&&position.y<3&&<button onClick={build} disabled={busy||!state||remaining>0||count===100}>{count===100?'Đã hoàn thành':remaining?`Chờ ${countdown}`:'Đắp 1 lượt'}</button>}
     {count===100&&<small>Còn {Math.max(1,Math.ceil((state.resetAt-now)/3600000))} giờ tới vòng mới</small>}
     {error&&<small role="alert">{error}</small>}
    </div>
   </Html>
  </group>
  {FAMILY.map(spec=>{
   const progress=Math.min(1,Math.max(0,(count-used)/spec.quota));used+=spec.quota;
   return <Snowman key={spec.x} spec={spec} progress={progress}/>;
  })}
  {fireworks&&<ChristmasFireworks completedAt={state.completedAt} clockOffset={offset}/>}
  {fireworks&&interactive&&!watching&&<Html {...SCREEN_HUD} zIndexRange={[20,20]} style={{pointerEvents:'none'}}>
   <button className="fireworks-watch" onClick={()=>onWatch(state.completedAt+FIREWORK_DURATION-offset)}>Xem pháo hoa</button>
  </Html>}
 </>;
});
