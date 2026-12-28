'use strict';
const el=id=>document.getElementById(id);
const base=new URL('vendor/',location.href).href;
let rows=[],report='',worker,session=0;
function add(parent,tag,text=''){
  const node=document.createElement(tag);
  node.textContent=text;
  parent.append(node);
  return node;
}
function clearAll(){
  session++;
  worker?.terminate();
  worker=null;
  rows=[];report='';
  el('files').value='';
  el('result').hidden=true;
  for(const id of ['matches','missing','note','cards'])el(id).replaceChildren();
  el('status').textContent='जाँच साफ़ कर दी गई।';
  el('choose').disabled=el('demo').disabled=el('lang').disabled=false;
}
function summary(){
  if(!rows.length)return;
  el('matches').replaceChildren();
  const lines=['सरकारी साथी • निजी जाँच',el('scheme').selectedOptions[0].textContent];
  for(const [key,title] of [['name','नाम'],['dob','जन्मतिथि']]){
    const [style,status,count]=compare(rows,key);
    const msg=title+' • '+status+' ('+count+' पेज पढ़े)';
    add(el('matches'),'b',msg).className=style;
    lines.push(msg);
  }
  const [needed,note]=lists[el('scheme').value];
  const missing=needed.filter(t=>!rows.some(r=>r.type===t)).map(t=>types[t]);
  el('missing').textContent=!needed.length?'':missing.length?'पहचान में नहीं आए • '+missing.join(', '):'सूची के सभी प्रकार पहचाने गए।';
  el('note').textContent=note;
  lines.push(el('missing').textContent,note);
  rows.forEach((r,i)=>lines.push('पेज '+(i+1)+' • '+types[r.type]+(r.edited?' • संशोधित':'')));
  lines.push('OCR या हाथ से सुधारी गई जानकारी पर आधारित। मूल दस्तावेज़ देखें। सरकारी सत्यापन नहीं।');
  report=lines.join('\r\n');
}
function card(row,i){
  const panel=add(el('cards'),'section');
  add(panel,'h2','पेज '+(i+1)+'  /  '+row.label);
  const kind=add(panel,'select');
  kind.setAttribute('aria-label','पेज '+(i+1)+' का प्रकार');
  for(const [k,v] of Object.entries(types))kind.add(new Option(v,k));
  kind.value=row.type;
  kind.onchange=()=>{row.type=kind.value;row.edited=true;summary()};
  const masked=add(panel,'p');
  const update=()=>masked.textContent='नाम '+(row.name.trim()?'••••':'नहीं मिला')+'   /   जन्मतिथि '+(date(row.dob)?'••/••/••••':row.dob?'अमान्य':'नहीं मिली');
  update();
  const details=add(panel,'details');
  add(details,'summary','निजी जानकारी दिखाएँ और सुधारें');
  const fields=add(details,'div');fields.className='row';
  for(const [key,label] of [['name','नाम'],['dob','जन्मतिथि (DD/MM/YYYY)']]){
    const input=add(add(fields,'label',label),'input');
    input.autocomplete='off';input.spellcheck=false;input.maxLength=100;
    input.value=row[key];
    input.oninput=()=>{row[key]=input.value;row.edited=true;update();summary()};
  }
  const raw=add(details,'details');
  add(raw,'summary','पूरा OCR टेक्स्ट देखें • निजी अंक भी दिख सकते हैं');
  add(raw,'pre',row.text||'कोई टेक्स्ट नहीं मिला');
  details.ontoggle=()=>{if(!details.open)raw.open=false};
}
function page(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(width);canvas.height=Math.ceil(height);
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,width,height);
  return canvas;
}
function demo(i){
  const c=page(1450,480),ctx=c.getContext('2d');
  ctx.fillStyle='#111';ctx.font='48px Arial, sans-serif';
  const lines=['SAMPLE  /  PRACTICE ONLY',i?'Residence Certificate':'Class 10 Certificate','Name: Tara Demo',i?'DOB: 21/06/2001':'DOB: 12/06/2001'];
  lines.forEach((s,j)=>ctx.fillText(s,70,90+j*100));
  return c;
}
async function read(files){
  clearAll();
  const token=session;
  const current=()=>token===session;
  const result=[];
  let error='फ़ाइल पढ़ी नहीं जा सकी। साफ़ फोटो या बिना पासवर्ड की PDF चुनें।';
  if(files && (!files.length||files.length>6||files.some(f=>!f.size||f.size>10*1024*1024))){
    el('status').textContent='1 से 6 फ़ाइलें चुनें। हर फ़ाइल 10 MB तक और ख़ाली न हो।';return;
  }
  el('choose').disabled=el('demo').disabled=el('lang').disabled=true;
  el('status').textContent='स्थानीय OCR शुरू हो रहा है…';
  const limit=()=>{error='कुल 6 पेज तक चुनें।';throw Error()};
  try{
    const engine=await Tesseract.createWorker(files?el('lang').value.split('+'):['eng'],1,{
      workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.wasm.js',
      langPath:base.slice(0,-1),cacheMethod:'none',workerBlobURL:false,
      logger:m=>{if(current()&&m.status==='recognizing text')el('status').textContent='पेज '+(result.length+1)+' पढ़ रहे हैं • '+Math.round(m.progress*100)+'%'}
    });
    if(!current()){engine.terminate();return}
    worker=engine;
    await engine.setParameters({tessedit_pageseg_mode:'6'});
    async function scan(canvas,label){
      if(!current())throw Error();
      const {data}=await engine.recognize(canvas);
      canvas.width=canvas.height=1;
      result.push({...extract(data.text),text:data.text,label});
    }
    if(!files){
      for(let i=0;i<2;i++)await scan(demo(i),'अभ्यास '+(i+1));
    }else for(const [i,file] of files.entries()){
      const label='फ़ाइल '+(i+1);
      if(result.length>=6)limit();
      if(/\.pdf$/i.test(file.name)){
        const pdf=await import('./vendor/pdf.min.mjs');
        pdf.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';
        const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,maxImageSize:24000000});
        try{
          const doc=await task.promise;
          if(doc.numPages+result.length>6)limit();
          for(let n=1;n<=doc.numPages;n++){
            const p=await doc.getPage(n),v=p.getViewport({scale:1});
            const viewport=p.getViewport({scale:2000/Math.max(v.width,v.height)});
            const c=page(viewport.width,viewport.height);
            await p.render({canvasContext:c.getContext('2d'),viewport}).promise;
            await scan(c,label+' • '+n);p.cleanup();
          }
        }finally{await task.destroy()}
      }else{
        if(!/\.(jpe?g|png|webp)$/i.test(file.name))throw Error();
        const img=await createImageBitmap(file);
        if(img.width*img.height>24000000){img.close();error='24 मेगापिक्सेल तक की फोटो चुनें।';throw Error()}
        const scale=Math.min(2,2000/Math.max(img.width,img.height));
        const c=page(img.width*scale,img.height*scale);
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
        await scan(c,label);
      }
    }
    if(!current())return;
    rows=result;
    rows.forEach(card);summary();
    el('result').hidden=false;
    el('status').textContent=(files?'':'अभ्यास • ')+rows.length+' पेज पढ़े गए। नीचे हर पेज की जानकारी मूल से मिलाएँ।';
  }catch(e){
    if(current()){clearAll();el('status').textContent=error}
  }finally{
    if(current()){
      worker?.terminate();worker=null;
      el('choose').disabled=el('demo').disabled=el('lang').disabled=false;
    }
  }
}
el('choose').onclick=()=>el('files').click();
el('files').onchange=()=>{if(el('files').files.length)read([...el('files').files])};
el('demo').onclick=()=>read(null);
el('scheme').onchange=summary;
el('clear').onclick=clearAll;
window.addEventListener('pagehide',clearAll);
el('download').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF',report],{type:'text/plain;charset=utf-8'}));
  link.download='Saathi-review.txt';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
};
