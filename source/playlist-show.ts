import type {Beat} from './show.ts';

export const showStyles = [
 {"id":"classic","name":"Classic Christmas","colors":["#e52f44","#21b873","#ffe5aa"],"motion":"sweep","description":"Upbeat Christmas • Red, green and gold sweep left and right, then hit together in gold on strong drums."},
 {"id":"candy","name":"Candy Cane","colors":["#ec2348","#fff4e8"],"motion":"chase","description":"Bouncy Christmas • Peppermint stripes race forward, reverse on the next hit, and snap to white on strong drums."},
 {"id":"winter","name":"Winter Night","colors":["#4395ff","#83efed","#edf7ff"],"motion":"sparkle","description":"Quiet Christmas • Icy sparkles drift across the roof. Strong hits bring a soft white shimmer."},
 {"id":"gold","name":"Candlelight","colors":["#f5a536","#ffe0a0","#fff5d9"],"motion":"glow","description":"Slow songs • Warm amber swells from the middle, with a soft candle-white glow on stronger hits."},
 {"id":"holly","name":"Holly Jolly","colors":["#ff3355","#38d669","#fff1be"],"motion":"alternate","description":"Upbeat pop • Red and green sections trade places, with warm-white accents on loud beats."},
 {"id":"metal","name":"Iron Drums","colors":["#ff2538","#9338ff","#fff0e7"],"motion":"hammer","description":"Heavy metal • Red and violet blocks punch in from both sides, with crisp white hits on strong drums."},
 {"id":"rock","name":"Midnight Riffs","colors":["#ff651f","#d63a96","#8c52ff","#fff2bc"],"motion":"zigzag","description":"Fast rock • Orange and purple sections jump across the roof, reverse direction, and punch in warm white on loud hits."},
 {"id":"snow","name":"Silent Snow","colors":["#a0baff","#c8edec","#fff8ed"],"motion":"drift","description":"Soft ballads • Blue and pearl waves drift slowly from end to end, with a pale glow on stronger beats."},
 {"id":"finale","name":"Christmas Finale","colors":["#ff3560","#31e69b","#53adff","#ffdc69"],"motion":"burst","description":"Big finish • Bursts race from the center, the full roofline hits in gold, and a multicolor fan fills the last bars."},
 {"id":"comets","name":"Comet Finale","colors":["#ff683b","#ffd65c","#8d7aff","#f2fbff"],"motion":"comets","description":"Big finish • Two comets collide in a white drum hit, ricochet outward, and converge for a full-roof finish."},
 {"id":"aurora","name":"Aurora Finale","colors":["#12eab9","#4291ff","#e04cff","#eafcff"],"motion":"aurora","description":"Big finish • Teal, blue and purple waves cross, build into broad bands, and crown the roof in icy white on the last hits."}
];

export function getShowStyle(id:string){
 const legacy:Record<string,string>={
   'Roofline sweep':'classic','Candy cane chase':'candy','Peppermint pop':'candy',
   'Snowfall accents':'winter','Snow sparkles':'winter','Snowfall glow':'winter',
   'Golden pulse':'gold','Candle swell':'gold','Silent night':'gold','Golden twinkle':'gold',
   'Center-out blackout':'finale','Twin comets':'finale','Chorus bloom':'finale',
   'Holly & berry':'holly','Alternating arches':'holly','Evergreen shimmer':'holly',
 };
 return showStyles.find(style=>style.id===(legacy[id]??id))??showStyles[0];
}

export function playlistCue(style:typeof showStyles[number],beats:Beat[],time:number,tempo:number|null,bands:number[]=[],duration=0){
 let left=0,right=beats.length;
 while(left<right){
   const mid=(left+right)>>>1;
   if(beats[mid].time<=time)left=mid+1;else right=mid;
 }
 const index=left-1;
 const beat=beats[index];
 const previous=beats[index-1];
 const period=tempo?Math.max(.25,Math.min(1,60/tempo)):.58;
 const elapsed=beat?time-beat.time:time%period;
 const recentGap=previous?beat.time-previous.time:period;
 const pace=Math.min(.85,Math.max(.23,recentGap));
 const phase=Math.min(1,elapsed/pace);
 const step=beat?index:Math.floor(time/period);
 const soft=['glow','drift','sparkle'].includes(style.motion);
 const finale=['burst','comets','aurora'].includes(style.motion);
 const lastBars=finale&&duration>0&&time>=Math.max(duration*.82,duration-10);
 // Use each song's local onset levels so quieter recordings can still trigger accents.
 const recent=beats.slice(Math.max(0,index-8),Math.max(0,index));
 const average=recent.length?recent.reduce((sum,item)=>sum+item.strength,0)/recent.length:0;
 const strong=!!beat&&beat.strength>=.25&&(beat.strength>=.70||
   (bands[index]===0?beat.strength>=average*.70:beat.strength>=average*1.22));
 const flash=strong&&elapsed<(soft?.23:.15);
 const accent=Math.max(0,1-phase)*(beat?.strength??.35);
 const travel=time*(pace<.37?2.35:1.2);
 const level=flash?(soft?.67:1):soft?.22+.34*accent:(lastBars?.46:.13)+.44*accent;
 const hex=flash?style.colors.at(-1)!:style.colors[(step+Math.floor(travel))%style.colors.length];
 return {step,phase,travel,flash,lastBars,hex,level};
}

export function rooflineColor(style:typeof showStyles[number],cue:ReturnType<typeof playlistCue>,index:number,count:number){
 const x=index/Math.max(1,count-1);
 const {step,phase,travel,lastBars}=cue;
 const color=(offset:number)=>style.colors[(step+offset)%style.colors.length];
 const dark='#101916';
 if(cue.flash){
   if(style.motion==='sparkle'&&index%3===0)return color(0);
   if(style.motion==='comets'&&Math.abs(x-.5)>.32&&!lastBars)return color(index%2);
   return cue.hex;
 }
 const bounce=1-Math.abs(travel%2-1);
 const section=Math.floor(x*8);
 switch(style.motion){
   case 'sweep':return Math.abs(x-bounce)<.16?color(0):dark;
   case 'chase':{
     const stripe=Math.floor((index+(step%2?1:-1)*Math.round(phase*22)+100)/5)%4;
     return stripe<2?color(stripe):dark;
   }
   case 'sparkle':return Math.sin(index*89+travel*4)>.48?color(index%style.colors.length):dark;
   case 'glow':return Math.abs(x-.5)<.20+.30*bounce?cue.hex:color(0);
   case 'burst':return lastBars?color(section):Math.abs(Math.abs(x-.5)-phase*.58)<.14?color(section):dark;
   case 'alternate':return (section+step)%2===0?color(section>>1):dark;
   case 'hammer':return Math.min(x,1-x)<phase*.53?color(+ (x>.5)):dark;
   case 'zigzag':return Math.abs(section-(step%2?7:0)+(step%2?1:-1)*Math.floor(phase*8))<=1?color(section):dark;
   case 'drift':return color(Math.floor((x+bounce)*2)%style.colors.length);
   case 'comets':return Math.abs(Math.min(x,1-x)-bounce*.5)<(lastBars?.23:.09)?color(+(x>.5)):dark;
   case 'aurora':return Math.sin(x*12+travel*3)>.25||lastBars?color(Math.floor(x*5+travel)):dark;
   default:return cue.hex;
 }
}
