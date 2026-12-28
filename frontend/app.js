const $=id=>document.getElementById(id);
let schemes,questions,saved={},filter='',ready=new Set(),expanded=new Set(),seq=0,queryId=0;
const statusText=['शुरुआती शर्तें मिलीं','जानकारी अधूरी है','कुछ शर्तें नहीं मिलीं'];
async function api(route,method='GET',body){
 const r=await fetch('/api/'+route,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 if(!r.ok)throw Error(r.status===409?'सूची दूसरी जगह बदल गई है। पेज दोबारा खोलें।':'अनुरोध पूरा नहीं हुआ। अपनी जानकारी जाँचें।');
 return r.json()
}
function showError(err){return err instanceof TypeError?'सर्वर से संपर्क नहीं हुआ। Start.bat चलाएँ और पेज दोबारा खोलें।':err.message}
function make(tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
function makeQuestions(){
 for(const [key,[label,scope,options]] of Object.entries(questions)){
  const l=make('label',label);l.dataset.scope=scope;
  const select=make('select');select.id=key;select.add(new Option('पता नहीं / छोड़ें',''));
  for(const [name,value] of options||[['हाँ','y'],['नहीं','n']])select.add(new Option(name.trim(),value));
  l.append(select);$('questions').append(l)
 }
}
function ticks(k){return schemes[k].docs.map((_,i)=>i).filter(i=>ready.has(k+i))}
function clearTicks(k){schemes[k].docs.forEach((_,i)=>ready.delete(k+i))}
function historyList(){
 $('history').replaceChildren();
 const entries=Object.entries(saved);
 if(!entries.length)$('history').textContent='अभी कोई सूची सेव नहीं है। नीचे कागज़ात की सूची खोलें।';
 for(const [k,v] of entries){
  const row=make('div','','row'),open=make('button',schemes[k].title+' · '+v.checked.length+'/'+schemes[k].docs.length);
  open.onclick=async()=>{
   if(ticks(k).length&&JSON.stringify(ticks(k))!==JSON.stringify(v.checked)&&!confirm('बिना सेव किए हुए टिक बदलकर पुरानी सूची खोलें?'))return;
   clearTicks(k);v.checked.forEach(i=>ready.add(k+i));expanded.add(k);$('q').value='';
   await choose(k,'सेव किए हुए टिक खोले गए। पात्रता के लिए अपने जवाब भरें।');
   $('card-'+k)?.scrollIntoView({behavior:'smooth'})
  };
  const del=make('button','हटाएँ');del.setAttribute('aria-label',schemes[k].title+' की सेव सूची हटाएँ');
  del.onclick=async()=>{
   if(!confirm('इस कंप्यूटर से '+schemes[k].title+' की सेव सूची हटाएँ?'))return;
   del.disabled=true;
   try{
    await api('lists/'+k+'?revision='+encodeURIComponent(v.revision),'DELETE');
    delete saved[k];clearTicks(k);historyList();await draw();$('connection').textContent='सूची हटा दी गई।'
   }catch(e){$('connection').textContent=showError(e);del.disabled=false}
  };
  row.append(open,make('small',new Date(v.revision).toLocaleString('hi-IN')),del);$('history').append(row)
 }
}
function cardFor({key,missing,fail,pass,rank}){
 const s=schemes[key],card=make('article');card.id='card-'+key;
 card.append(make('span',statusText[rank],'pill '+['match','','miss'][rank]),make('h2',s.title),make('p',s.about));
 for(const [heading,values] of [['इन शर्तों से मेल नहीं मिला',fail],['अभी जाँचें',missing],['मेल खाती शर्तें',pass]]){
  if(values.length){const p=make('p');p.append(make('b',heading),make('br'),values.join(' • '));card.append(p)}
 }
 card.append(make('div',s.note,'note'));
 const d=make('details'),summary=make('summary'),save=make('button','सूची सेव करें','primary'),msg=make('small');
 msg.setAttribute('role','status');d.append(summary);d.open=expanded.has(key)||filter===key;
 d.ontoggle=()=>{if(d.isConnected)d.open?expanded.add(key):expanded.delete(key)};
 function progress(){
  const list=ticks(key);summary.textContent='कागज़ात तैयार · '+list.length+'/'+s.docs.length;
  msg.textContent=saved[key]?(JSON.stringify(list)===JSON.stringify(saved[key].checked)?'सेव की गई सूची से मेल खाती है।':'सेव किए टिक अलग हैं।'):'अभी सेव नहीं है।'
 }
 s.docs.forEach((doc,i)=>{
  const l=make('label','','doc'),box=make('input');box.type='checkbox';box.checked=ready.has(key+i);
  box.onchange=()=>{box.checked?ready.add(key+i):ready.delete(key+i);progress();draw(true)};l.append(box,doc);d.append(l)
 });
 progress();
 save.onclick=async()=>{
  save.disabled=true;
  try{
   const checked=ticks(key);
   saved[key]=await api('lists/'+key,'PUT',{checked,revision:saved[key]?.revision||''});
   historyList();progress();$('connection').textContent='सूची सेव हुई · '+s.title
  }catch(e){msg.textContent=showError(e)}finally{save.disabled=false}
 };
 const line=make('div','','row saveLine');line.append(save,msg);
 d.append(make('small','यह शुरुआती सूची है। पोर्टल पर पूरी सूची की पुष्टि करें।'),line);card.append(d);
 card.append(make('div','','plan'));
 for(const [label,url] of s.links.slice(0,-1)){const a=make('a',label+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';card.append(a)}
 return card
}
function showPlans(result){
 $('trace').replaceChildren();
 result.trace.forEach(({name,text},i)=>{
  const step=make('div');step.append(make('b','0'+(i+1)+' · '+name),make('p',text));$('trace').append(step)
 });
 for(const [key,plan] of Object.entries(result.plans)){
  const block=$('card-'+key).querySelector('.plan'),steps=make('ol');
  for(const line of plan.steps)steps.append(make('li',line));
  block.replaceChildren(make('b','अब क्या करें?'),steps);
  for(const [label,items] of [['टिक लगा है',plan.ready],['अभी जाँचें',plan.pending]]){
   if(!items.length)continue;
   const list=make('ul');for(const doc of items)list.append(make('li',doc));
   block.append(make('small',label+' · '+items.length),list)
  }
  const a=make('a',plan.portal[0]+' ↗');a.href=plan.portal[1];a.target='_blank';a.rel='noopener noreferrer';block.append(a)
 }
}
async function draw(onlyTicks=false){
 const token=++seq;
 $('trace').replaceChildren();$('flowState').textContent='जाँच जारी है…';
 for(const panel of document.querySelectorAll('.plan'))panel.textContent='जाँच जारी है…';
 for(const l of $('questions').children)l.hidden=!!filter&&!l.dataset.scope.includes(filter);
 for(const b of $('chips').children)b.setAttribute('aria-pressed',String(b.dataset.key===filter));
 const age=$('age');$('print').disabled=true;
 if(!age.validity.valid){$('flowState').textContent='सही उम्र भरें';$('results').replaceChildren();$('count').textContent='0 से 120 तक पूरी उम्र भरें।';return}
 const form={age:age.value===''?null:age.valueAsNumber};
 for(const k of Object.keys(questions))if(!$(k).parentElement.hidden)form[k]=$(k).value;
 try{
  const checked={};
  for(const key of Object.keys(schemes))if(!filter||key===filter)checked[key]=ticks(key);
  const result=await api('guide','POST',{scheme:filter||null,profile:form,checked});
  if(token!==seq)return;
  const rows=result.matches;
  $('count').textContent=rows.length+' विकल्प';
  if(!onlyTicks || rows.length!==$('results').children.length || !rows.every(r=>$('card-'+r.key)))$('results').replaceChildren(...rows.map(cardFor));
  showPlans(result);$('flowState').textContent='5 चरण पूरे हुए';$('print').disabled=false
 }catch(e){if(token===seq){$('flowState').textContent='जाँच नहीं हो सकी';$('results').replaceChildren();$('count').textContent=showError(e)}}
}
function choose(k,msg=''){queryId++;filter=k;$('answer').textContent=msg;return draw()}
async function init(){
 if(location.protocol==='file:'){$('answer').textContent='Phase 7 के लिए Start.bat खोलें और http://127.0.0.1:8786/ पर जाएँ।';return}
 try{
  ({questions,schemes}=await api('catalog'));saved=await api('lists');makeQuestions();historyList();
  initVoice();
  $('connection').textContent='स्थानीय डेटाबेस जुड़ा है';
  $('profile').oninput=()=>draw();
  $('chips').onclick=e=>{if(e.target.tagName==='BUTTON'){$('q').value='';choose(e.target.dataset.key)}};
  $('search').onsubmit=async e=>{
   e.preventDefault();const token=++queryId,query=$('q').value.trim();
   if(!query)return choose('');
   try{const {key}=await api('search','POST',{query});if(token!==queryId)return;
    choose(key||'',key?'संभावित मिलान — '+schemes[key].title:'एक स्पष्ट मिलान नहीं मिला। नीचे दिए विकल्पों में से चुनें।')
   }catch(err){$('answer').textContent=showError(err)}
  };
  $('reset').onclick=()=>{
   expanded.clear();ready.clear();$('age').value='';$('q').value='';
   for(const k of Object.keys(questions))$(k).value='';
   choose('','फ़ॉर्म साफ़ हुआ। सेव की गई सूचियाँ ऊपर से अलग से हटा सकते हैं।')
  };
  $('print').onclick=()=>{document.querySelectorAll('details').forEach(d=>d.open=true);window.print()};
  await draw()
 }catch(err){$('connection').textContent=showError(err)}
}
init()
