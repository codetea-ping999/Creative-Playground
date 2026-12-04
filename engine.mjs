// Design DNA v1: deterministic, bounded, dependency-free.
export const palettes = [
  ["#796cff","#42e8c6","#ec71b4","#ffc46b"],
  ["#b9cb92","#e4ba7a","#668e73","#f1e2bf"],
  ["#ffffff","#c0c4cb","#838992","#484e59"],
  ["#ff6b42","#f5be55","#ec4481","#915cf6"]
];
export const initial = Object.freeze({version:1,seed:17,count:8,twist:24,scale:1,palette:0,shape:"organic"});
const shapes=["organic","geometric","flow"];
const bounded=(n,min,max)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
export function valid(d){
  return d!==null&&typeof d==="object"&&d.version===1&&Number.isInteger(d.seed)&&bounded(d.seed,0,4294967295)&&Number.isInteger(d.count)&&bounded(d.count,3,16)&&Number.isInteger(d.twist)&&bounded(d.twist,0,90)&&bounded(d.scale,.5,1.3)&&Number.isInteger(d.palette)&&bounded(d.palette,0,palettes.length-1)&&shapes.includes(d.shape);
}
export function rng(seed){
  let s=seed>>>0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}
export function variants(d){
  if(!valid(d))throw new Error("Invalid DNA");
  const r=rng(d.seed), clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  return Array.from({length:4},(_,i)=>({...d,seed:Math.floor(r()*4294967296),count:clamp(d.count+Math.floor(r()*7)-3,3,16),twist:clamp(d.twist+Math.floor(r()*41)-20,0,90),scale:Math.round(clamp(d.scale+(r()-.5)*.3,.5,1.3)*100)/100,palette:i===2?(d.palette+1)%palettes.length:d.palette,shape:i===3?shapes[(shapes.indexOf(d.shape)+1)%shapes.length]:d.shape}));
}
export function svg(d){
  if(!valid(d))throw new Error("Invalid DNA");
  const colors=palettes[d.palette], r=rng(d.seed);
  let body='<rect width="480" height="480" fill="#11131d"/>';
  for(let i=0;i<d.count;i++){
    body+='<g transform="translate(240 240) rotate('+i*360/d.count+') scale('+d.scale+')">';
    for(let j=0;j<4;j++){
      const c=colors[(i+j)%4], a=d.twist*j+(r()-.5)*18;
      const style=' transform="rotate('+a+')" fill="'+c+'" fill-opacity=".12" stroke="'+c+'" stroke-width="1.5"/>';
      if(d.shape==="organic")body+='<ellipse cx="'+(30+j*14)+'" cy="0" rx="'+(52+j*7)+'" ry="'+(14+j*7)+'"'+style;
      else if(d.shape==="geometric")body+='<rect x="'+(16+j*12)+'" y="'+(-22-j*3)+'" width="'+(58+j*7)+'" height="'+(44+j*6)+'" rx="3"'+style;
      else body+='<path d="M 0 0 Q 65 '+(-65+j*7)+' '+(110+j*6)+' 0 Q 65 '+(65-j*7)+' 0 0"'+style;
    }
    body+='</g>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" width="480" height="480">'+body+'</svg>';
}

export function normalizeDNA(d){
  if(!valid(d))throw new Error("Invalid DNA");
  const {version,seed,count,twist,scale,palette,shape}=d;
  return {version,seed,count,twist,scale,palette,shape};
}
export function parseDesign(text){
  if(typeof text!=="string"||text.length>16384)throw new Error("Invalid file size");
  const value=JSON.parse(text);
  if(!value||!Number.isSafeInteger(value.generation)||value.generation<0||value.generation>1000000)throw new Error("Invalid generation");
  return {dna:normalizeDNA(value.dna),generation:value.generation};
}
export function cross(a,b){
  a=normalizeDNA(a);b=normalizeDNA(b);
  const r=rng((Math.imul(a.seed,31)^b.seed^0x9e3779b9)>>>0);
  return Array.from({length:4},(_,i)=>({
    version:1,seed:Math.floor(r()*4294967296),
    count:i===0?a.count:i===1?b.count:Math.round((a.count+b.count)/2),
    twist:i%2===0?b.twist:a.twist,
    scale:Math.round((a.scale+b.scale)*50)/100,
    palette:i%2===0?b.palette:a.palette,shape:i<2?a.shape:b.shape
  }));
}
