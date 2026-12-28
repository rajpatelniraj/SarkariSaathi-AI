'use strict';
const $=id=>document.getElementById(id);
const stages={draft:'तैयारी',submitted:'जमा हुआ',review:'जाँच जारी',correction:'सुधार चाहिए',approved:'स्वीकृत',rejected:'अस्वीकृत'};
const documents={income:'आय प्रमाणपत्र',residence:'निवास प्रमाणपत्र',caste:'जाति प्रमाणपत्र',other:'अन्य'};
let schemes={},username='',register=false,generation=0;
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('saathi-accounts'):null;
function options(id,map){for(const [k,v] of Object.entries(map))$(id).add(new Option(v,k))}
function add(parent,tag,text,cls=''){
 const node=document.createElement(tag);node.textContent=text;node.className=cls;parent.append(node);return node;
}
function reset(){
 generation++;username='';
 for(const id of ['apps','dates','users','who','past','soon','total','notice'])$(id).replaceChildren();
 for(const f of document.forms)f.reset();
 $('home').hidden=$('logout').hidden=$('admin').hidden=true;$('auth').hidden=false;
}
async function api(path,method='GET',body){
 const headers={'Content-Type':'application/json'};
 if(username)headers['X-Saathi-User']=username;
 const r=await fetch('/api/account/'+path,{method,headers,body:JSON.stringify(body),cache:'no-store'});
 if(!r.ok){
   if(r.status===401 && path!=='login')reset();
   throw Error(({401:path==='login'?'लॉगिन नहीं हुआ। यूज़रनेम, पासवर्ड या खाते की स्थिति जाँचें।':'फिर से लॉग इन करें।',403:'एडमिन अनुमति चाहिए।',409:'यह नाम या बदलाव उपलब्ध नहीं है।',422:'जानकारी का प्रारूप जाँचें।',429:'पाँच मिनट बाद कोशिश करें।'})[r.status]||'जानकारी अपडेट नहीं हुई। फिर कोशिश करें।');
 }
 return r.json();
}
async function work(fn){
 $('notice').textContent='';
 try{await fn()}catch(e){$('notice').textContent=e instanceof TypeError?'सर्वर से कनेक्शन जाँचें।':e.message;$('notice').scrollIntoView({block:'nearest'})}
}
const format=d=>d.slice(0,10).split('-').reverse().join('/');
function controls(div,kind,row,edit){
 add(div,'button','बदलें').onclick=edit;
 add(div,'button','हटाएँ').onclick=()=>{if(confirm('यह एंट्री हटाएँ?'))work(async()=>{await api(kind+'/'+row.id,'DELETE');await load()})};
}
async function load(first=false){
 const token=++generation;
 let data;
 try{data=await api('dashboard')}catch(e){if(first&&e.message==='फिर से लॉग इन करें।')return;throw e}
 if(token!==generation)return;
 username=data.username;
 $('auth').hidden=true;$('home').hidden=$('logout').hidden=false;
 $('who').textContent=username+'  /  '+format(data.today)+'  •  भारतीय समय';
 $('total').textContent=data.applications.length;
 $('soon').textContent=data.reminders.filter(r=>r.days>=0&&r.days<=30).length;
 $('past').textContent=data.reminders.filter(r=>r.days<0).length;
 for(const id of ['apps','dates','users'])$(id).replaceChildren();
 for(const a of data.applications){
   const div=add($('apps'),'div','','item');
   add(div,'b',schemes[a.scheme]);add(div,'span',stages[a.stage]+' • '+format(a.updated));add(div,'br','');
   controls(div,'applications',a,()=>{$('scheme').value=a.scheme;$('stage').value=a.stage;$('stage').focus()});
 }
 for(const r of data.reminders){
   const div=add($('dates'),'div','','item');
   add(div,'b',documents[r.document]+' • '+format(r.expiry));
   add(div,'span',r.days<0?(-r.days)+' दिन पहले समाप्त':r.days===0?'आज अंतिम दिन':r.days+' दिन बाकी','tag '+(r.days<0?'late':r.days<=30?'near':''));
   add(div,'br','');controls(div,'reminders',r,()=>{$('document').value=r.document;$('expiry').value=r.expiry;$('expiry').focus()});
 }
 $('admin').hidden=!data.admin;
 if(data.admin){
   const users=await api('admin/users');
   if(token!==generation)return;
   for(const u of users){
     const div=add($('users'),'div','','item row');
     add(div,'b',u.username+' • '+(u.admin?'एडमिन':u.active?'सक्रिय':'रोका हुआ'));
     if(!u.admin)add(div,'button',u.active?'खाता रोकें':'फिर चालू करें').onclick=()=>{
       if(confirm(u.username+' का खाता '+(u.active?'रोकें?':'चालू करें?')))work(async()=>{await api('admin/users/'+u.id,'PATCH',{active:!u.active});await load()});
     };
   }
 }
}
$('mode').onclick=()=>{
 register=!register;
 $('password').value='';$('password').autocomplete=register?'new-password':'current-password';
 $('submit').textContent=$('formTitle').textContent=register?'खाता बनाएँ':'लॉग इन करें';
 $('mode').textContent=register?'पहले से खाता है? लॉग इन करें':'नया खाता बनाएँ';$('notice').textContent='';
};
$('credentials').onsubmit=e=>{
 e.preventDefault();
 work(async()=>{
   $('submit').disabled=true;
   try{await api(register?'register':'login','POST',{username:$('username').value,password:$('password').value})}
   finally{$('password').value='';$('submit').disabled=false}
   if(register)$('mode').click();
   channel?.postMessage('changed');await load();
 });
};
$('track').onsubmit=e=>{e.preventDefault();work(async()=>{await api('applications','PUT',{scheme:$('scheme').value,stage:$('stage').value});await load()})};
$('remind').onsubmit=e=>{e.preventDefault();work(async()=>{await api('reminders','PUT',{document:$('document').value,expiry:$('expiry').value});await load()})};
$('logout').onclick=()=>work(async()=>{await api('logout','POST');reset();channel?.postMessage('changed')});
$('refresh').onclick=()=>work(()=>load());
if(channel)channel.onmessage=()=>{reset();location.reload()};
window.addEventListener('pagehide',reset);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&username)work(()=>load())});
work(async()=>{
 const catalog=await (await fetch('/api/catalog')).json();
 for(const [k,v] of Object.entries(catalog.schemes))schemes[k]=v.title;
 options('scheme',schemes);options('stage',stages);options('document',documents);
 await load(true);
});
