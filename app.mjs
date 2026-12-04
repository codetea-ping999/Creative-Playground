import {initial,valid,variants,svg,palettes} from "./engine.mjs";
const $=id=>document.getElementById(id), key="creative-playground-v1";
let current={...initial},generation=0,history=[],saved=[];
try{const data=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(data))saved=data.filter(x=>x&&valid(x.dna)&&Number.isSafeInteger(x.generation)&&x.generation>=0).slice(0,100);}catch{ /* storage may be unavailable */ }
const status=message=>{$("status").textContent=message;};
function persist(next){try{localStorage.setItem(key,JSON.stringify(next));saved=next;return true;}catch{status("保存できませんでした。DNA出力を利用してください。");return false;}}
function change(next,gen=generation){if(!valid(next))return;history.push({dna:current,generation});if(history.length>100)history.shift();current=next;generation=gen;render();}
function tile(d,label,click){const b=document.createElement("button");b.type="button";b.innerHTML=svg(d);const s=document.createElement("span");s.textContent=label;b.append(s);b.addEventListener("click",click);return b;}
function renderCollection(){$("collection").replaceChildren();if(!saved.length){$("collection").textContent="まだ作品がありません。";return;}saved.forEach((item,i)=>{const a=document.createElement("article");a.append(tile(item.dna,"作品 "+(i+1),()=>change({...item.dna},item.generation)));const remove=document.createElement("button");remove.textContent="削除";remove.setAttribute("aria-label","作品 "+(i+1)+" を削除");remove.onclick=()=>{if(persist(saved.filter((_,j)=>i!==j)))renderCollection();};a.append(remove);$("collection").append(a);});}
function render(){
  $("art").innerHTML=svg(current);
  $("generation").textContent="Generation "+generation+" / Seed "+current.seed;
  for(const k of ["shape","count","twist","scale","palette"]){$(k).value=current[k];if($(k+"Value"))$(k+"Value").textContent=current[k];}
  $("swatches").innerHTML='<svg viewBox="0 0 400 26" xmlns="http://www.w3.org/2000/svg">'+palettes[current.palette].map((c,i)=>'<rect x="'+i*100+'" width="96" height="26" rx="4" fill="'+c+'"/>').join("")+'</svg>';
  $("undo").disabled=!history.length;
  $("variants").replaceChildren(...variants(current).map((d,i)=>tile(d,"変異 "+(i+1),()=>{change(d,generation+1);status("次の世代が誕生しました。");})));
}
for(const k of ["shape","count","twist","scale","palette"]){
  $(k).addEventListener("input",()=>{const v=k==="shape"?$(k).value:Number($(k).value);if(v!==current[k])change({...current,[k]:v});});
}
$("random").onclick=()=>{const seed=crypto.getRandomValues(new Uint32Array(1))[0];change({...initial,seed},0);status("新しい種を発見しました。");};
$("undo").onclick=()=>{const previous=history.pop();if(previous){current=previous.dna;generation=previous.generation;render();status("一つ前の状態に戻りました。");}};
$("save").onclick=()=>{if(saved.length>=100){status("保存上限100件です。不要な作品を削除してください。");return;}if(persist([...saved,{dna:{...current},generation}])){renderCollection();status("作品を保存しました。");}};
function download(content,type,extension){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement("a");a.href=url;a.download="design-"+current.seed+"."+extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
$("export").onclick=()=>download(svg(current),"image/svg+xml","svg");
$("dna").onclick=()=>download(JSON.stringify({dna:current,generation},null,2),"application/json","json");
render();renderCollection();
