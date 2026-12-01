import React,{useEffect,useRef,useState} from 'react';
import {Wifi,Copy,Link2,Unplug,Power,Play,Pause,Square,Sun,Palette,Music2} from 'lucide-react';
import {designPresets} from './designs';

function normalizeSdp(raw:string){
 const lines=raw.replace(/^\\uFEFF/,'').replace(/\\r\\n?/g,'\\n').split('\\n').map(line=>line.trim()).filter(Boolean);
 if(lines[0]!=='v=0'||!lines[1]?.startsWith('o='))throw new Error('Invalid WebRTC text. It must begin with v=0 followed by an o= line. Copy the complete offer or answer again.');
 return lines.join('\\r\\n')+'\\r\\n';
}
type Command={type:string;value?:string|number|boolean};
type Props={isRemote:boolean;onCommand?:(command:Command)=>void;snapshot?:{power:boolean;color:string;brightness:number}};
export default function RemotePanel({isRemote,onCommand,snapshot}:Props){
 const pc=useRef<RTCPeerConnection|null>(null),channel=useRef<RTCDataChannel|null>(null);
 const [status,setStatus]=useState('Not paired'),[offer,setOffer]=useState(''),[answer,setAnswer]=useState(''),[incoming,setIncoming]=useState(''),[outgoing,setOutgoing]=useState(''),[error,setError]=useState('');
 const [color,setColor]=useState('#c52d35'),[brightness,setBrightness]=useState(72),[power,setPower]=useState(true);
 function close(){channel.current?.close();pc.current?.close();channel.current=null;pc.current=null;setStatus('Not paired');}
 useEffect(()=>()=>close(),[]);
 function attachDataChannel(ch:RTCDataChannel){
  channel.current=ch;ch.onopen=()=>{setStatus('Connected on local Wi-Fi');if(!isRemote&&snapshot)ch.send(JSON.stringify({type:'state',value:snapshot}));};ch.onclose=()=>setStatus('Disconnected');ch.onerror=()=>setStatus('Connection error');
  ch.onmessage=e=>{try{const command=JSON.parse(String(e.data)) as Command;if(command.type==='state'&&command.value&&typeof command.value==='object'){const state=command.value as {power?:boolean;color?:string;brightness?:number};if(typeof state.power==='boolean')setPower(state.power);if(typeof state.color==='string'&&/^#[0-9a-f]{6}$/i.test(state.color))setColor(state.color);if(typeof state.brightness==='number')setBrightness(Math.max(0,Math.min(100,state.brightness)));}else onCommand?.(command);}catch{}};
 }
 function makePeer(master:boolean){
  close();const p=new RTCPeerConnection({iceServers:[]});pc.current=p;
  p.onconnectionstatechange=()=>{if(p.connectionState==='connected')setStatus('Connected on local Wi-Fi');else if(p.connectionState==='failed'||p.connectionState==='disconnected'||p.connectionState==='closed')setStatus('Disconnected');};
  if(master)attachDataChannel(p.createDataChannel('cross-lights',{ordered:true}));else p.ondatachannel=e=>attachDataChannel(e.channel);
  return p;
 }
 function waitForIce(p:RTCPeerConnection){return new Promise<void>((resolve,reject)=>{if(p.iceGatheringState==='complete'){resolve();return;}const timer=window.setTimeout(()=>{p.removeEventListener('icegatheringstatechange',check);reject(new Error('Local network discovery timed out.'));},15000);const check=()=>{if(p.iceGatheringState==='complete'){window.clearTimeout(timer);p.removeEventListener('icegatheringstatechange',check);resolve();}};p.addEventListener('icegatheringstatechange',check);});}
 async function createOffer(){try{setError('');setStatus('Preparing local connection…');const p=makePeer(true);await p.setLocalDescription(await p.createOffer());await waitForIce(p);setOffer(p.localDescription?.sdp||'');setStatus('Offer ready · send it to your iPhone');}catch(e){setError(e instanceof Error?e.message:'Could not create pairing offer.');setStatus('Pairing failed');}}
 async function acceptOffer(){try{setError('');if(!incoming.trim())throw new Error('Paste the offer from the iPad first.');setStatus('Connecting…');const p=makePeer(false);await p.setRemoteDescription({type:'offer',sdp:normalizeSdp(incoming)});await p.setLocalDescription(await p.createAnswer());await waitForIce(p);setOutgoing(p.localDescription?.sdp||'');setStatus('Answer ready · send it back to the iPad');}catch(e){setError(e instanceof Error?e.message:'Could not answer pairing offer.');setStatus('Pairing failed');}}
 async function acceptAnswer(){try{setError('');if(!answer.trim())throw new Error('Paste the answer from the iPhone first.');if(!pc.current)throw new Error('Create a new offer first.');await pc.current.setRemoteDescription({type:'answer',sdp:normalizeSdp(answer)});setStatus('Finishing connection…');}catch(e){setError(e instanceof Error?e.message:'Could not complete pairing.');}}
 function send(command:Command){if(channel.current?.readyState!=='open'){setError('The remote is not connected. Pair the devices first.');return;}channel.current.send(JSON.stringify(command));}
 async function copy(value:string){try{await navigator.clipboard.writeText(value);setError('Copied. Paste this into the other device.');}catch{setError('Copy was blocked. Select and copy the text manually.');}}
 const pairUI=<section className="remote-pair">
  <div className="remote-status"><Wifi size={19}/><strong>{status}</strong></div>
  <p className="note">Both devices must be on the same home Wi-Fi. This pairs them directly; commands and control data do not pass through a cloud service. Keep this page open on both devices.</p>
  {isRemote?<><h3>1 · Receive the iPad offer</h3><textarea rows={5} value={incoming} onChange={e=>setIncoming(e.target.value)} placeholder="Paste the connection offer copied from the iPad…"/><button className="solid" onClick={acceptOffer}>Create pairing answer</button>{outgoing&&<><h3>2 · Send this answer to the iPad</h3><textarea rows={5} readOnly value={outgoing}/><button onClick={()=>copy(outgoing)}><Copy size={16}/>Copy answer</button></>}</>:<><h3>1 · Create an offer</h3><button className="solid" onClick={createOffer}>Create iPhone pairing offer</button>{offer&&<><textarea rows={5} readOnly value={offer}/><button onClick={()=>copy(offer)}><Copy size={16}/>Copy offer</button><h3>2 · Paste the iPhone answer</h3><textarea rows={5} value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Paste the answer copied from your iPhone…"/><button className="solid" onClick={acceptAnswer}>Complete pairing</button></>}</>}
  {error&&<p className="remote-message" role="status">{error}</p>}
  <button className="remote-disconnect" onClick={close}><Unplug size={16}/>Disconnect / reset pairing</button>
 </section>;
 if(!isRemote)return <section className="controls remote-master"><div className="toolbar"><h2>Cross Lights Remote</h2><span>iPhone pairing</span></div>{pairUI}<p className="note">The iPad remains the master: it keeps Bluetooth connected and runs the music and light show. Open this same website on your iPhone and add <code>?remote=1</code> to the address to open its remote screen.</p></section>;
 return <section className="controls remote-controller"><div className="toolbar"><h2>Remote Control</h2><span><Wifi size={15}/> {status}</span></div>{pairUI}<div className="remote-controls">
  <button className={power?'solid':'remote-off'} onClick={()=>{setPower(v=>!v);send({type:'power',value:!power});}}><Power size={20}/>{power?'Lights on':'Lights off'}</button>
  <label className="remote-color"><span><Palette size={18}/> Live color</span><input type="color" value={color} onChange={e=>{setColor(e.target.value);send({type:'color',value:e.target.value});}}/></label>
  <label>Brightness · {brightness}%<input type="range" min="0" max="100" value={brightness} onChange={e=>{const v=+e.target.value;setBrightness(v);send({type:'brightness',value:v});}}/></label>
  <h3>Design previews</h3><div className="remote-designs">{designPresets.map(d=><button key={d.id} onClick={()=>send({type:'design',value:d.id})}><span>{d.name}</span><i>{d.colors.map(c=><b key={c} style={{background:c}}/>)}</i></button>)}</div>
  <h3>Show controls</h3><div className="remote-actions"><button className="solid" onClick={()=>send({type:'play'})}><Play size={19}/>Play show</button><button onClick={()=>send({type:'pause'})}><Pause size={19}/>Pause</button><button onClick={()=>send({type:'stop'})}><Square size={17}/>Stop</button></div>
 </div></section>;
}
