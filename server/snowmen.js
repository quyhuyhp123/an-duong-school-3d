import {json,jsonFile,readJson} from './store.js';
import {BoundedMap,clientIp,takeToken} from './net.js';

const DAY=86400000,WAIT=300000;
const empty=()=>({count:0,completedAt:null,turns:{}});
const store=jsonFile('snowmen.json',empty());
const limiter=new BoundedMap(10000,60000);
const current=(state,now)=>state.completedAt&&now-state.completedAt>=DAY?empty():state;
const publicState=(state,id,now)=>({
 count:state.count,completedAt:state.completedAt,
 resetAt:state.completedAt?state.completedAt+DAY:null,
 nextAt:state.turns[id]??0,serverTime:now,
});

export async function getSnowmenStatus(){
 const now=Date.now();
 return publicState(current(await store.get(),now),'',now);
}

export async function setSnowmenCount(count){
 if(!Number.isInteger(count)||count<0||count>100)return null;
 const state=await store.update(previous=>{
  const now=Date.now(),active=current(previous,now);
  return {...active,count,completedAt:count===100?(active.completedAt??now):null};
 });
 return publicState(state,'',Date.now());
}

export async function handleSnowmen(req,res){
 const path=new URL(req.url,'http://localhost').pathname;
 if(path!=='/api/snowmen')return false;
 const id=req.headers['x-client-id'];
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/i.test(id)){json(res,400,{error:'Thiếu mã người chơi.'});return true;}
 if(req.method==='GET'){
  const now=Date.now();
  json(res,200,publicState(current(await store.get(),now),id,now));
 }else if(req.method==='POST'){
  if(!takeToken(limiter,clientIp(req),1,20)){json(res,429,{error:'Bạn thao tác hơi nhanh.'});return true;}
  if(!await readJson(req,256)){json(res,400,{error:'Dữ liệu không hợp lệ.'});return true;}
  let outcome;
  await store.update(previous=>{
   const now=Date.now(),state=current(previous,now);
   if(state.count>=100){outcome=[409,publicState(state,id,now)];return state;}
   if((state.turns[id]??0)>now){outcome=[429,publicState(state,id,now)];return state;}
   for(const key of Object.keys(state.turns))if(state.turns[key]<=now)delete state.turns[key];
   state.turns[id]=now+WAIT;
   if(++state.count===100)state.completedAt=now;
   outcome=[200,publicState(state,id,now)];
   return state;
  });
  json(res,...outcome);
 }else res.writeHead(405,{Allow:'GET, POST'}).end();
 return true;
}
