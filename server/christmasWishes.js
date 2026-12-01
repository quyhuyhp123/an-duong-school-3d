import {randomUUID} from 'node:crypto';
import {clean,json,jsonFile,readJson} from './store.js';
import {BoundedMap,clientIp,takeToken} from './net.js';

const store=jsonFile('christmas-wishes.json',[]);
const limits=new BoundedMap(10000,60000);
const route='/api/christmas-wishes';
const maxImage=50*1024;
const summary=({photo,...note})=>({...note,hasPhoto:!!photo});

function jpeg256(value){
 if(typeof value!=='string'||value.length>Math.ceil(maxImage/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))return false;
 const b=Buffer.from(value,'base64');
 if(b.length<16||b.length>maxImage||b.readUInt16BE(0)!==0xffd8||b.readUInt16BE(b.length-2)!==0xffd9)return false;
 for(let i=2;i+4<b.length;){
  if(b[i]!==255)return false;
  const marker=b[i+1],length=b.readUInt16BE(i+2);
  if(length<2||i+2+length>b.length||marker===0xda)return false;
  if(marker===0xc0||marker===0xc2)return length>=8&&b.readUInt16BE(i+5)===256&&b.readUInt16BE(i+7)===256;
  i+=length+2;
 }
 return false;
}

export async function handleChristmasWishes(req,res){
 const path=new URL(req.url,'http://localhost').pathname;
 if(path!==route&&!path.startsWith(route+'/'))return false;
 if(req.method==='GET'){
  const notes=await store.get();
  if(path===route)json(res,200,{notes:notes.map(summary).reverse()});
  else{
   const note=notes.find(n=>path===route+'/'+n.id+'/photo');
   if(!note?.photo)json(res,404,{error:'Không tìm thấy ảnh.'});
   else{
    const data=Buffer.from(note.photo,'base64');
    res.writeHead(200,{'Content-Type':'image/jpeg','Content-Length':data.length,'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=86400'});
    res.end(data);
   }
  }
 }else if(req.method==='POST'&&path===route){
  if(!takeToken(limits,clientIp(req),.2,8)){json(res,429,{error:'Bạn gửi hơi nhanh. Hãy thử lại sau.'});return true;}
  const body=await readJson(req,72*1024);
  const note={id:randomUUID(),name:clean(body?.name,40),cls:clean(body?.cls,12),year:clean(body?.year,24),message:clean(body?.message,280),photo:body?.photo??null};
  if(!note.name||!note.message||(note.photo!==null&&!jpeg256(note.photo))){
   json(res,400,{error:'Cần tên, lời chúc và ảnh JPG 256 × 256 hợp lệ nếu có.'});return true;
  }
  await store.update(notes=>[...notes,note].slice(-120));
  json(res,201,{note:summary(note)});
 }else res.writeHead(405,{Allow:'GET, POST'}).end();
 return true;
}
