'use client';
import React,{useState,useEffect,useRef} from 'react';
import {Flame,House,Music2,Settings2,Wifi,Bluetooth,Power,ArrowRight,Play,Pause,Upload,Download,Plus,Trash2,Check,ChevronRight,Sun,Sparkles,RotateCcw,MoveHorizontal} from 'lucide-react';
import ConnectionPanel from './ConnectionPanel';
import RemotePanel from './RemotePanel';
import {savePlaylist,loadPlaylist,loadAudio} from './audio-store';
import {fairy} from './fairy-ble';
import {powerPacket,colorPacket} from './fairy-protocol';
import {onsetBand} from './effects';
import {showStyles,getShowStyle,playlistCue,rooflineColor} from './playlist-show';
import {analyze,Beat,logicalIndex,pointsOnPath,warmthRGB} from './show';
import {designPresets,designColor,validDesignPalettes} from './designs';
const initialNodes=[[97.5,39],[84.5,26],[68.5,35.5],[46,36.5],[32,28.5],[20,37.5],[3,39]];
const palettes=[{name:'Christmas past',sub:'That old-fashioned glow',color:'#ffd58a'},{name:'Candlelight',sub:'Soft, golden & quiet',color:'#ffb95b'},{name:'Winter white',sub:'A fresh snowfall',color:'#fff1d6'},{name:'Holly & berry',sub:'A Christmas classic',color:'#b83c32'}];
type Track = {id: string; file: File; effect: string; duration: number; beats: Beat[]; bands: number[]; leftBands?:number[]; rightBands?:number[]; energy: number[]; bpm: number | null};
export default function Studio(){
 const [tab,setTab]=useState(location.hash==='#show'?'Music':location.hash==='#colors'?'Lights':location.hash==='#design'?'Layout':new URLSearchParams(location.search).get('remote')==='1'?'Remote':'Home'),[power,setPower]=useState(true),[color,setColor]=useState('#ffd58a'),[brightness,setBrightness]=useState(72),[kelvin,setKelvin]=useState(2400),[count,setCount]=useState(50),[start,setStart]=useState(0),[center,setCenter]=useState(25),[reverse,setReverse]=useState(false),[photo,setPhoto]=useState('front'),[nodes,setNodes]=useState(initialNodes),[editing,setEditing]=useState(false),[selected,setSelected]=useState<number[]>([]),[bulbs,setBulbs]=useState<Record<number,string>>({}),[preset,setPreset]=useState('Christmas past'),[toast,setToast]=useState(''),[ready,setReady]=useState(false),[devicePatternActive,setDevicePatternActive]=useState(false);
 const [localPhoto,setLocalPhoto]=useState('');
 const isRemote=new URLSearchParams(location.search).get('remote')==='1';
 const [theme,setTheme]=useState<'light'|'dark'>(()=>(localStorage.getItem('cross-lights-theme') as 'light'|'dark')||'light');
 useEffect(()=>{const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute('content',theme==='dark'?'#111a18':'#f5ecd7');},[theme]);
 const [designId,setDesignId]=useState('classic-trio'),[groupSize,setGroupSize]=useState(1),[designOffset,setDesignOffset]=useState(0),[designReverse,setDesignReverse]=useState(false);
 const [designPalettes,setDesignPalettes]=useState<Record<string,string[]>>({}),[uploading,setUploading]=useState(false),[uploadProgress,setUploadProgress]=useState(0),[uploadTotal,setUploadTotal]=useState(0);const uploadLock=useRef(false);
 const activeDesign=designPresets.find(preset=>preset.id===designId)??designPresets[0];
 const activeColors=designPalettes[activeDesign.id]??activeDesign.colors;
 function updateDesignColor(index:number,color:string){
   setDesignPalettes(previous=>({...previous,[activeDesign.id]:activeColors.map((value,i)=>i===index?color:value)}));
   setBulbs({});
 }
 function resetDesignColors(){
   setDesignPalettes(previous=>Object.fromEntries(Object.entries(previous).filter(([id])=>id!==activeDesign.id)));
   setBulbs({});
 }
 const wasVerified=useRef(false);
 const [live,setLive]=useState(false),[linkRevision,setLinkRevision]=useState(0);const desired=useRef<Uint8Array[]>([]),sent=useRef(''),sendPower=useRef<boolean|null>(null);
 useEffect(()=>fairy.subscribe(()=>setLinkRevision(n=>n+1)),[]);
 useEffect(()=>{if(!fairy.connected||!fairy.verified){setLive(false);sent.current='';sendPower.current=null;wasVerified.current=false;}else if(!wasVerified.current){wasVerified.current=true;if(!devicePatternActive)setLive(true);}},[linkRevision,devicePatternActive]);
 useEffect(()=>{if(fairy.verified&&fairy.bulbCount&&fairy.bulbCount!==count){changeCount(fairy.bulbCount);setToast(`Controller reports ${fairy.bulbCount} bulbs. Preview updated.`);}},[linkRevision]);
 const [hex,setHex]=useState(color); useEffect(()=>setHex(color.toUpperCase()),[color]);
 function commitHex(){const v='#'+hex.replace(/^#/,'');if(/^#[0-9a-f]{6}$/i.test(v)){apply(v);setPreset('Custom');}else{setHex(color.toUpperCase());setToast('Enter six HEX digits, such as FFD58A.');}}
 const [song,setSong]=useState(''),[duration,setDuration]=useState(0),[beats,setBeats]=useState<Beat[]>([]),[bpm,setBpm]=useState<number|null>(null),[playing,setPlaying]=useState(false),[time,setTime]=useState(0),[busy,setBusy]=useState(false), [effect,setEffect]=useState('classic');
 const [tracks,setTracks]=useState<Track[]>([]);
 const [activeTrack,setActiveTrack]=useState('');
 const [finished,setFinished]=useState(false);
 const [showBands,setShowBands]=useState<number[]>([]),[showLeftBands,setShowLeftBands]=useState<number[]>([]),[showRightBands,setShowRightBands]=useState<number[]>([]);
 const [showSpeed,setShowSpeed]=useState(1),[showDirection,setShowDirection]=useState<'forward'|'reverse'>('forward'),[showSections,setShowSections]=useState(8);
 const [starting,setStarting]=useState(false),[showLink,setShowLink]=useState<'idle'|'starting'|'live'|'paused'|'fallback'|'error'>('idle'),[showFrames,setShowFrames]=useState(0),[showPackets,setShowPackets]=useState(0);
 const startPending=useRef(false);
 const retryTrack=useRef('');
 const [previewTime,setPreviewTime]=useState<number|null>(null);
 const housePreview=useRef<HTMLDivElement>(null);
 const [playlistReady,setPlaylistReady]=useState(false);
 const audio=useRef<HTMLAudioElement|null>(null),objectURL=useRef(''),[connection,setConnection]=useState(''),drag=useRef<number|null>(null);
 useEffect(()=>{try{const s=JSON.parse(localStorage.getItem('cross-lights-v1')||'null');if(s){setColor(s.color);setBrightness(s.brightness);setCount(50);setStart(Math.min(49,Math.max(0,Number(s.start)||0)));setCenter(Math.min(49,Math.max(0,Number(s.center)||0)));setReverse(s.reverse);setNodes(s.nodes);setBulbs(Object.fromEntries(Object.entries(s.bulbs||{}).filter(([k])=>/^\\d+$/.test(k)&&Number(k)<50)));setKelvin(s.kelvin);setPreset(s.preset);setPower(s.power);setDevicePatternActive(!!s.devicePatternActive);setDesignId(typeof s.designId==='string'?s.designId:'classic-trio');setGroupSize(Math.max(1,Math.min(12,Number(s.groupSize)||1)));setDesignOffset(Math.max(0,Number(s.designOffset)||0));setDesignReverse(!!s.designReverse);setDesignPalettes(validDesignPalettes(s.designPalettes));setShowSpeed(Math.max(.5,Math.min(2.5,Number(s.showSpeed)||1)));setShowDirection(s.showDirection==='reverse'?'reverse':'forward');setShowSections(Math.max(4,Math.min(16,Number(s.showSections)||8)));}}catch{}setReady(true);return()=>{audio.current?.pause();if(objectURL.current)URL.revokeObjectURL(objectURL.current);};},[]);
 useEffect(()=>{if(ready)try{localStorage.setItem('cross-lights-v1',JSON.stringify({color,brightness,count,start,center,reverse,nodes,bulbs,kelvin,preset,power,designId,groupSize,designOffset,designReverse,designPalettes,showSpeed,showDirection,showSections,devicePatternActive}));}catch{setToast('Storage is full. Export your project to keep changes.');}},[ready,color,brightness,count,start,center,reverse,nodes,bulbs,kelvin,preset,power,designId,groupSize,designOffset,designReverse,designPalettes,showSpeed,showDirection,showSections,devicePatternActive]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),4500);return()=>clearTimeout(t);},[toast]);
 useEffect(()=>{if(!playing)return;let f:number;const tick=()=>{if(audio.current)setTime(audio.current.currentTime);f=requestAnimationFrame(tick);};f=requestAnimationFrame(tick);return()=>cancelAnimationFrame(f);},[playing]);
 useEffect(()=>{
   if(previewTime===null||playing||tab!=='Music')return;
   const began=performance.now();
   let animation:number;
   const tick=(now:number)=>{
     const elapsed=(now-began)/1000;
     if(elapsed>=4){setPreviewTime(null);return;}
     setPreviewTime(elapsed);
     animation=requestAnimationFrame(tick);
   };
   animation=requestAnimationFrame(tick);
   return()=>cancelAnimationFrame(animation);
 },[previewTime!==null,playing,tab]);
 function previewTrack(track:Track){
   void activateTrack(track);
   setPreviewTime(0);
   housePreview.current?.scrollIntoView({block:'nearest'});
 }
 function handleRemoteCommand(command:{type:string;value?:string|number|boolean}){
  switch(command.type){
   case 'power':switchToSolid();setPower(!!command.value);break;
   case 'color':if(typeof command.value==='string'&&/^#[0-9a-f]{6}$/i.test(command.value)){apply(command.value);setPreset('Custom');}break;
   case 'brightness':if(typeof command.value==='number'){switchToSolid();setBrightness(Math.max(0,Math.min(100,command.value)));}break;
   case 'design':if(typeof command.value==='string'){const d=designPresets.find(x=>x.id===command.value);if(d){setDesignId(d.id);setGroupSize(d.groupSize);setBulbs({});setSelected([]);setTab('Layout');}}break;
   case 'play':if(!playing)void play();break;
   case 'pause':if(playing){audio.current?.pause();setPlaying(false);}break;
   case 'stop':audio.current?.pause();if(audio.current)audio.current.currentTime=0;setPlaying(false);setTime(0);break;
  }
 }
 function switchToSolid(){audio.current?.pause();setPlaying(false);setShowLink('idle');setDevicePatternActive(false);sent.current='';sendPower.current=null;if(fairy.verified)setLive(true);}
 function apply(c:string){if(!selected.length)switchToSolid();setColor(c);if(selected.length)setBulbs(b=>({...b,...Object.fromEntries(selected.map(i=>[i,c]))}));else setBulbs({});}
 useEffect(()=>{
   loadPlaylist<Track>().then(saved=>{
     if (!saved) return loadAudio().then(file=>{if(file) return importAudio([file]);});
     setTracks(saved);
     if(saved.length)void activateTrack(saved[0]);
   }).catch(()=>{}).finally(()=>setPlaylistReady(true));
 },[]);
 function saveTracks(next:Track[]){
   setTracks(next);
   savePlaylist(next).catch(()=>setToast('The playlist is available now, but browser storage could not save it.'));
 }
 async function activateTrack(track:Track, autoplay=false){
   const player=audio.current ?? new Audio();
   player.pause();
   setPreviewTime(null);
   if(objectURL.current)URL.revokeObjectURL(objectURL.current);
   objectURL.current=URL.createObjectURL(track.file);
   player.src=objectURL.current;
   audio.current=player;
   setActiveTrack(track.id);setTime(0);setSong(track.file.name);setDuration(track.duration);
   setBeats(track.beats);setShowBands(track.bands??[]);setShowLeftBands(track.leftBands??track.bands??[]);setShowRightBands(track.rightBands??track.bands??[]);setBpm(track.bpm);setFinished(false);
   setEffect(track.effect);
   if(!autoplay){retryTrack.current='';setPlaying(false);return;}
   await startAudio(player,track);
 }
 async function startAudio(player:HTMLAudioElement,track:Track){
   if(startPending.current)return;
   startPending.current=true;setStarting(true);setToast('');
   try{
     await player.play();
     retryTrack.current='';fairy.resetDiy1LiveState();setShowFrames(0);setShowPackets(0);if(fairy.verified&&fairy.deviceModel.toUpperCase().includes('BMSL20')&&fairy.bulbCount===50){setDevicePatternActive(true);setLive(false);setShowLink('starting');}else{setDevicePatternActive(false);if(fairy.verified)setLive(true);setShowLink(fairy.verified?'fallback':'idle');}setPlaying(true);
   }catch(error){
     retryTrack.current=track.id;setPlaying(false);
     const reason=error instanceof Error?error.name:'';
     if(reason==='NotSupportedError'||player.error?.code===4){
       setToast('This browser can’t play '+track.file.name+'. Add a fresh copy of the MP3.');
     }else if(reason==='NotAllowedError'){
       setToast('The browser blocked audio for '+track.file.name+'. Tap Play again with this page open.');
     }else{
       setToast('Couldn’t start '+track.file.name+'. Try adding the MP3 again.');
     }
   }finally{startPending.current=false;setStarting(false);}
 }
 useEffect(()=>{
   const player=audio.current;
   if(!player)return;
   player.onended=()=>{
     const index=tracks.findIndex(track=>track.id===activeTrack);
     const next=index>=0?tracks[index+1]:undefined;
     if(next)void activateTrack(next,true);
     else {setPlaying(false);setFinished(true);}
   };
   return()=>{player.onended=null;};
 },[activeTrack,tracks]);
 async function importAudio(files:File[]){
   if(!files.length)return;
   setBusy(true);
   const added:Track[]=[], skipped:string[]=[];
   let ctx:AudioContext|undefined;
   try{
     ctx=new AudioContext();
     for(const file of files){
       try{
         if(file.size>60*1024*1024)throw Error('File exceeds 60 MB');
         const decoded=await ctx.decodeAudioData(await file.arrayBuffer());
         if(decoded.duration>900)throw Error('File exceeds 15 minutes');
         const mono=new Float32Array(decoded.length);
         for(let channel=0;channel<decoded.numberOfChannels;channel++){
           const samples=decoded.getChannelData(channel);
           for(let i=0;i<mono.length;i++)mono[i]+=samples[i]/decoded.numberOfChannels;
         }
         const result=analyze(mono,decoded.sampleRate);
         const left=decoded.getChannelData(0),right=decoded.numberOfChannels>1?decoded.getChannelData(1):left;
         added.push({id:crypto.randomUUID(),file,effect:showStyles[(tracks.length+added.length)%showStyles.length].id,duration:decoded.duration,
           beats:result.beats,bands:result.beats.map(beat=>onsetBand(mono,decoded.sampleRate,beat.time)),
           leftBands:result.beats.map(beat=>onsetBand(left,decoded.sampleRate,beat.time)),rightBands:result.beats.map(beat=>onsetBand(right,decoded.sampleRate,beat.time)),
           energy:result.energy,bpm:result.bpm});
       }catch{skipped.push(file.name);}
     }
     if(added.length){
       saveTracks([...tracks,...added]);
       if(!activeTrack)void activateTrack(added[0]);
     }
     if(skipped.length)setToast('Could not load: '+skipped.join(', ')+'. Try MP3, WAV or M4A under 60 MB and 15 minutes.');
   }catch{setToast('Audio analysis is unavailable in this browser.');}
   finally{setBusy(false);await ctx?.close().catch(()=>{});}
 }
 function moveTrack(index:number,delta:number){
   const next=[...tracks], target=index+delta;
   if(target<0||target>=next.length)return;
   [next[index],next[target]]=[next[target],next[index]];
   saveTracks(next);
 }
 function removeTrack(track:Track){
   const next=tracks.filter(item=>item.id!==track.id);
   saveTracks(next);
   if(track.id!==activeTrack)return;
   if(next.length){void activateTrack(next[0]);return;}
   audio.current?.pause();
   if(objectURL.current)URL.revokeObjectURL(objectURL.current);
   objectURL.current='';audio.current=null;
   setPlaying(false);setActiveTrack('');setSong('');setTime(0);setDuration(0);
   setBeats([]);setBpm(null);setFinished(false);
 }

 async function play(){
   if(startPending.current)return;
   setPreviewTime(null);
   if(playing){audio.current?.pause();setPlaying(false);return;}
   const player=audio.current;
   const active=tracks.find(track=>track.id===activeTrack);
   if(!tracks.length||!player)return;
   setSelected([]);setPower(true);
   const first=tracks[0];
   if(finished){
     if(active?.id!==first.id){await activateTrack(first,true);return;}
     player.currentTime=0;
     setFinished(false);
     setTime(0);
   }else if(player.currentTime===0&&active?.id!==first.id&&retryTrack.current!==active?.id){
     await activateTrack(first,true);
     return;
   }
   await startAudio(player,active??first);
 }
 function download(value:unknown,name:string){const u=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 const points=pointsOnPath(nodes,count);
 const showStyle=getShowStyle(effect);
 const frame=playlistCue(showStyle,beats,time,bpm,showBands,duration,showLeftBands,showRightBands,showSpeed,showDirection);
 const canStreamDiyShow=fairy.verified&&fairy.deviceModel.toUpperCase().includes('BMSL20')&&fairy.bulbCount===50&&count===50;
 const showPreview=playing||tab==='Music';
 const previewFrame=previewTime===null?frame:playlistCue(showStyle,beats,previewTime,bpm,showBands,duration,showLeftBands,showRightBands,showSpeed,showDirection);
 useEffect(()=>{
  if(!playing){
   if(showLink==='live'||showLink==='starting')setShowLink(finished?'idle':'paused');
   return;
  }
  if(!canStreamDiyShow){
   setDevicePatternActive(false);setShowLink(fairy.verified?'fallback':'idle');
   return;
  }
  let cancelled=false;
  setDevicePatternActive(true);setLive(false);setShowLink('starting');
  const pushFrame=async()=>{
   if(cancelled||fairy.busy||!audio.current)return;
   const showTime=audio.current.currentTime;
   const liveCue=playlistCue(showStyle,beats,showTime,bpm,showBands,duration,showLeftBands,showRightBands,showSpeed,showDirection);
   const colors=Array.from({length:50},(_,index)=>{
    const value=rooflineColor(showStyle,liveCue,index,50,{direction:showDirection,sections:showSections});
    if(value.toLowerCase()==='#101916')return '#000000';return '#'+[1,3,5].map(offset=>Math.round(parseInt(value.slice(offset,offset+2),16)*brightness/100).toString(16).padStart(2,'0')).join('');
   });
   try{
    const packets=await fairy.writeDiy1LiveFrame(colors,6);
    if(cancelled)return;
    setShowLink('live');
    if(packets){setShowFrames(value=>value+1);setShowPackets(value=>value+packets);}
   }catch(error){
    if(cancelled)return;
    setDevicePatternActive(false);setShowLink('error');setToast(error instanceof Error?error.message:'Live strand show stopped. Reconnect and retry.');
   }
  };
  void pushFrame();
  const timer=window.setInterval(()=>void pushFrame(),160);
  return()=>{cancelled=true;window.clearInterval(timer);};
 },[playing,finished,activeTrack,effect,bpm,beats,showBands,showLeftBands,showRightBands,duration,showSpeed,showDirection,showSections,count,linkRevision,brightness]);
 useEffect(()=>{if(!live||!fairy.verified||selected.length||devicePatternActive){desired.current=[];return;}const level=playing?Math.max(0,Math.min(100,Math.round(brightness*frame.level))):brightness;desired.current=power?[colorPacket(playing?frame.hex:color,level)]:[];},[live,linkRevision,color,brightness,power,playing,frame.hex,frame.level,selected.length,devicePatternActive]);
 useEffect(()=>{if(!live||devicePatternActive)return;const tick=setInterval(async()=>{if(uploadLock.current||fairy.busy||!fairy.verified||selected.length||devicePatternActive)return;if(sendPower.current!==power){if(await fairy.send(powerPacket(power)))sendPower.current=power;return;}if(!power)return;const packet=desired.current[0];if(!packet)return;const key=Array.from(packet).join(',');if(sent.current!==key&&await fairy.send(packet))sent.current=key;},playing?260:300);return()=>clearInterval(tick);},[live,power,tab,selected.length,playing,uploading,devicePatternActive]);
 const minutes=(v:number)=>`${Math.floor(v/60)}:${String(Math.floor(v%60)).padStart(2,'0')}`;
 function bulbColor(i:number){if(showPreview)return rooflineColor(showStyle,previewFrame,i,count,{direction:showDirection,sections:showSections});if(!power)return '#6b7564';return bulbs[i]||(tab==='Layout'?designColor(i,{...activeDesign,colors:activeColors,groupSize},count,designOffset,designReverse):color);}
 function changeCount(n:number){n=Math.max(2,Math.min(500,Math.trunc(n)||50));setCount(n);setStart(s=>Math.min(s,n-1));setCenter(s=>Math.min(s,n-1));setSelected([]);setBulbs(b=>Object.fromEntries(Object.entries(b).filter(([k])=>+k<n)));}
 async function uploadDesign(){
  if(uploading||uploadLock.current)return;
  if(!fairy.verified||!fairy.bulbCount){setToast('Identify the controller first so Cross Lights can confirm the bulb count.');return;}
  if(!fairy.deviceModel.toUpperCase().includes('BMSL20')||fairy.bulbCount!==50){setToast('DIY1 transfer is enabled only for the identified 50-bulb BMSL20.');return;}
  if(fairy.bulbCount!==count){setToast(`Controller reports ${fairy.bulbCount} bulbs. Reconnect or update the preview count before uploading.`);return;}
  if(playing){setToast('Pause the light show before writing a saved design.');return;}
  const colors=Array.from({length:50},(_,i)=>bulbs[i]??designColor(i,{...activeDesign,colors:activeColors,groupSize},50,designOffset,designReverse));
  uploadLock.current=true;setUploading(true);setUploadProgress(0);setUploadTotal(1);setLive(false);sent.current='';sendPower.current=null;setToast('Writing the multicolor design to Hello Fairy DIY1…');
  try{
   let waited=0;while(fairy.busy&&waited<2000){await new Promise(resolve=>setTimeout(resolve,25));waited+=25;}
   if(fairy.busy)throw Error('A Bluetooth write is still in progress. Retry after it finishes.');
   const sections=await fairy.writeDiy1Pattern(colors,1);
   if(!fairy.verified)throw Error('The controller disconnected after the transfer. Check the strand before retrying.');
   const powered=await fairy.send(powerPacket(true));setDevicePatternActive(true);setPower(true);setUploadProgress(1);setToast(`Wrote ${colors.length} bulbs in ${sections} color sections to DIY1 slot 1.${powered?'':' Power-on did not complete.'} Check the strand to confirm the pattern.`);
  }catch(error){setDevicePatternActive(false);setToast(error instanceof Error?error.message:'DIY1 transfer failed. Reconnect and retry.');}
  finally{uploadLock.current=false;setUploading(false);}
 }
 function mapSvg(){return <svg className="bulb-map" preserveAspectRatio="none" viewBox="0 0 100 75" onPointerMove={e=>{if(drag.current===null)return;const box=e.currentTarget.getBoundingClientRect();const x=Math.max(0,Math.min(100,(e.clientX-box.left)/box.width*100)),y=Math.max(0,Math.min(75,(e.clientY-box.top)/box.height*75));setNodes(v=>v.map((p,i)=>i===drag.current?[x,y]:p));}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}><polyline points={nodes.map(p=>p.join(',')).join(' ')} fill="none" stroke="#eacc8b" strokeWidth=".24"/>{points.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r={selected.includes(i)?.8:.44} fill={bulbColor(i)} opacity={showPreview?(showStyle.motion==='glow'?Math.max(.25,previewFrame.level):1):power?brightness/100:.5} stroke={selected.includes(i)?'white':'none'} strokeWidth=".2" style={{filter:(showPreview||power)&&bulbColor(i)!=='#101916'?'drop-shadow(0 0 .6px #ffbc55)':'none',cursor:'pointer'}} onClick={()=>{if(showPreview)return;setSelected(v=>v.includes(i)?v.filter(n=>n!==i):[...v,i]);setToast(`Bulb ${i+1} ${selected.includes(i)?'deselected':'selected'}`);}}><title>Bulb {i+1}</title></circle>)}{editing&&nodes.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r="1.3" fill="#b6372e" stroke="#fff0cb" strokeWidth=".3" onPointerDown={e=>{drag.current=i;e.currentTarget.setPointerCapture(e.pointerId);e.stopPropagation();}}/> )}</svg>}

 const scene=<div className="scene" ref={housePreview}><img src={'./snowy-house.webp'} alt="Snowy illustration of your house from the corner, with trees removed and an editable light strand"/>{mapSvg()}<span className="stamp">{showLink==='live'||showLink==='starting'||showLink==='paused'?'DIY1 · LIVE SHOW':devicePatternActive?'DIY1 · STORED':live&&fairy.verified&&!selected.length?'CONNECTED · WHOLE STRAND':'PREVIEW'}</span><span className="strand-label end">{count} · END</span><span className="strand-label start">1 · START</span><div className="scene-caption"><span>Roofline</span><span>{count} bulbs · right → left</span></div></div>;
 const positionControls=<><label>Start · {start+1}<input type="range" min="0" max={count-1} value={start} onChange={e=>setStart(+e.target.value)}/></label><label>Center · {center+1}<input type="range" min="0" max={count-1} value={center} onChange={e=>setCenter(+e.target.value)}/></label><button onClick={()=>setReverse(!reverse)}>{reverse?'← Reverse':'Forward →'}</button></>;
 return <div className={'page '+(theme==='dark'?'theme-dark':'theme-light')}><header><div><span className="masthead-small">YOUR CHRISTMAS LIGHTS</span><button className="wordmark" onClick={()=>setTab('Home')} aria-label="Cross Lights home"><span>Cross</span><b>LIGHTS</b></button></div><div className="header-actions"><button className="theme-toggle" aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'} onClick={()=>setTheme(v=>{const n=v==='dark'?'light':'dark';localStorage.setItem('cross-lights-theme',n);return n;})}>{theme==='dark'?'Light':'Dark'}</button><button className="connect-icon" aria-label="Open connection controls" onClick={()=>setTab('Connect')}><Bluetooth size={21}/></button></div></header>
 <nav aria-label="Main">{(isRemote?[]:['Home','Music','Lights','Layout','Connect','Remote']).map(n=><button key={n} aria-current={tab===n?'page':undefined} onClick={()=>setTab(n)}>{React.createElement(({Home:House,Lights:Sun,Music:Music2,Layout:Sparkles,Connect:Bluetooth,Remote:Wifi} as any)[n],{size:21})}<span>{{Home:'Home',Music:'Light Show',Lights:'Color Wheel',Layout:'Light Design',Connect:'Connect',Remote:'Remote'}[n]}</span></button>)}</nav>
 <main>{isRemote?<RemotePanel isRemote={true}/>:<><div className="connection-bar"><span className={fairy.verified?'connected-dot':''}>{fairy.verified?'Strand connected':'Not connected'}</span><span>{fairy.verified?'Controls send automatically':'Open Connect in Bluefy'}</span></div>
 {(tab==='Home'||tab==='Lights'||tab==='Layout'||tab==='Music')&&scene}
 {tab==='Home'&&<section className="home-tiles">{[{tab:'Music',name:'Light Show',sub:'Press play & let it glow',icon:Music2},{tab:'Lights',name:'Color Wheel',sub:'Every color. Every warm white.',icon:Sun},{tab:'Layout',name:'Light Design',sub:'Your 50-bulb roofline',icon:Sparkles},{tab:'Connect',name:'Connect',sub:fairy.verified?'Your strand is connected':'Bluefy & Bluetooth',icon:Bluetooth}].map(v=><button key={v.tab} onClick={()=>setTab(v.tab)}><v.icon size={30}/><strong>{v.name}</strong><small>{v.sub}</small></button>)}</section>}
 {tab==='Lights'&&<><section className="toolbar"><span>{selected.length?`${selected.length} bulbs selected`:'Whole strand'}</span><button className={power?'solid':''} onClick={()=>{switchToSolid();setSelected([]);setPower(!power);}}><Power size={20}/>{power?'On':'Off'}</button></section>
 <section className="palette">{palettes.map(p=><button key={p.name} aria-pressed={preset===p.name} onClick={()=>{setPreset(p.name);apply(p.color);setPower(true);}}><i style={{background:p.color}}/>{p.name}</button>)}</section>
 <section className="controls two color-controls"><label className="warmth-control"><span className="control-title"><Sun size={19}/> Warm whites</span><strong>{preset==='Custom warmth'?kelvin+' K':'Custom / preset'}</strong><input aria-label="Warmth" type="range" min="1000" max="4000" step="25" value={kelvin} onChange={e=>{setKelvin(+e.target.value);apply(warmthRGB(+e.target.value));setPreset('Custom warmth');}}/><div className="warm-labels"><span>Amber · 1000K</span><span>Soft white · 4000K</span></div><div className="warm-presets">{[1800,2200,2700,3000,4000].map(k=><button key={k} aria-pressed={preset==='Custom warmth'&&kelvin===k} onClick={()=>{setKelvin(k);apply(warmthRGB(k));setPreset('Custom warmth');}}>{k}</button>)}</div></label><label>Brightness <span>{brightness}%</span><input type="range" min="0" max="100" value={brightness} onChange={e=>{switchToSolid();setSelected([]);setBrightness(+e.target.value);}}/></label><label className="color-label"><span><Sparkles size={18}/> All colors</span><input aria-label="Custom color" type="color" value={color} onChange={e=>{apply(e.target.value);setPreset('Custom');}}/><div className="hex-field"><span>HEX</span><input aria-label="HEX color" value={hex} maxLength={7} spellCheck={false} onChange={e=>{setHex(e.target.value);const v='#'+e.target.value.replace(/^#/,'');if(/^#[0-9a-f]{6}$/i.test(v)){apply(v);setPreset('Custom');}}} onBlur={commitHex} onKeyDown={e=>{if(e.key==='Enter')commitHex();}}/></div></label><button onClick={()=>setSelected([])}>Select whole strand</button></section>
 <details><summary>Individual bulbs</summary><div className="bulb-grid">{Array.from({length:count},(_,i)=><button aria-label={`Select bulb ${i+1}`} aria-pressed={selected.includes(i)} key={i} onClick={()=>setSelected(v=>v.includes(i)?v.filter(j=>j!==i):[...v,i])}><i style={{background:bulbs[i]||color}}/>{i+1}</button>)}</div></details>
 <p className="note">* Approximate RGB warmth. Live mode sends whole-strand colors. Individual bulb layouts remain previews.</p></>}
 {tab==='Music'&&<section className="controls show-player">
 <div className="show-player-heading">
   <div><h2>Light Show</h2><p className="note">{playing?'Now playing':finished?'Playlist finished':song&&time>0?'Paused':'Ready to play'}{(playing||time>0)&&song?' · '+song.replace(/\.mp3$/i,''):''}</p></div>
   <span>{tracks.length} {tracks.length===1?'song':'songs'} · {minutes(tracks.reduce((total,track)=>total+track.duration,0))}</span>
 </div>
 <button className="solid show-play" disabled={!playlistReady||busy||starting||uploading||!tracks.length} onClick={play}>
   {playing?<Pause size={25}/>:<Play size={25}/>} {starting?'Starting music & strand show…':playing?(canStreamDiyShow?'Pause music & strand show':'Pause music'):finished?(canStreamDiyShow?'Play music on device & send show again':'Play music again'):time>0?(canStreamDiyShow?'Resume music & strand show':'Resume music'):(canStreamDiyShow?'Play music on device & send show to strand':'Play music on this device')}
 </button>
 {song&&<div className="show-progress"><progress aria-label="Current song progress" max={duration||1} value={Math.min(time,duration)}/><span>{minutes(time)} / {minutes(duration)}</span></div>}
 <p className="note" role="status">{showLink==='live'?`Music is playing on this device · per-bulb show live on the strand · ${showFrames} frames / ${showPackets} packets`:showLink==='starting'?'Music is playing · preparing the per-bulb strand show…':showLink==='paused'?'Music and strand movement paused. Resume to continue together.':showLink==='error'?'The music can continue, but the live strand transfer stopped. Reconnect before retrying.':showLink==='fallback'?'Music is playing with whole-strand color cues. Identify the 50-bulb BMSL20 for moving per-bulb output.':'Connect and identify the strand in Bluefy, then Play will run music here and send the moving show to the lights.'}</p><p className="note">Plug this device into your FM transmitter and keep Cross Lights open while the playlist runs. Live motion uses reserved DIY1 slot 6; your saved Light Design remains in slot 1.</p>
 <div className="toolbar"><h3>Playlist</h3><label className="file-button">{busy?'Reading songs…':'Add MP3 files'}<input type="file" accept=".mp3,audio/mpeg" multiple disabled={busy||starting||playing||!playlistReady} onChange={e=>{void importAudio(Array.from(e.target.files??[]));e.target.value='';}}/></label></div>
 {tracks.length===0&&<p className="note">Add your MP3s, choose a lighting style for each song, then press Play playlist.</p>}
 {tracks.length>0&&<ol className="show-queue" aria-label="Show playlist">{tracks.map((track,index)=>{
   const style=getShowStyle(track.effect);
   return <li key={track.id} className={track.id===activeTrack?'show-track-active':''}>
     <div className="show-track-name"><strong>{index+1}. {track.file.name.replace(/\.mp3$/i,'')}</strong><small>{minutes(track.duration)}{track.id===activeTrack&&playing?' · Playing':''}</small></div>
     <details className="show-style-picker">
       <summary>{style.name}</summary>
       <div className="show-style-options" role="group" aria-label={'Lighting styles for '+track.file.name}>
       {showStyles.map(option=><button type="button" key={option.id} aria-pressed={style.id===option.id} disabled={busy||starting||playing} onClick={()=>{
         const next={...track,effect:option.id};
         saveTracks(tracks.map(item=>item.id===track.id?next:item));
         previewTrack(next);
       }}>
         <span className="design-swatches" aria-hidden="true">{option.colors.map(hex=><i key={hex} style={{background:hex}}/>)}</span>
         <strong>{option.name}</strong><small>{option.description}</small>
       </button>)}
       </div>
     </details>
     <div className="show-track-actions">
       <button disabled={busy||starting||playing} aria-label={'Preview '+style.name+' for '+track.file.name} onClick={()=>previewTrack(track)}>Preview</button>
       <button disabled={busy||starting||playing||index===0} aria-label={'Move up '+track.file.name} onClick={()=>moveTrack(index,-1)}>↑</button>
       <button disabled={busy||starting||playing||index===tracks.length-1} aria-label={'Move down '+track.file.name} onClick={()=>moveTrack(index,1)}>↓</button>
       <button disabled={busy||starting||playing} aria-label={'Remove '+track.file.name} onClick={()=>removeTrack(track)}><Trash2 size={16}/></button>
     </div>
   </li>;
 })}</ol>}
 <div className="show-style"><div className="design-swatches" aria-label={showStyle.name+' colors'}>{showStyle.colors.map(hex=><i key={hex} style={{background:hex}}/>)}</div><strong>{showStyle.name}</strong><p className="note">{showStyle.description} The preview uses beat timing and left/right audio analysis. On the identified BMSL20, Play streams the moving per-bulb preview to DIY1 slot 6 while the music plays on this device.</p></div>
 <div className="show-tuning">
  <div className="toolbar"><h3>Performance controls</h3><span>Live preview responds to stereo audio</span></div>
  <div className="two">
   <label>Movement speed · {showSpeed.toFixed(1)}×<input type="range" min="0.5" max="2.5" step="0.1" value={showSpeed} onChange={e=>setShowSpeed(+e.target.value)}/></label>
   <label>Direction<select value={showDirection} onChange={e=>setShowDirection(e.target.value as 'forward'|'reverse')}><option value="forward">Forward</option><option value="reverse">Reverse</option></select></label>
   <label>Sections · {showSections}<input type="range" min="4" max="16" step="1" value={showSections} onChange={e=>setShowSections(+e.target.value)}/></label>
  </div>
  <p className="note">Stereo Split separates left/right channel energy in the preview. Bassline Drive, Stadium Wave and Fireworks Finale add layered movement, section changes and chorus builds. Moving show frames stream changed bulb ranges about six times per second. Bluetooth conditions determine the actual frame rate; Cross Lights skips a frame when the previous transfer is still busy.</p>
 </div>
 </section>}
 {tab==='Layout'&&<section className="controls"><div className="toolbar"><span className="layout-count"><House size={22}/> {count} bulbs</span><button className={editing?'solid':''} onClick={()=>setEditing(!editing)}>{editing?'Finish editing':'Move anchors'}</button></div><div className="two"><label>Strand direction<small>Bulb 1 right · bulb {count} left</small></label>{positionControls}<button onClick={()=>setNodes(initialNodes)}>Reset layout</button></div><section className="design-library"><div className="toolbar"><h2>Design presets</h2><span>{count}-bulb pattern preview</span></div><p className="note">Choose a sequence, then adjust its colors and bulbs per color.</p><div className="design-grid">{designPresets.map(d=><button key={d.id} className={designId===d.id?'design-selected':''} onClick={()=>{setDesignId(d.id);setGroupSize(d.groupSize);setBulbs({});setSelected([]);}}><span className="design-swatches">{(designPalettes[d.id]??d.colors).map((hex,i)=><i key={i} style={{background:hex}}/>)}</span><strong>{d.name}</strong><small>{d.description}</small></button>)}</div><div className="two" role="group" aria-label="Pattern colors">{activeColors.map((hex,index)=><label key={index}>Color {index+1}<input type="color" value={hex} onChange={event=>updateDesignColor(index,event.target.value)}/></label>)}<button disabled={!designPalettes[activeDesign.id]} onClick={resetDesignColors}>Reset preset colors</button></div><div className="two"><label>Bulbs per color <strong>{groupSize}</strong><input type="range" min="1" max="12" value={groupSize} onChange={e=>setGroupSize(+e.target.value)}/></label><label>Sequence offset <strong>{designOffset}</strong><input type="range" min="0" max="24" value={designOffset} onChange={e=>setDesignOffset(+e.target.value)}/></label></div><div className="actions"><button onClick={()=>setDesignReverse(v=>!v)}>{designReverse?'Normal direction':'Reverse pattern'}</button><button onClick={()=>{setBulbs({});setSelected([]);setToast('Design preview applied to the roofline.');}}>Apply to preview</button><button className="solid" onClick={()=>{if(!fairy.verified){setToast('Connect and identify the strand first.');return;}setDevicePatternActive(false);const solidColor=activeColors[0]??'#ffffff';setSelected([]);setPower(true);setColor(solidColor);setPreset(activeDesign.name);setLive(true);sent.current='';setToast('Set strand to solid '+activeDesign.name+' color.');}}>Set strand to solid color</button><button className="solid" disabled={!fairy.verified||!fairy.bulbCount||uploading||playing} onClick={()=>void uploadDesign()}><Upload size={16}/>{uploading?'Writing pattern…':'Write pattern to strand'}</button></div>{uploading&&<p className="note" role="status">Sending DIY1 RGB range packets · {uploadProgress}/{uploadTotal}. Keep Cross Lights open and Bluetooth connected.</p>}<p className="note">Writes the 50-bulb design to Hello Fairy DIY1 slot 1, replacing that slot's existing pattern. Light Show uses reserved DIY1 slot 6 for live movement, so this saved design remains separate.</p></section><p className="note">Back corner → bay windows → chimney → front.</p><details><summary>Layout notes</summary><p>Your strand has {count} LEDs, numbered right to left. Select bulbs to paint them in Lights. The snowy house is illustrated from your corner photo; obscured roof details are approximate. Static DIY designs transfer through slot 1. Animated Light Shows stream per-bulb movement through reserved slot 6 while the music plays on this device.</p></details></section>}
 {tab==='Remote'&&<RemotePanel isRemote={false} onCommand={handleRemoteCommand} snapshot={{power,color,brightness}}/>}
 {tab==='Connect'&&<><ConnectionPanel color={color} brightness={brightness}/><details><summary>Install on iPhone</summary><p>In Safari, open Share → Add to Home Screen. Cross Lights saves its studio for offline use after your first visit. Use Bluefy for live Bluetooth control; installing from Safari does not add Bluetooth support. Keep Bluefy visible and your phone awake during music shows. Audio and designs stay in this browser, separately from other browsers.</p></details></>}
 </>}</main><footer><button onClick={()=>download({schema:'christmas-glow-project/1',color,brightness,kelvin,count,start,center,reverse,nodes,bulbs,preset,power,designId,groupSize,designOffset,designReverse,designPalettes},'christmas-glow-project.json')}>Save settings</button><label className="restore">Restore<input type="file" accept=".json" onChange={async e=>{try{const f=e.target.files?.[0];if(!f)return;const v=JSON.parse(await f.text());if(!['christmas-glow-project/1','hearthlight-project/1'].includes(v.schema)||!Number.isInteger(v.count)||v.count<2||v.count>500||!/^#[0-9a-f]{6}$/i.test(v.color)||!Array.isArray(v.nodes)||v.nodes.length<2||v.nodes.some((p:any)=>!Array.isArray(p)||p.length!==2||p.some((n:any)=>typeof n!=='number'||!Number.isFinite(n))))throw Error();setColor(v.color);setBrightness(Math.max(0,Math.min(100,Number(v.brightness)||0)));changeCount(50);setStart(Math.max(0,Math.min(v.count-1,Number(v.start)||0)));setCenter(Math.max(0,Math.min(v.count-1,Number(v.center)||0)));setReverse(!!v.reverse);setNodes(v.nodes.map((p:number[])=>[Math.max(0,Math.min(100,p[0])),Math.max(0,Math.min(75,p[1]))]));setBulbs(Object.fromEntries(Object.entries(v.bulbs||{}).filter(([k,c])=>/^\d+$/.test(k)&&+k<v.count&&typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))) as Record<number,string>);setKelvin(Math.max(1000,Math.min(4000,Number(v.kelvin)||2400)));setPreset(typeof v.preset==='string'?v.preset:'Imported');setPower(!!v.power);if(typeof v.designId==='string'&&designPresets.some(preset=>preset.id===v.designId)){setDesignId(v.designId);setGroupSize(Math.max(1,Math.min(12,Math.trunc(Number(v.groupSize)||1))));setDesignOffset(Math.max(0,Math.min(24,Math.trunc(Number(v.designOffset)||0))));setDesignReverse(!!v.designReverse);setDesignPalettes(validDesignPalettes(v.designPalettes));}setToast('Settings restored.');}catch{setToast('Unable to read these settings.');}e.target.value='';}}/></label><span>CROSS LIGHTS</span></footer>{toast&&<div className="toast" role="status">{toast}</div>}</div>;
}
