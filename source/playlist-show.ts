import type {Beat} from './show.ts';

export const showStyles = [
  {
    "id": "classic",
    "name": "Classic Christmas",
    "colors": [
      "#e52f44",
      "#21b873",
      "#ffe5aa"
    ],
    "motion": "sweep",
    "description": "Red, green and gold sweep across the roof."
  },
  {
    "id": "candy",
    "name": "Candy Cane",
    "colors": [
      "#ec2348",
      "#fff4e8"
    ],
    "motion": "chase",
    "description": "Red and white stripes chase along the roof."
  },
  {
    "id": "winter",
    "name": "Winter Night",
    "colors": [
      "#4395ff",
      "#83efed",
      "#edf7ff"
    ],
    "motion": "sparkle",
    "description": "Blue and icy white lights shimmer."
  },
  {
    "id": "gold",
    "name": "Candlelight",
    "colors": [
      "#f5a536",
      "#ffe0a0",
      "#fff5d9"
    ],
    "motion": "glow",
    "description": "Amber and warm white rise and fall gently."
  },
  {
    "id": "finale",
    "name": "Christmas Finale",
    "colors": [
      "#ff3560",
      "#31e69b",
      "#53adff",
      "#ffdc69"
    ],
    "motion": "burst",
    "description": "Color bursts outward from the middle."
  },
  {
    "id": "holly",
    "name": "Holly Jolly",
    "colors": [
      "#ff3355",
      "#38d669",
      "#fff1be"
    ],
    "motion": "alternate",
    "description": "Sections trade places with the beat."
  }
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

export function playlistCue(style:typeof showStyles[number],beats:Beat[],time:number,tempo:number|null){
 let left=0,right=beats.length;
 while(left<right){
   const mid=(left+right)>>>1;
   if(beats[mid].time<=time)left=mid+1;else right=mid;
 }
 const period=tempo?Math.max(.28,Math.min(1,60/tempo)):.55;
 const index=Math.max(0,left-1);
 const beat=left?beats[index]:undefined;
 const elapsed=beat?time-beat.time:time%period;
 const phase=Math.min(1,elapsed/period);
 const step=beat?index:Math.floor(time/period);
 const pulse=Math.max(0,1-phase*1.45)*(beat?.strength??.65);
 const hex=style.colors[step%style.colors.length];
 const level=style.motion==='glow'?.38+.62*pulse:style.motion==='sparkle'?.18+.82*pulse:phase<.58?.30+.70*pulse:0;
 return {step,phase,hex,level};
}

export function rooflineColor(style:typeof showStyles[number],cue:ReturnType<typeof playlistCue>,index:number,count:number){
 const x=index/Math.max(1,count-1);
 const {step,phase}=cue;
 const color=(offset:number)=>style.colors[(step+offset)%style.colors.length];
 const dark='#101916';
 switch(style.motion){
   case 'sweep':return Math.abs(x-(step%2?1-phase:phase))<.17?color(0):dark;
   case 'chase':return (Math.floor((index+Math.floor((step+phase)*12))/5)%4)<2?color(Math.floor((index+step)/5)%2):dark;
   case 'sparkle':return Math.sin(index*91+step*19)>.42?color(index%style.colors.length):dark;
   case 'burst':return Math.abs(Math.abs(x-.5)-phase*.5)<.13?color(0):dark;
   case 'alternate':return (Math.floor(x*8)+step)%2===0?color(Math.floor(x*8)):dark;
   default:return cue.hex;
 }
}
