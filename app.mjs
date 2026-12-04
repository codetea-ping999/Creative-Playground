import {initial,valid,variants,svg,palettes,normalizeDNA,parseDesign,cross} from "./engine.mjs";
const $=id=>document.getElementById(id), key="creative-playground-v1";
let current={...initial},generation=0,history=[],saved=[],timeline=[],importToken=0;
try{const data=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(data))saved=data.filter(x=>x&&valid(x.dna)&&Number.isSafeInteger(x.generation)&&x.generation>=0&&x.generation<=1000000).slice(0,100).map(x=>({dna:normalizeDNA(x.dna),generation:x.generation}));}catch{ /* storage may be unavailable */ }
const status=message=>{$("status").textContent=message;};
function persist(next){try{localStorage.setItem(key,JSON.stringify(next));saved=next;return true;}catch{status("保存できませんでした。DNA出力を利用してください。");return false;}}
function remember(){timeline.push({dna:current,generation});if(timeline.length>40)timeline.shift();}
function change(next,gen=generation){if(!valid(next)||!Number.isSafeInteger(gen)||gen<0||gen>1000000){status("世代の上限に達しました。新しい種を発見してください。");return false;}history.push({dna:current,generation});if(history.length>100)history.shift();remember();current=normalizeDNA(next);generation=gen;render();return true;}
function renderTimeline(){
  $("timeline").replaceChildren(...timeline.slice().reverse().map(item=>tile(item.dna,"世代 "+item.generation,()=>{if(change(item.dna,item.generation))status("過去の作品から新しい探索を開始。");})));
  if(!timeline.length)$("timeline").textContent="まだ履歴がありません。";
}
function renderCross(){
  const select=$("partner"),prev=select.value;
  select.replaceChildren();
  const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="保存した作品を選ぶ";select.append(placeholder);
  saved.forEach((item,i)=>{const option=document.createElement("option");option.value=String(i);option.textContent="作品 "+(i+1)+" / 世代 "+item.generation;select.append(option);});
  if(prev!==""&&saved[Number(prev)])select.value=prev;
  const target=select.value===""?null:saved[Number(select.value)];
  $("crosses").replaceChildren();
  if(!target){$("crosses").textContent="作品を保存すると交配できます。";return;}
  $("crosses").append(...cross(current,target.dna).map((d,i)=>tile(d,"交配 "+(i+1),()=>{if(change(d,Math.max(generation,target.generation)+1))status("両親のDNAから新しい作品が誕生しました。");})));
}
$("partner").onchange=renderCross;
function tile(d,label,click){const b=document.createElement("button");b.type="button";b.innerHTML=svg(d);const s=document.createElement("span");s.textContent=label;b.append(s);b.addEventListener("click",()=>{const focused=document.activeElement===b;const parent=b.parentElement,index=Array.from(parent.children).indexOf(b);click();if(focused&&!b.isConnected){const replacement=parent.children[index];if(replacement instanceof HTMLElement)replacement.focus();else $("art").focus();}});return b;}
function renderCollection(){$("collection").replaceChildren();renderCross();if(!saved.length){$("collection").textContent="まだ作品がありません。";return;}saved.forEach((item,i)=>{const a=document.createElement("article");a.append(tile(item.dna,"作品 "+(i+1),()=>change({...item.dna},item.generation)));const remove=document.createElement("button");remove.textContent="削除";remove.setAttribute("aria-label","作品 "+(i+1)+" を削除");remove.onclick=()=>{if(persist(saved.filter((_,j)=>i!==j))){$("partner").value="";renderCollection();}};a.append(remove);$("collection").append(a);});}
function render(){
  $("art").innerHTML=svg(current);
  $("generation").textContent="Generation "+generation+" / Seed "+current.seed;
  for(const k of ["shape","count","twist","scale","palette"]){$(k).value=current[k];if($(k+"Value"))$(k+"Value").textContent=current[k];}
  $("swatches").innerHTML='<svg viewBox="0 0 400 26" xmlns="http://www.w3.org/2000/svg">'+palettes[current.palette].map((c,i)=>'<rect x="'+i*100+'" width="96" height="26" rx="4" fill="'+c+'"/>').join("")+'</svg>';
  $("undo").disabled=!history.length;
  $("variants").replaceChildren(...variants(current).map((d,i)=>tile(d,"変異 "+(i+1),()=>{if(change(d,generation+1))status("次の世代が誕生しました。");})));renderCross();renderTimeline();
}
for(const k of ["shape","count","twist","scale","palette"]){
  const el=$(k),value=()=>k==="shape"?el.value:Number(el.value);
  if(el.type==="range")el.addEventListener("input",()=>{const next={...current,[k]:value()};if(valid(next)){$("art").innerHTML=svg(next);$(k+"Value").textContent=next[k];}});
  el.addEventListener("change",()=>{const v=value();if(v!==current[k])change({...current,[k]:v});else render();});
}
$("random").onclick=()=>{const seed=crypto.getRandomValues(new Uint32Array(1))[0];change({...initial,seed},0);status("新しい種を発見しました。");};
$("undo").onclick=()=>{const previous=history.pop();if(previous){remember();current=previous.dna;generation=previous.generation;render();status("一つ前の状態に戻りました。");}};
$("save").onclick=()=>{if(saved.length>=100){status("保存上限100件です。不要な作品を削除してください。");return;}if(persist([...saved,{dna:{...current},generation}])){renderCollection();status("作品を保存しました。");}};
function download(content,type,extension,seed=current.seed){const url=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type})),a=document.createElement("a");a.href=url;a.download="design-"+seed+"."+extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
$("export").onclick=()=>download(svg(current),"image/svg+xml","svg");
$("dna").onclick=()=>download(JSON.stringify({dna:current,generation},null,2),"application/json","json");
$("import").onchange=async()=>{const token=++importToken,file=$("import").files[0];if(!file)return;try{if(file.size>16384)throw new Error("size");const item=parseDesign(await file.text());if(token!==importToken)return;if(change(item.dna,item.generation))status("DNAから作品を復元しました。");}catch{if(token===importToken)status("無効なDNAファイルです。");}finally{if(token===importToken)$("import").value="";}};
$("png").onclick=async()=>{const d={...current};let url;$("png").disabled=true;try{url=URL.createObjectURL(new Blob([svg(d)],{type:"image/svg+xml"}));const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url;});const canvas=document.createElement("canvas");canvas.width=canvas.height=1440;const ctx=canvas.getContext("2d");if(!ctx)throw new Error("canvas");ctx.drawImage(img,0,0,1440,1440);const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw new Error("PNG");download(blob,"image/png","png",d.seed);status("PNGを出力しました。");}catch{status("PNG出力に失敗しました。SVGをお試しください。");}finally{if(url)URL.revokeObjectURL(url);$("png").disabled=false;}};
render();renderCollection();
