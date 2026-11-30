'use client';
import React,{useState,useEffect,useRef} from 'react';
import {Flame,House,Music2,Settings2,Wifi,Bluetooth,Power,ArrowRight,Play,Pause,Upload,Download,Plus,Trash2,Check,ChevronRight,Sun,Sparkles,RotateCcw,MoveHorizontal} from 'lucide-react';
import ConnectionPanel from './ConnectionPanel';
import {savePlaylist,loadPlaylist,loadAudio} from './audio-store';
import {fairy} from './fairy-ble';
import {powerPacket,colorPacket} from './fairy-protocol';
import {liveEffects,spatialEffects,showFrame,pixelFrame,onsetBand} from './effects';
import {analyze,Beat,logicalIndex,pointsOnPath,warmthRGB} from './show';
import {designPresets,designColor,validDesignPalettes} from './designs';
const initialNodes=[[97.5,39],[84.5,26],[68.5,35.5],[46,36.5],[32,28.5],[20,37.5],[3,39]];
const palettes=[{name:'Christmas past',sub:'That old-fashioned glow',color:'#ffd58a'},{name:'Candlelight',sub:'Soft, golden & quiet',color:'#ffb95b'},{name:'Winter white',sub:'A fresh snowfall',color:'#fff1d6'},{name:'Holly & berry',sub:'A Christmas classic',color:'#b83c32'}];
type Track = {id: string; file: File; effect: string; duration: number; beats: Beat[]; bands: number[]; energy: number[]; bpm: number | null};
export default function Studio(){
 const [tab,setTab]=useState(location.hash==='#show'?'Music':location.hash==='#colors'?'Lights':location.hash==='#design'?'Layout':'Home'),[power,setPower]=useState(true),[color,setColor]=useState('#ffd58a'),[brightness,setBrightness]=useState(72),[kelvin,setKelvin]=useState(2400),[count,setCount]=useState(100),[start,setStart]=useState(0),[center,setCenter]=useState(50),[reverse,setReverse]=useState(false),[photo,setPhoto]=useState('front'),[nodes,setNodes]=useState(initialNodes),[editing,setEditing]=useState(false),[selected,setSelected]=useState<number[]>([]),[bulbs,setBulbs]=useState<Record<number,string>>({}),[preset,setPreset]=useState('Christmas past'),[toast,setToast]=useState(''),[ready,setReady]=useState(false);
 const [localPhoto,setLocalPhoto]=useState('');
 const [theme,setTheme]=useState<'light'|'dark'>(()=>(localStorage.getItem('cross-lights-theme') as 'light'|'dark')||'light');
 useEffect(()=>{const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute('content',theme==='dark'?'#111a18':'#f5ecd7');},[theme]);
 const [designId,setDesignId]=useState('classic-trio'),[groupSize,setGroupSize]=useState(1),[designOffset,setDesignOffset]=useState(0),[designReverse,setDesignReverse]=useState(false);
 const [designPalettes,setDesignPalettes]=useState<Record<string,string[]>>({});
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
 const wasVerified=useRef(false),demoStart=useRef(0);const [bands,setBands]=useState<number[]>([]);
 const [live,setLive]=useState(false),[linkRevision,setLinkRevision]=useState(0);const desired=useRef<Uint8Array[]>([]),sent=useRef(''),sendPower=useRef<boolean|null>(null);
 useEffect(()=>fairy.subscribe(()=>setLinkRevision(n=>n+1)),[]);
 useEffect(()=>{if(!fairy.connected||!fairy.verified){setLive(false);sent.current='';sendPower.current=null;wasVerified.current=false;}else if(!wasVerified.current){wasVerified.current=true;setLive(true);}},[linkRevision]);
 const [hex,setHex]=useState(color); useEffect(()=>setHex(color.toUpperCase()),[color]);
 function commitHex(){const v='#'+hex.replace(/^#/,'');if(/^#[0-9a-f]{6}$/i.test(v)){apply(v);setPreset('Custom');}else{setHex(color.toUpperCase());setToast('Enter six HEX digits, such as FFD58A.');}}
 const [song,setSong]=useState(''),[duration,setDuration]=useState(0),[beats,setBeats]=useState<Beat[]>([]),[energy,setEnergy]=useState<number[]>([]),[bpm,setBpm]=useState<number|null>(null),[playing,setPlaying]=useState(false),[time,setTime]=useState(0),[busy,setBusy]=useState(false),[effect,setEffect]=useState('Golden pulse'),[sensitivity,setSensitivity]=useState(65);
 const [tracks,setTracks]=useState<Track[]>([]);
 const [activeTrack,setActiveTrack]=useState('');
 const [playlistReady,setPlaylistReady]=useState(false);
 const audio=useRef<HTMLAudioElement|null>(null),objectURL=useRef(''),[connection,setConnection]=useState(''),drag=useRef<number|null>(null);
 useEffect(()=>{try{const s=JSON.parse(localStorage.getItem('cross-lights-v1')||'null');if(s){setColor(s.color);setBrightness(s.brightness);setCount(100);setStart(s.start);setCenter(s.center);setReverse(s.reverse);setNodes(s.nodes);setBulbs(s.bulbs);setKelvin(s.kelvin);setPreset(s.preset);setPower(s.power);setDesignId(typeof s.designId==='string'?s.designId:'classic-trio');setGroupSize(Math.max(1,Math.min(12,Number(s.groupSize)||1)));setDesignOffset(Math.max(0,Number(s.designOffset)||0));setDesignReverse(!!s.designReverse);setDesignPalettes(validDesignPalettes(s.designPalettes));}}catch{}setReady(true);return()=>{audio.current?.pause();if(objectURL.current)URL.revokeObjectURL(objectURL.current);};},[]);
 useEffect(()=>{if(ready)try{localStorage.setItem('cross-lights-v1',JSON.stringify({color,brightness,count,start,center,reverse,nodes,bulbs,kelvin,preset,power,designId,groupSize,designOffset,designReverse,designPalettes}));}catch{setToast('Storage is full. Export your project to keep changes.');}},[ready,color,brightness,count,start,center,reverse,nodes,bulbs,kelvin,preset,power,designId,groupSize,designOffset,designReverse,designPalettes]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),4500);return()=>clearTimeout(t);},[toast]);
 useEffect(()=>{let f:number;const tick=()=>{if(playing)setTime(audio.current?audio.current.currentTime:(performance.now()-demoStart.current)/1000);f=requestAnimationFrame(tick);};f=requestAnimationFrame(tick);return()=>cancelAnimationFrame(f);},[playing]);
 function apply(c:string){if(fairy.verified)setLive(true);setColor(c);if(selected.length)setBulbs(b=>({...b,...Object.fromEntries(selected.map(i=>[i,c]))}));else setBulbs({});}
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
   if(objectURL.current)URL.revokeObjectURL(objectURL.current);
   objectURL.current=URL.createObjectURL(track.file);
   player.src=objectURL.current;
   audio.current=player;
   setActiveTrack(track.id);setTime(0);setSong(track.file.name);setDuration(track.duration);
   setBeats(track.beats);setBands(track.bands);setEnergy(track.energy);setBpm(track.bpm);
   setEffect(track.effect);
   if(!autoplay){setPlaying(false);return;}
   try{await player.play();setPlaying(true);}
   catch{setPlaying(false);setToast('Tap Play show to continue with the next song.');}
 }
 useEffect(()=>{
   const player=audio.current;
   if(!player)return;
   player.onended=()=>{
     const index=tracks.findIndex(track=>track.id===activeTrack);
     const next=index>=0?tracks[index+1]:undefined;
     if(next)void activateTrack(next,true);
     else setPlaying(false);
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
         added.push({id:crypto.randomUUID(),file,effect:'Roofline sweep',duration:decoded.duration,
           beats:result.beats,bands:result.beats.map(beat=>onsetBand(mono,decoded.sampleRate,beat.time)),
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
   setBeats([]);setBands([]);setEnergy([]);setBpm(null);
 }
 function changeEffect(value:string){
   setEffect(value);
   if(activeTrack)saveTracks(tracks.map(track=>track.id===activeTrack?{...track,effect:value}:track));
 }
 async function play(){if(playing){audio.current?.pause();setPlaying(false);return;}setSelected([]);setPower(true);if(fairy.verified)setLive(true);try{if(audio.current){if(audio.current.currentTime>=audio.current.duration)audio.current.currentTime=0;await audio.current.play();}else demoStart.current=performance.now()-time*1000;setPlaying(true);}catch{setToast('Tap Play again to allow audio.');}}
 function download(value:unknown,name:string){const u=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 const points=pointsOnPath(nodes,count);const beat=beats.filter(b=>b.strength>1-sensitivity/100).reduce<Beat|null>((p,b)=>b.time<=time?b:p,null);const pulse=beat?Math.max(0,1-(time-beat.time)*3):playing?Math.max(0,1-(time%.5)*3):0;
 const accent=beat?beats.indexOf(beat):Math.floor(time*2),band=bands[Math.max(0,accent)]??accent%3;const spatial=spatialEffects.includes(effect);const frame=showFrame(effect,time,pulse,band,Math.max(0,accent),color);
 useEffect(()=>{if(!live||!fairy.verified||selected.length){desired.current=[];return;}const level=playing?Math.round(brightness*frame.level):brightness;desired.current=power?[colorPacket(playing?frame.hex:color,level)]:[];},[live,linkRevision,color,brightness,power,playing,time,pulse,selected.length,tab,effect]);
 useEffect(()=>{if(!live)return;const tick=setInterval(async()=>{if(fairy.busy||!fairy.verified||selected.length)return;if(sendPower.current!==power){if(await fairy.send(powerPacket(power)))sendPower.current=power;return;}if(!power)return;const packet=desired.current[0];if(!packet)return;const key=Array.from(packet).join(',');if(sent.current!==key&&await fairy.send(packet))sent.current=key;},200);return()=>clearInterval(tick);},[live,power,tab,selected.length]);
 const minutes=(v:number)=>`${Math.floor(v/60)}:${String(Math.floor(v%60)).padStart(2,'0')}`;
 function bulbColor(i:number){if(!power)return '#6b7564';if(playing)return spatial?pixelFrame(effect,i,count,time,pulse,band,start,center,reverse,color):frame.hex;return bulbs[i]||(tab==='Layout'?designColor(i,{...activeDesign,colors:activeColors,groupSize},count,designOffset,designReverse):color);}
 function changeCount(n:number){n=100;setCount(n);setStart(s=>Math.min(s,n-1));setCenter(s=>Math.min(s,n-1));setSelected([]);setBulbs(b=>Object.fromEntries(Object.entries(b).filter(([k])=>+k<n)));}
 function mapSvg(){return <svg className="bulb-map" preserveAspectRatio="none" viewBox="0 0 100 75" onPointerMove={e=>{if(drag.current===null)return;const box=e.currentTarget.getBoundingClientRect();const x=Math.max(0,Math.min(100,(e.clientX-box.left)/box.width*100)),y=Math.max(0,Math.min(75,(e.clientY-box.top)/box.height*75));setNodes(v=>v.map((p,i)=>i===drag.current?[x,y]:p));}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}><polyline points={nodes.map(p=>p.join(',')).join(' ')} fill="none" stroke="#eacc8b" strokeWidth=".24"/>{points.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r={selected.includes(i)?.8:.44} fill={bulbColor(i)} opacity={power?brightness/100*(playing&&!spatial?frame.level:1):.5} stroke={selected.includes(i)?'white':'none'} strokeWidth=".2" style={{filter:power&&(!playing||bulbColor(i)!=='#101916')?'drop-shadow(0 0 .6px #ffbc55)':'none',cursor:'pointer'}} onClick={()=>{if(playing)return;setSelected(v=>v.includes(i)?v.filter(n=>n!==i):[...v,i]);setToast(`Bulb ${i+1} ${selected.includes(i)?'deselected':'selected'}`);}}><title>Bulb {i+1}</title></circle>)}{editing&&nodes.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r="1.3" fill="#b6372e" stroke="#fff0cb" strokeWidth=".3" onPointerDown={e=>{drag.current=i;e.currentTarget.setPointerCapture(e.pointerId);e.stopPropagation();}}/> )}</svg>}

 const scene=<div className="scene"><img src={'./snowy-house.webp'} alt="Snowy illustration of your house from the corner, with trees removed and an editable light strand"/>{mapSvg()}<span className="stamp">{live&&fairy.verified&&!selected.length?'CONNECTED · WHOLE STRAND':'PREVIEW'}</span><span className="strand-label end">100 · END</span><span className="strand-label start">1 · START</span><div className="scene-caption"><span>Roofline</span><span>100 bulbs · right → left</span></div></div>;
 const positionControls=<><label>Start · {start+1}<input type="range" min="0" max={count-1} value={start} onChange={e=>setStart(+e.target.value)}/></label><label>Center · {center+1}<input type="range" min="0" max={count-1} value={center} onChange={e=>setCenter(+e.target.value)}/></label><button onClick={()=>setReverse(!reverse)}>{reverse?'← Reverse':'Forward →'}</button></>;
 return <div className={'page '+(theme==='dark'?'theme-dark':'theme-light')}><header><div><span className="masthead-small">YOUR CHRISTMAS LIGHTS</span><button className="wordmark" onClick={()=>setTab('Home')} aria-label="Cross Lights home"><span>Cross</span><b>LIGHTS</b></button></div><div className="header-actions"><button className="theme-toggle" aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'} onClick={()=>setTheme(v=>{const n=v==='dark'?'light':'dark';localStorage.setItem('cross-lights-theme',n);return n;})}>{theme==='dark'?'Light':'Dark'}</button><button className="connect-icon" aria-label="Open connection controls" onClick={()=>setTab('Connect')}><Bluetooth size={21}/></button></div></header>
 <nav aria-label="Main">{['Home','Music','Lights','Layout','Connect'].map(n=><button key={n} aria-current={tab===n?'page':undefined} onClick={()=>setTab(n)}>{React.createElement(({Home:House,Lights:Sun,Music:Music2,Layout:Sparkles,Connect:Bluetooth} as any)[n],{size:21})}<span>{{Home:'Home',Music:'Light Show',Lights:'Color Wheel',Layout:'Light Design',Connect:'Connect'}[n]}</span></button>)}</nav>
 <main><div className="connection-bar"><span className={fairy.verified?'connected-dot':''}>{fairy.verified?'Strand connected':'Not connected'}</span><span>{fairy.verified?'Controls send automatically':'Open Connect in Bluefy'}</span></div>
 {(tab==='Home'||tab==='Lights'||tab==='Layout'||tab==='Music')&&scene}
 {tab==='Home'&&<section className="home-tiles">{[{tab:'Music',name:'Light Show',sub:'Press play & let it glow',icon:Music2},{tab:'Lights',name:'Color Wheel',sub:'Every color. Every warm white.',icon:Sun},{tab:'Layout',name:'Light Design',sub:'Your 100-bulb roofline',icon:Sparkles},{tab:'Connect',name:'Connect',sub:fairy.verified?'Your strand is connected':'Bluefy & Bluetooth',icon:Bluetooth}].map(v=><button key={v.tab} onClick={()=>setTab(v.tab)}><v.icon size={30}/><strong>{v.name}</strong><small>{v.sub}</small></button>)}</section>}
 {tab==='Lights'&&<><section className="toolbar"><span>{selected.length?`${selected.length} bulbs selected`:'Whole strand'}</span><button className={power?'solid':''} onClick={()=>{if(fairy.verified)setLive(true);setPower(!power);}}><Power size={20}/>{power?'On':'Off'}</button></section>
 <section className="palette">{palettes.map(p=><button key={p.name} aria-pressed={preset===p.name} onClick={()=>{setPreset(p.name);apply(p.color);setPower(true);}}><i style={{background:p.color}}/>{p.name}</button>)}</section>
 <section className="controls two color-controls"><label className="warmth-control"><span className="control-title"><Sun size={19}/> Warm whites</span><strong>{preset==='Custom warmth'?kelvin+' K':'Custom / preset'}</strong><input aria-label="Warmth" type="range" min="1000" max="4000" step="25" value={kelvin} onChange={e=>{setKelvin(+e.target.value);apply(warmthRGB(+e.target.value));setPreset('Custom warmth');}}/><div className="warm-labels"><span>Amber · 1000K</span><span>Soft white · 4000K</span></div><div className="warm-presets">{[1800,2200,2700,3000,4000].map(k=><button key={k} aria-pressed={preset==='Custom warmth'&&kelvin===k} onClick={()=>{setKelvin(k);apply(warmthRGB(k));setPreset('Custom warmth');}}>{k}</button>)}</div></label><label>Brightness <span>{brightness}%</span><input type="range" min="0" max="100" value={brightness} onChange={e=>{if(fairy.verified)setLive(true);setBrightness(+e.target.value);}}/></label><label className="color-label"><span><Sparkles size={18}/> All colors</span><input aria-label="Custom color" type="color" value={color} onChange={e=>{apply(e.target.value);setPreset('Custom');}}/><div className="hex-field"><span>HEX</span><input aria-label="HEX color" value={hex} maxLength={7} spellCheck={false} onChange={e=>{setHex(e.target.value);const v='#'+e.target.value.replace(/^#/,'');if(/^#[0-9a-f]{6}$/i.test(v)){apply(v);setPreset('Custom');}}} onBlur={commitHex} onKeyDown={e=>{if(e.key==='Enter')commitHex();}}/></div></label><button onClick={()=>setSelected([])}>Select whole strand</button></section>
 <details><summary>Individual bulbs</summary><div className="bulb-grid">{Array.from({length:count},(_,i)=><button aria-label={`Select bulb ${i+1}`} aria-pressed={selected.includes(i)} key={i} onClick={()=>setSelected(v=>v.includes(i)?v.filter(j=>j!==i):[...v,i])}><i style={{background:bulbs[i]||color}}/>{i+1}</button>)}</div></details>
 <p className="note">* Approximate RGB warmth. Live mode sends whole-strand colors. Individual bulb layouts remain previews.</p></>}
 {tab==='Music'&&<section className="controls"><div className="toolbar"><h2>Light Show</h2></div><label className="file-button">{busy?'Reading rhythm…':'Add audio files'}<input type="file" accept="*/*" multiple disabled={busy||!playlistReady} onChange={e=>{void importAudio(Array.from(e.target.files??[]));e.target.value='';}}/></label>{tracks.length>0&&<ol className="playlist" aria-label="Show playlist">{tracks.map((track,index)=><li key={track.id}>
 <button aria-current={track.id===activeTrack?'true':undefined} disabled={busy||playing} onClick={()=>void activateTrack(track)}>{track.file.name}</button>
 <small>{track.effect} · {minutes(track.duration)}</small>
 <button disabled={busy||playing||index===0} aria-label={'Move up '+track.file.name} onClick={()=>moveTrack(index,-1)}>↑</button>
 <button disabled={busy||playing||index===tracks.length-1} aria-label={'Move down '+track.file.name} onClick={()=>moveTrack(index,1)}>↓</button>
 <button disabled={busy||playing} aria-label={'Remove '+track.file.name} onClick={()=>removeTrack(track)}><Trash2 size={16}/></button>
 </li>)}</ol>}<div className="waveform">{Array.from({length:80},(_,i)=><i key={i} style={{height:`${energy.length?Math.max(3,(energy[Math.floor(i*energy.length/80)]||0)*90):4}%`,background:i/80<time/Math.max(1,duration)?'#a33426':'#b5a98a'}}/>)}</div><input aria-label="Song position" type="range" min="0" max={duration||1} step=".01" disabled={!song} value={song?time:0} onChange={e=>{if(audio.current)audio.current.currentTime=+e.target.value;setTime(+e.target.value);}}/><div className="toolbar"><button className="solid" disabled={busy} onClick={play}>{playing?<Pause size={24}/>:<Play size={24}/>} {playing?'Pause show':'Play show'}</button><span>{minutes(time)} / {minutes(duration)}{bpm?` · ≈${bpm} BPM`:''}</span></div><div className="two"><label>Show style<select value={effect} onChange={e=>changeEffect(e.target.value)}><optgroup label="Live whole-strand shows">{liveEffects.map(v=><option key={v}>{v}</option>)}</optgroup><optgroup label="Spatial previews · live color fallback">{spatialEffects.map(v=><option key={v}>{v}</option>)}</optgroup></select></label><label>Accents · {sensitivity}%<input type="range" min="1" max="100" value={sensitivity} onChange={e=>setSensitivity(+e.target.value)}/></label>{positionControls}<button disabled={!song} onClick={()=>download({schema:'christmas-glow-show/1',song,duration,beats:beats.filter(b=>b.strength>1-sensitivity/100),effect,color,brightness,count,start,center,reverse},'christmas-glow-show.json')}>Save show</button></div><p className="note">{spatial?'Motion previews on the house. The connected strand plays whole-strand color and brightness cues.':'Live whole-strand color and brightness.'} {song?'Colors follow bass, mid and treble energy—not exact note transcription.':'No song? Play runs an automatic rhythm.'}</p></section>}
 {tab==='Layout'&&<section className="controls"><div className="toolbar"><span className="layout-count"><House size={22}/> 100 bulbs</span><button className={editing?'solid':''} onClick={()=>setEditing(!editing)}>{editing?'Finish editing':'Move anchors'}</button></div><div className="two"><label>Strand direction<small>Bulb 1 right · bulb 100 left</small></label>{positionControls}<button onClick={()=>setNodes(initialNodes)}>Reset layout</button></div><section className="design-library"><div className="toolbar"><h2>Design presets</h2><span>100-bulb pattern preview</span></div><p className="note">Choose a sequence, then adjust its colors and bulbs per color.</p><div className="design-grid">{designPresets.map(d=><button key={d.id} className={designId===d.id?'design-selected':''} onClick={()=>{setDesignId(d.id);setGroupSize(d.groupSize);setBulbs({});setSelected([]);}}><span className="design-swatches">{(designPalettes[d.id]??d.colors).map((hex,i)=><i key={i} style={{background:hex}}/>)}</span><strong>{d.name}</strong><small>{d.description}</small></button>)}</div><div className="two" role="group" aria-label="Pattern colors">{activeColors.map((hex,index)=><label key={index}>Color {index+1}<input type="color" value={hex} onChange={event=>updateDesignColor(index,event.target.value)}/></label>)}<button disabled={!designPalettes[activeDesign.id]} onClick={resetDesignColors}>Reset preset colors</button></div><div className="two"><label>Bulbs per color <strong>{groupSize}</strong><input type="range" min="1" max="12" value={groupSize} onChange={e=>setGroupSize(+e.target.value)}/></label><label>Sequence offset <strong>{designOffset}</strong><input type="range" min="0" max="24" value={designOffset} onChange={e=>setDesignOffset(+e.target.value)}/></label></div><div className="actions"><button onClick={()=>setDesignReverse(v=>!v)}>{designReverse?'Normal direction':'Reverse pattern'}</button><button onClick={()=>{setBulbs({});setSelected([]);setToast('Design preview applied to the roofline.');}}>Apply to preview</button></div><p className="note">Design patterns currently render in the roofline preview. The recovered controller protocol only supports one color for the entire strand, so per-bulb patterns cannot yet be transmitted to the physical lights.</p></section><p className="note">Back corner → bay windows → chimney → front.</p><details><summary>Layout notes</summary><p>Your strand contains 100 bulbs, numbered right to left. Select bulbs to paint them in Lights. The snowy house is illustrated from your corner photo; obscured roof details are approximate. Saved layouts are previews; individual-bulb hardware control is not yet implemented.</p></details></section>}
 {tab==='Connect'&&<><ConnectionPanel color={color} brightness={brightness}/><details><summary>Install on iPhone</summary><p>In Safari, open Share → Add to Home Screen. Cross Lights saves its studio for offline use after your first visit. Use Bluefy for live Bluetooth control; installing from Safari does not add Bluetooth support. Keep Bluefy visible and your phone awake during music shows. Audio and designs stay in this browser, separately from other browsers.</p></details></>}
 </main><footer><button onClick={()=>download({schema:'christmas-glow-project/1',color,brightness,kelvin,count,start,center,reverse,nodes,bulbs,preset,power,designId,groupSize,designOffset,designReverse,designPalettes},'christmas-glow-project.json')}>Save settings</button><label className="restore">Restore<input type="file" accept=".json" onChange={async e=>{try{const f=e.target.files?.[0];if(!f)return;const v=JSON.parse(await f.text());if(!['christmas-glow-project/1','hearthlight-project/1'].includes(v.schema)||!Number.isInteger(v.count)||v.count<2||v.count>500||!/^#[0-9a-f]{6}$/i.test(v.color)||!Array.isArray(v.nodes)||v.nodes.length<2||v.nodes.some((p:any)=>!Array.isArray(p)||p.length!==2||p.some((n:any)=>typeof n!=='number'||!Number.isFinite(n))))throw Error();setColor(v.color);setBrightness(Math.max(0,Math.min(100,Number(v.brightness)||0)));changeCount(100);setStart(Math.max(0,Math.min(v.count-1,Number(v.start)||0)));setCenter(Math.max(0,Math.min(v.count-1,Number(v.center)||0)));setReverse(!!v.reverse);setNodes(v.nodes.map((p:number[])=>[Math.max(0,Math.min(100,p[0])),Math.max(0,Math.min(75,p[1]))]));setBulbs(Object.fromEntries(Object.entries(v.bulbs||{}).filter(([k,c])=>/^\d+$/.test(k)&&+k<v.count&&typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))) as Record<number,string>);setKelvin(Math.max(1000,Math.min(4000,Number(v.kelvin)||2400)));setPreset(typeof v.preset==='string'?v.preset:'Imported');setPower(!!v.power);if(typeof v.designId==='string'&&designPresets.some(preset=>preset.id===v.designId)){setDesignId(v.designId);setGroupSize(Math.max(1,Math.min(12,Math.trunc(Number(v.groupSize)||1))));setDesignOffset(Math.max(0,Math.min(24,Math.trunc(Number(v.designOffset)||0))));setDesignReverse(!!v.designReverse);setDesignPalettes(validDesignPalettes(v.designPalettes));}setToast('Settings restored.');}catch{setToast('Unable to read these settings.');}e.target.value='';}}/></label><span>CROSS LIGHTS</span></footer>{toast&&<div className="toast" role="status">{toast}</div>}</div>;
}
