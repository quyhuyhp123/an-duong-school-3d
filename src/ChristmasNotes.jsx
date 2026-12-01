import React,{useEffect,useState} from 'react';
import {Html} from '@react-three/drei';
import {serverUrl} from './serverUrl';
import {CAMPFIRE_POS} from './live';

const endpoint='/api/christmas-wishes';
const identity=n=>[n.name,n.cls,n.year].filter(Boolean).join(' · ');
const stockings=[
 ['#bd2441','#741632','#f2be56'],['#238361','#134634','#f19492'],
 ['#347dad','#254d83','#f7c45c'],['#a54d92','#68356d','#a0e2d1'],
 ['#da6c32','#8a402f','#fff0a9'],['#247d88','#194c62','#ffd1db'],
];

function Stocking({id}){
 let hash=2166136261;
 for(const char of id)hash=Math.imul(hash^char.charCodeAt(0),16777619);
 const [cloth,trim,accent]=stockings[(hash>>>0)%stockings.length];
 return <svg viewBox="0 0 72 94" aria-hidden="true">
  <path d="M48 19c0-16 14-17 14-7 0 6-5 9-9 10" fill="none" stroke={accent} strokeWidth="3"/>
  <path d="M27 22h30l-1 40c0 8-7 16-17 20l-13 5C12 92 3 80 9 70c4-6 14-7 17-12z" fill={cloth} stroke={trim} strokeWidth="2.2" strokeLinejoin="round"/>
  <path d="M55 53c-9 0-17 6-17 13 0 5 4 9 8 11 6-4 10-10 10-16zM12 67c9-3 18 5 18 18l-4 2C12 92 3 80 9 70z" fill={trim}/>
  <path d="M27 46h29M27 50h29M14 76l11-4M16 81l12-5" stroke={accent} strokeWidth="2" opacity=".9"/>
  <path d="M40 33v10m-5-5h10m-8-3 6 6m0-6-6 6" stroke="#fff8e5" strokeWidth="1.4" strokeLinecap="round"/>
  <rect x="24" y="16" width="36" height="14" rx="4" fill="#fff8e9" stroke="#e8d5b7"/>
  <path d="M28 25h28" stroke="#e9dbc5" strokeWidth="1.5" strokeDasharray="2 2"/>
 </svg>;
}

async function resizePhoto(file){
 if(!file.type.startsWith('image/')||file.size>12*1024*1024)throw new Error('Chọn một ảnh tối đa 12 MB.');
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();
  image.src=url;
  await image.decode();
  const size=Math.min(image.naturalWidth,image.naturalHeight);
  if(!size)throw new Error('Ảnh không hợp lệ.');
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);
  ctx.drawImage(image,(image.naturalWidth-size)/2,(image.naturalHeight-size)/2,size,size,0,0,256,256);
  for(const quality of [.78,.62,.45]){
   const jpg=canvas.toDataURL('image/jpeg',quality).split(',')[1];
   if(jpg.length<=68000)return jpg;
  }
  throw new Error('Ảnh quá lớn sau khi nén.');
 }finally{URL.revokeObjectURL(url);}
}

export function useChristmasNotes(near){
 const [notes,setNotes]=useState([]);
 useEffect(()=>{
  if(!near)return;
  let active=true;
  const refresh=async()=>{
   try{
    const res=await fetch(serverUrl(endpoint));
    if(res.ok&&active){const {notes}=await res.json();if(active)setNotes(notes);}
   }catch{}
  };
  refresh();
  const timer=setInterval(refresh,15000);
  return()=>{active=false;clearInterval(timer);};
 },[near]);
 return [notes,setNotes];
}

export function ChristmasTreeNotes({notes,onRead}){
 return <group position={CAMPFIRE_POS}>{notes.slice(0,24).map((note,i)=>{
  const row=Math.floor(i/8),angle=(i%8)*Math.PI/4+row*.31;
  const radius=3.52-row*.46;
  return <Html key={note.id} position={[radius*Math.sin(angle),1.48+row*1.02,radius*Math.cos(angle)]} center distanceFactor={4}>
   <button type="button" className="christmas-note-pin" onClick={()=>onRead(note)} title={identity(note)} aria-label={`Mở lời chúc của ${identity(note)}`}>
    <Stocking id={note.id}/>
    <span>{note.name}<small>{[note.cls,note.year].filter(Boolean).join(' · ')}</small></span>
   </button>
  </Html>;
 })}</group>;
}

export function ChristmasNoteDialog({view,notes,profile,onRead,onCompose,onClose,onSaved}){
 const [message,setMessage]=useState(''),[file,setFile]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[photoFailed,setPhotoFailed]=useState(false);
 const [name,setName]=useState(profile?.name??''),[cls,setCls]=useState(profile?.cls??''),[year,setYear]=useState(profile?.year??'');
 async function submit(e){
  e.preventDefault();
  if(busy)return;
  setError('');setBusy(true);
  try{
   const photo=file?await resizePhoto(file):null;
   const res=await fetch(serverUrl(endpoint),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,cls,year,message,photo})});
   const data=await res.json();
   if(!res.ok)throw new Error(data.error||'Không gửi được lời chúc.');
   onSaved(data.note);
  }catch(err){setError(err.message||'Không gửi được lời chúc.');}
  finally{setBusy(false);}
 }
 return <div className="modal" role="dialog" aria-modal="true" aria-label="Lời chúc Giáng sinh" onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose();}}>
  <section className="christmas-note-dialog">
   <button type="button" className="close" onClick={onClose} disabled={busy} aria-label="Đóng">×</button>
   <h2>{view==='compose'?'Viết lời chúc Giáng sinh':view==='list'?'Lời chúc trên cây thông':'Lời chúc Giáng sinh'}</h2>
   {view==='compose'?<form className="greet-form" onSubmit={submit}>
    <label>Tên<input required maxLength={40} value={name} onChange={e=>setName(e.target.value)}/></label>
    <div className="christmas-note-fields">
     <label>Lớp<input maxLength={12} value={cls} onChange={e=>setCls(e.target.value)}/></label>
     <label>Niên khóa<input maxLength={24} value={year} onChange={e=>setYear(e.target.value)}/></label>
    </div>
    <label>Lời chúc<textarea required maxLength={280} rows={3} value={message} onChange={e=>setMessage(e.target.value)}/></label>
    <label>Đính kèm 1 ảnh (tùy chọn)<input type="file" accept="image/*" onChange={e=>setFile(e.target.files[0]??null)}/></label>
    {error&&<p role="alert">{error}</p>}
    <button disabled={busy||!message.trim()||!name.trim()}>{busy?'Đang gửi…':'Treo lời chúc lên cây'}</button>
   </form>:view==='list'?<div className="christmas-note-list">
    {notes.length===0&&<p>Chưa có lời chúc nào.</p>}
    {notes.map(n=><button key={n.id} onClick={()=>onRead(n)}>{identity(n)}</button>)}
    <button onClick={onCompose}>Viết lời chúc</button>
   </div>:<>
    <strong>{identity(view)}</strong>
    <p className="christmas-note-message">{view.message}</p>
    {view.hasPhoto&&(photoFailed?<p>Không tải được ảnh.</p>:<img width="256" height="256" src={serverUrl(endpoint+'/'+view.id+'/photo')} alt="Ảnh đính kèm lời chúc" onError={()=>setPhotoFailed(true)}/>)}
   </>}
  </section>
 </div>;
}
