// Derived from Hello Fairy 3.3.3 DEX; see research/PHONE-ONLY.md.
export const SERVICE='49535343-fe7d-4ae5-8fa9-9fafd205e455';
export const WRITE='49535343-8841-43f4-a8d4-ecbe34729bb3';
export const NOTIFY='49535343-1e4d-4bd9-ba61-23c647249616';
const uint=(n:number,max:number)=>{if(!Number.isInteger(n)||n<0||n>max)throw Error('Value outside protocol range');return n;};
export function frame(op:number,payload:number[]=[]){uint(op,255);if(payload.length>255)throw Error('Payload too long');payload.forEach(n=>uint(n,255));const bytes=[170,op,payload.length,...payload];return new Uint8Array([...bytes,bytes.reduce((a,b)=>(a+b)&255,0)]);}
const be16=(n:number)=>[uint(n,65535)>>8,n&255];
export const powerPacket=(on:boolean)=>frame(2,[on?1:0]);
export function hsvPacket(h:number,s:number,v:number){uint(h,360);uint(s,1000);uint(v,1000);return frame(3,[1,...be16(h),...be16(s),...be16(v)]);}
export function colorPacket(hex:string,brightness:number){if(!/^#[0-9a-f]{6}$/i.test(hex)||!Number.isFinite(brightness)||brightness<0||brightness>100)throw Error('Invalid color');const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);const[r,g,b]=rgb,max=Math.max(...rgb),min=Math.min(...rgb),delta=max-min;let h=0;if(delta)h=(max===r?(g-b)/delta+(g<b?6:0):max===g?(b-r)/delta+2:(r-g)/delta+4)*60;return hsvPacket(Math.floor(h),Math.floor(max?delta/max*1000:0),Math.floor(max*brightness*10));}
export class FrameReader{
 bytes:number[]=[];
 push(chunk:Uint8Array){this.bytes.push(...chunk);const out:{op:number,payload:Uint8Array}[]=[];while(this.bytes.length>=4){if(this.bytes[0]!==170){this.bytes.shift();continue;}const len=this.bytes[2]+4;if(this.bytes.length<len)break;const packet=this.bytes.slice(0,len);if((packet.slice(0,-1).reduce((a,b)=>a+b,0)&255)!==packet[len-1]){this.bytes.shift();continue;}this.bytes.splice(0,len);out.push({op:packet[1],payload:new Uint8Array(packet.slice(3,-1))});}if(this.bytes.length>1024)this.bytes=[];return out;}
}
export function deviceInfo(p:Uint8Array){if(p.length<5)throw Error('Device info is too short');const text=new TextDecoder().decode(p);const end=p.indexOf(0,5);return{firmware:text.slice(0,5).replace(/[^ -~]/g,''),model:text.slice(5,end>=5?end:Math.min(20,p.length)).replace(/[^ -~]/g,''),bulbs:p.length>=22?(p[20]<<8)|p[21]:null};}
export function deviceStatus(p:Uint8Array){if(p.length<5||p[3]>1||p[4]>3)throw Error('Unrecognized status response');return{on:p[3]===1,mode:p[4]};}


const rgbFromHex=(hex:string)=>{if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error('Invalid design color');return[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));};
// Hello Fairy 3.3.3 DIY1 commands, recovered from SetDiy1SettingCmd and
// SetDiy1ColorCmd. Bulb indices are 1-based and the ending bulb is inclusive.
export function diy1SettingsPacket(slot=1,speed=50,brightness=100,changingMode=1,enabledStatus=0){uint(slot,255);uint(speed,100);uint(brightness,100);uint(changingMode,4);uint(enabledStatus,3);if(slot<1||slot>6)throw Error('DIY1 slot must be 1–6');return frame(13,[slot,1,speed,1,brightness,changingMode,enabledStatus]);}
export function diy1ColorPacket(start:number,end:number,color:string,slot=1){uint(slot,255);uint(start,255);uint(end,255);if(slot<1||start<1||end<start)throw Error('Invalid DIY1 color range');return frame(13,[slot,15,start,end,...rgbFromHex(color)]);}
export function diy1PatternPackets(colors:string[],slot=1){if(!Array.isArray(colors)||colors.length<2||colors.length>255)throw Error('DIY1 pattern needs 2–255 bulbs');const packets=[diy1SettingsPacket(slot)];let start=0,prior=colors[0].toLowerCase();rgbFromHex(colors[0]);for(let i=1;i<=colors.length;i++){const current=colors[i]?.toLowerCase();if(i<colors.length){rgbFromHex(colors[i]);if(current===prior)continue;}packets.push(diy1ColorPacket(start+1,i,prior,slot));start=i;prior=current??'';}return packets;}

export function diy1FramePackets(colors:string[],previous:string[]|null,slot=6){
 if(!Array.isArray(colors)||colors.length<2||colors.length>255)throw Error('DIY1 live frame needs 2–255 bulbs');
 if(previous&&previous.length!==colors.length)previous=null;
 const normalized=colors.map(color=>{rgbFromHex(color);return color.toLowerCase();});
 const before=previous?.map(color=>color.toLowerCase())??null;
 const packets:Uint8Array[]=[];
 let index=0;
 while(index<normalized.length){
  if(before&&normalized[index]===before[index]){index++;continue;}
  const color=normalized[index],start=index;
  while(index+1<normalized.length&&normalized[index+1]===color)index++;
  packets.push(diy1ColorPacket(start+1,index+1,color,slot));
  index++;
 }
 return packets;
}
