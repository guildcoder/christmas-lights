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
 {"id":"aurora","name":"Aurora Finale","colors":["#12eab9","#4291ff","#e04cff","#eafcff"],"motion":"aurora","description":"Big finish • Teal, blue and purple waves cross, build into broad bands, and crown the roof in icy white on the last hits."},
 {"id":"stereo","name":"Stereo Split","colors":["#32d7ff","#ff4f92","#fff0c2"],"motion":"stereo","description":"Left and right channels drive separate color fields, with the center joining on strong beats."},
 {"id":"bassline","name":"Bassline Drive","colors":["#ff3d32","#ffb52e","#fff2cf"],"motion":"bass","description":"Bass energy pushes a low-end wave across the roof while mids and highs add bright accents."},
 {"id":"stadium","name":"Stadium Wave","colors":["#e42d43","#f6f0df","#267a54"],"motion":"wave","description":"A wide crowd wave rolls across adjustable sections, reverses direction, and blooms on the chorus."},
 {"id":"fireworks","name":"Fireworks Finale","colors":["#ff4f75","#54c8ff","#f8e4a5","#ffffff"],"motion":"fireworks","description":"Layered bursts launch from the center, with quick spark accents and a full-color finale."}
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

export function playlistCue(style:typeof showStyles[number],beats:Beat[],time:number,tempo:number|null,bands:number[]=[],duration=0,leftBands:number[]=[],rightBands:number[]=[],speed=1,direction:'forward'|'reverse'='forward'){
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
 const recentGap=previous&&beat?beat.time-previous.time:period;
 const pace=Math.min(.85,Math.max(.30,recentGap));
 const phase=Math.min(1,elapsed/pace);
 const step=beat?index:Math.floor(time/period);
 const soft=['glow','drift','sparkle'].includes(style.motion);
 const finale=['burst','comets','aurora'].includes(style.motion);
 const lastBars=finale&&duration>0&&time>=Math.max(duration*.82,duration-10);
 // Beat energy becomes a decaying swell rather than a hard on/off flash.
 const strength=beat?Math.max(.25,Math.min(1,beat.strength)):0;
 const pulse=beat?strength*Math.exp(-Math.max(0,elapsed)/.48):0;
 const accent=Math.max(0,1-phase)*strength;
 const travel=time*(pace<.37?1.35:.72)*Math.max(.25,Math.min(3,speed))*(direction==='reverse'?-1:1);
 const flash=!!beat&&!soft&&beat.strength>=.78&&elapsed<.09;
 const level=flash?.94:soft?.30+.24*pulse:lastBars?.48:.32+.28*pulse;
 const hex=flash?style.colors.at(-1)!:style.colors[(step+Math.floor(travel))%style.colors.length];
 return {step,phase,travel,lastBars,flash,hex,level:Math.max(.25,Math.min(.98,level)),leftBand:leftBands[index]??bands[index]??1,rightBand:rightBands[index]??bands[index]??1,band:bands[index]??1};
}

export function rooflineColor(style:typeof showStyles[number],cue:ReturnType<typeof playlistCue>,index:number,count:number,options:{direction?:'forward'|'reverse';sections?:number}={}){
 const x=index/Math.max(1,count-1);
 const {step,phase,travel,lastBars}=cue;
 const color=(offset:number)=>style.colors[(step+offset)%style.colors.length];
 const dark='#101916';
 if(cue.flash){
   if(style.motion==='sparkle'&&index%3===0)return color(0);
   if(style.motion==='comets'&&Math.abs(x-.5)>.32&&!lastBars)return color(index%2);
   return cue.hex;
 }
 const cycle=((travel%2)+2)%2,bounce=1-Math.abs(cycle-1);
 const section=Math.floor(x*Math.max(2,Math.min(24,options.sections??8)));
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
   case 'stereo':{const channel=x<.5?cue.leftBand:cue.rightBand;return x<.5?color(channel):color((channel+1)%style.colors.length);}
   case 'bass':return cue.band===0?Math.abs(x-bounce)<.38?color(0):dark:cue.band===2?Math.sin(x*24+travel*4)>.72?color(2):dark:color(1);
   case 'wave':return Math.abs(x-bounce)<.18||lastBars?color(section%style.colors.length):dark;
   case 'fireworks':{const distance=Math.abs(x-.5);return distance<.12+Math.max(0,Math.sin(travel*4+section))*0.25?color((section+step)%style.colors.length):dark;}
   default:return cue.hex;
 }
}
