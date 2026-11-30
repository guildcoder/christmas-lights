export type LightDesign={id:string;name:string;description:string;colors:string[];groupSize:number;mode:'repeat'|'alternate';};
export const designPresets:LightDesign[]=[
{id:'classic-trio',name:'Classic Christmas',description:'Red · green · warm white, repeating',colors:['#c52d35','#237347','#fff0cf'],groupSize:1,mode:'repeat'},
{id:'peppermint',name:'Peppermint',description:'Red and white, alternating',colors:['#c52d35','#fff4e3'],groupSize:1,mode:'repeat'},
{id:'peppermint-blocks',name:'Peppermint blocks',description:'Two red, two white',colors:['#c52d35','#fff4e3'],groupSize:2,mode:'repeat'},
{id:'candy-cane',name:'Candy cane bands',description:'Three red, three white',colors:['#c52d35','#fff4e3'],groupSize:3,mode:'repeat'},
{id:'red-white',name:'Red & white',description:'One red, one white',colors:['#d12d35','#fff8ed'],groupSize:1,mode:'repeat'},
{id:'warm-gold',name:'Warm white & gold',description:'Soft white with golden accents',colors:['#fff0cf','#e9a83a'],groupSize:2,mode:'repeat'},
{id:'winter',name:'Winter blue',description:'Ice blue and snow white',colors:['#75c9f2','#f5fbff'],groupSize:2,mode:'repeat'},
{id:'texas-tech',name:'Scarlet & black',description:'Scarlet red and black',colors:['#c41230','#171717'],groupSize:2,mode:'repeat'},
{id:'rainbow',name:'Rainbow',description:'Full-spectrum repeating colors',colors:['#e53935','#fb8c00','#fdd835','#43a047','#1e88e5','#8e24aa'],groupSize:1,mode:'repeat'},
{id:'evergreen',name:'Evergreen & candlelight',description:'Fir green and warm white',colors:['#205b3b','#ffe3aa'],groupSize:3,mode:'repeat'}
];
export function designColor(index:number,design:LightDesign,count=100,offset=0,reverse=false){
 const i=reverse?Math.max(0,count-1-index):index;
 const group=Math.max(1,design.groupSize||1);
 return design.colors[Math.floor((i+offset)/group)%design.colors.length]||'#ffffff';
}

export function validDesignPalettes(value:unknown):Record<string,string[]>{
 if(!value||typeof value!=='object')return {};
 const saved=value as Record<string,unknown>;
 const palettes:Record<string,string[]>={};
 for(const preset of designPresets){
   const colors=saved[preset.id];
   if(Array.isArray(colors)&&colors.length===preset.colors.length&&colors.every(color=>typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color))){
     palettes[preset.id]=colors;
   }
 }
 return palettes;
}
