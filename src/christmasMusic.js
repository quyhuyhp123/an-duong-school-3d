import {useEffect,useRef,useState} from 'react';
import track from '../music/Merry_christmas.mp3?url';
const PREF='school-christmas-music-off';

export function useChristmasMusic({treeVisible,albumOpen,djPlaying}){
 const player=useRef(null);
 const [audible,setAudible]=useState(false);
 const [started,setStarted]=useState(false);
 const [muted,setMuted]=useState(()=>{try{return localStorage.getItem(PREF)==='1';}catch{return false;}});
 useEffect(()=>{
  if(!treeVisible)return;
  const audio=new Audio(track);
  audio.loop=true;
  audio.preload='none';
  player.current=audio;
  const sync=()=>setAudible(!audio.paused&&!audio.muted&&audio.readyState>=2&&!audio.error);
  for(const event of ['playing','pause','error','volumechange'])audio.addEventListener(event,sync);
  return ()=>{
   for(const event of ['playing','pause','error','volumechange'])audio.removeEventListener(event,sync);
   setAudible(false);
   player.current=null;
   audio.pause();
   audio.removeAttribute('src');
   audio.load();
  };
 },[treeVisible]);
 useEffect(()=>{
  const audio=player.current;
  if(!audio)return;
  if(!started||albumOpen||muted){audio.pause();return;}
  audio.volume=djPlaying?.08:.38;
  const play=()=>{if(audio.paused)audio.play().catch(()=>{});};
  // Some browsers require a click or key press before music may start.
  window.addEventListener('click',play);
  window.addEventListener('keydown',play);
  play();
  return ()=>{
   window.removeEventListener('click',play);
   window.removeEventListener('keydown',play);
  };
 },[treeVisible,albumOpen,djPlaying,muted,started]);
 function toggle(){
  const audio=player.current;
  if(!audio)return;
  const next=started&&!audible&&!muted?false:!muted;
  setMuted(next);
  try{localStorage.setItem(PREF,next?'1':'0');}catch{}
  if(next)audio.pause();
  else if(started&&!albumOpen)audio.play().catch(()=>{setAudible(false);});
 }
 return {muted,toggle,startOnMove:()=>setStarted(true)};
}
