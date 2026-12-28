if(location.protocol!=='file:'){
 const root='/api/documents';
 let library=[],busy=false;
 const status=$('docStatus'),selector=$('doc');
 async function request(path,options){
  const r=await fetch(root+path,options);
  const data=await r.json();
  if(!r.ok)throw Error(typeof data.detail==='string'?data.detail:'फ़ाइल या सवाल की जाँच करें।');
  return data
 }
 async function task(message,fn){
  if(busy)return;
  busy=true;status.textContent=message;
  const controls=document.querySelectorAll('#knowledge input,#knowledge button,#knowledge select');
  controls.forEach(n=>n.disabled=true);
  try{status.textContent=await fn()||''}
  catch(e){status.textContent=e instanceof TypeError?'सर्वर से संपर्क नहीं हुआ।':e.message}
  finally{busy=false;controls.forEach(n=>n.disabled=false)}
 }
 function clearChat(){
  $('chat').replaceChildren();$('clearChat').hidden=true;$('question').value='';
 }
 function selected(){
  clearChat();status.textContent='';
  const doc=library.find(d=>d.id===Number(selector.value));
  $('library').hidden=!doc;
  if(!doc)return;
  $('openPdf').href=root+'/'+doc.id+'/pdf';
  $('info').textContent=doc.pages+' पेज · '+(doc.model||'शब्दों और समान अर्थ वाले शब्दों से खोज')+
   (doc.skipped.length?' · इन पेजों पर पाठ नहीं मिला — '+doc.skipped.join(', '):'');
  $('ideas').hidden=doc.name!=='Library-Demo.pdf'
 }
 async function refresh(id){
  library=await request('');selector.replaceChildren();
  for(const d of library)selector.add(new Option('#'+d.id+' · '+d.name,d.id));
  if(id)selector.value=id;
  selected()
 }
 async function add(file){
  if(file.size>12*1024*1024)throw Error('12 MiB तक की फ़ाइल चुनें।');
  const body=new FormData();body.append('file',file);
  const result=await request('',{method:'POST',body});
  await refresh(result.id);return result.duplicate?'यह PDF पहले से सेव है।':'PDF तैयार है। अब सवाल पूछें।'
 }
 $('pick').onclick=()=>$('upload').click();
 $('upload').onchange=e=>{
  const file=e.target.files[0];e.target.value='';
  if(file)task('पेज पढ़े जा रहे हैं…',()=>add(file))
 };
 $('demoPdf').onclick=()=>task('उदाहरण खोला जा रहा है…',async()=>{
  const r=await fetch('/example.pdf');if(!r.ok)throw Error('उदाहरण नहीं खुला।');
  return add(new File([await r.blob()],'Library-Demo.pdf',{type:'application/pdf'}))
 });
 selector.onchange=selected;
 $('clearChat').onclick=()=>{clearChat();status.textContent='बातचीत साफ़ हुई। PDF सेव है।'};
 $('remove').onclick=()=>{
  if(confirm('चुनी हुई PDF और उसका खोज इंडेक्स इस कंप्यूटर से हटाएँ?')){
   task('हटाया जा रहा है…',async()=>{await request('/'+selector.value,{method:'DELETE'});await refresh();return 'PDF हटा दी गई।'})
  }
 };
 $('ideas').onclick=e=>{
  if(e.target.tagName==='BUTTON'){$('question').value=e.target.textContent;$('ask').requestSubmit()}
 };
 $('ask').onsubmit=e=>{
  e.preventDefault();const question=$('question').value.trim(),id=selector.value;
  if(!question||!id)return;
  task('चुनी हुई PDF में खोज रहे हैं…',async()=>{
   const r=await request('/'+id+'/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question})});
   const card=make('article');
   card.append(make('b',question));
   if(r.summary){
    card.append(make('p','AI सारांश · पेज '+r.summary.pages.join(', ')),make('blockquote',r.summary.answer))
   }else if(r.chat_configured&&r.sources.length){
    card.append(make('small','AI सारांश उपलब्ध नहीं हुआ। मूल अंश नीचे है।'))
   }
   if(r.sources.length)card.append(make('p','सबसे नज़दीकी अंश · पेज '+r.sources[0].page));
   card.append(make('blockquote',r.answer));
   for(const s of r.sources){
    const link=make('a',r.document+' · पेज '+s.page+' खोलें ↗');
    link.href=root+'/'+id+'/pdf#page='+s.page;link.target='_blank';link.rel='noopener noreferrer';
    const d=make('details');d.append(make('summary','पेज '+s.page+' का पूरा खोज अंश'),make('p',s.text));
    card.append(link,d)
   }
   $('chat').prepend(card);$('question').value='';$('clearChat').hidden=false;
   return r.sources.length?'मूल पेज और जारी होने की तारीख जाँचें।':'दूसरा सवाल पूछ सकते हैं।'
  })
 };
 task('सेव की गई PDF देख रहे हैं…',async()=>{await refresh()})
}
