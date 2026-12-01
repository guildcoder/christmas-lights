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


// Hello Fairy 3.3.3 DIY static-frame transfer, recovered from its DEX.
// D0 mode 6 selects H palette mode; D0 3 begins static DIY, D2 (0xDA)
// sends indexed 16-bit bulb positions with one-byte H color codes; D0 4 saves,
// and D0 1 activates the saved static frame.
export function diyHueCode(hex:string){
 if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error('Invalid design color');
 const r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
 const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
 if(max===0)return 254;
 if(hex.toUpperCase()==='#FFC56E')return 253;
 if(delta/max<0.1)return 255;
 let hue=0;if(delta)hue=(max===r?(g-b)/delta+(g<b?6:0):max===g?(b-r)/delta+2:(r-g)/delta+4)*60;
 return Math.max(0,Math.min(180,Math.floor(hue/2)));
}
export function diyStaticTransferPlan(colors:string[]){
 if(!Array.isArray(colors)||colors.length<1||colors.length>500)throw Error('The static design must contain 1–500 bulbs');
 const packets:Uint8Array[]=[frame(0xD0,[0,100,50,6]),frame(0xD0,[0,100,50,3])];
 for(let offset=0;offset<colors.length;offset+=5){const payload=[1];for(let i=offset;i<Math.min(offset+5,colors.length);i++)payload.push((i>>8)&255,i&255,diyHueCode(colors[i]));packets.push(frame(0xDA,payload));}
 packets.push(frame(0xD0,[0,100,50,4]),frame(0xD0,[0,100,50,1]));return packets;
}
