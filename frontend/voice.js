'use strict';
function voiceIntent(text, catalog, last=''){
  const s=text.toLowerCase().normalize('NFC').replace(/़/g,'').replace(/[^\p{L}\p{M}\d]+/gu,' ').trim();
  if(!s)return {action:'help'};
  if(/[0-9०-९]{4}|ओटीपी|otp|खाता नंबर|आधार नंबर/.test(s))return {action:'private'};
  if(/दस्तावेज (जाँच|जांच)|कागज (जाँच|जांच|मिल)|स्कैन|ओसीआर|ocr|document check/.test(s))return {action:'review'};
  if(/पी डी एफ|पीडीएफ|pdf|लाइब्रेरी/.test(s))return {action:'knowledge'};
  if(/सेव की|मेरी सूची|हमार सूची|सहेज|saved/.test(s))return {action:'saved'};
  if(/सभी योजना|सगरी योजना|सब योजना|all schemes/.test(s))return {action:'all'};
  if(/मदद|help|का पूछीं/.test(s))return {action:'help'};
  const docs=/कागज|कागद|दस्तावेज|डॉक्यूमेंट|paper|document|kag[ajz]|kaag/.test(s);
  const clues={k:/कौशल|युवा|कंप्यूटर|कम्प्यूटर|ट्रेनिंग|सिखे|सीखे|हुनर|प्रशिक्षण|computer|training|kaushal|yuwa/,
    p:/बुढौती|बुढवा|बुढिया|बुजुर्ग|पेनशन|पेंशन|बुढापा|वृद्ध|budha|penson/,
    e:/मजदूर|मजूरी|मजदूरी|ई ?श्रम|श्रमिक|लेबर|दिहाडी|मजदुर|मजूर|maj[du]|maz[d]|labor/};
  const words=new Set(s.split(' '));
  const keys=Object.keys(catalog).filter(k=>clues[k]?.test(s)||catalog[k].keywords.normalize('NFC').replace(/़/g,'').split(/\s+/).some(word=>words.has(word)));
  if(keys.length>1)return {action:'ambiguous'};
  const key=keys[0]||(docs?last:'');
  return key?{action:'scheme',key,docs}:{action:'help'};
}
if(typeof module!=='undefined')module.exports=voiceIntent;

function initVoice(){
  const Rec=window.SpeechRecognition||window.webkitSpeechRecognition;
  const synth=window.speechSynthesis;
  const bho=()=>$('dialect').value==='bho';
  const say=(hi,b)=>bho()?b:hi;
  let active=null,talk=null,target='',timer;
  const state=t=>$('micState').textContent=t;
  function stopAudio(){
    talk=null;
    synth?.cancel();
    $('silence').hidden=true;
    $('soundState').textContent='';
  }
  function resetAnswer(){
    stopAudio();$('response').hidden=true;target='';
    $('vTitle').textContent=$('vBody').textContent='';
  }
  function endMic(message){
    clearTimeout(timer);
    const current=active;active=null;
    if(current)try{current.abort()}catch{}
    $('mic').setAttribute('aria-pressed','false');
    $('mic').textContent=say('माइक शुरू करें','बोलीं');
    $('heard').readOnly=false;$('runVoice').disabled=false;
    state(message);
  }
  function configure(){
    resetAnswer();
    $('heard').value='';
    $('mic').disabled=!Rec;
    $('runVoice').textContent=say('जवाब दिखाएँ','जवाब देखीं');
    $('speak').textContent=say('जवाब सुनें','जवाब सुनीं');
    $('heard').placeholder=say('बोलें या यहाँ लिखें','बोलीं भा इहाँ लिखीं');
    endMic(!Rec?'इस ब्राउज़र में माइक से लिखने की सुविधा नहीं मिली। लिखें या उदाहरण चुनें।':
      say('बोलने के बाद शब्द जाँचें और जवाब दिखाएँ दबाएँ।','माइक हिंदी में सुनेला। बोलला के बाद लिखल बात जाँच के जवाब देखीं।'));
    const prompts=bho()?['मजदूर कार्ड खातिर का कागज चाहीं','बुढ़ौती पेंशन बताईं','कंप्यूटर कहाँ सीखीं','हमार सूची खोलीं','कागज जाँच खोलीं']:
      ['ई-श्रम के दस्तावेज़','वृद्धजन पेंशन','युवा प्रशिक्षण','मेरी सूची खोलें','PDF खोलें'];
    $('samples').replaceChildren();
    for(const text of prompts){
      const btn=make('button',text);
      btn.onclick=()=>{endMic('');$('heard').value=text;run()};
      $('samples').append(btn);
    }
  }
  $('mic').onclick=()=>{
    if(active)return endMic('माइक बंद हुआ।');
    resetAnswer();
    try{
      const r=new Rec();active=r;r.lang='hi-IN';r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
      $('mic').textContent='माइक रोकें';$('mic').setAttribute('aria-pressed','true');
      $('heard').readOnly=true;$('runVoice').disabled=true;
      state('माइक की अनुमति दें।');
      r.onstart=()=>{if(active===r)state(say('सुन रहा हूँ…','बोलीं, सुनत बानी…'))};
      r.onresult=e=>{
        if(active!==r)return;
        const txt=e.results[0][0].transcript.trim().slice(0,180);
        $('heard').value=txt;
        endMic(say('शब्द जाँचकर जवाब दिखाएँ दबाएँ।','लिखल बात जाँच के जवाब देखीं।'));
        $('heard').focus();
      };
      r.onerror=e=>{
        if(active!==r)return;
        const msg={'not-allowed':'माइक की अनुमति नहीं मिली।','service-not-allowed':'आवाज़ सेवा की अनुमति नहीं मिली।','audio-capture':'माइक नहीं मिला।',network:'आवाज़ सेवा से संपर्क नहीं हुआ।'};
        endMic((msg[e.error]||'आवाज़ समझ नहीं आई।')+' लिखें या उदाहरण चुनें।');
      };
      r.onend=()=>{if(active===r)endMic('आवाज़ नहीं मिली। फिर कोशिश करें या लिखें।')};
      timer=setTimeout(()=>{if(active===r)endMic('माइक का समय पूरा हुआ। फिर कोशिश करें।')},20000);
      r.start();
    }catch{endMic('माइक शुरू नहीं हुआ। लिखें या उदाहरण चुनें।')}
  };
  function run(){
    if(active)return;
    resetAnswer();
    const {action,key,docs}=voiceIntent($('heard').value,schemes,filter);
    let title='',body='';
    const nav={
      knowledge:['योजना की PDF','सिर्फ़ सार्वजनिक योजना निर्देश चुनें।','खाली सार्वजनिक योजना के कागज चुनीं।'],
      saved:['मेरी सेव की गई सूचियाँ','इस कंप्यूटर पर रखी सूचियाँ देखें।','एह कंप्यूटर पर राखल सूची देखीं।'],
      review:['निजी दस्तावेज़ जाँच','अगले पेज पर कागज़ों का मिलान करें।','अगिला पन्ना पर कागज मिलाईं।'],
      all:['सभी योजनाएँ','नीचे सभी योजनाएँ देखें।','नीचे सगरी योजना देखीं।']
    };
    if(action==='scheme'){
      const scheme=schemes[key];
      title=scheme.title;
      const about={
        e:'ई असंगठित कामगार लोग के पंजीकरण ह। पंजीकरण से पइसा मिले के गारंटी नइखे।',
        k:'एह में नौजवान लोग के कंप्यूटर, बातचीत आ व्यवहार के प्रशिक्षण मिलेला।',
        p:'ई बिहार में साठ बरिस भा ओकरा से अधिक उमिर वाला लोग खातिर पेंशन योजना ह।'};
      body=docs?say('सूची में ये कागज़ और शर्तें हैं। ','सूची में ई कागज आ शर्त बा। ')+scheme.docs.join('। ')+ '।':say(scheme.about,about[key]);
      body+=say(' विभाग से पुष्टि करें।',' विभाग से पक्का कर लीं।');
      $('q').value=title;choose(key,title);target='results';
    }else if(nav[action]){
      const [heading,h,b]=nav[action];title=heading;body=say(h,b);target=action;
      if(action==='all'){$('q').value='';choose('');target='results'}
    }else if(action==='private'){
      $('heard').value='';title='निजी जानकारी हटाई गई';body='केवल योजना का नाम या सामान्य सवाल पूछें।';
    }else{
      title=action==='ambiguous'?'एक बार में एक योजना चुनें':say('ऐसे पूछें','एह तरह से पूछीं');
      body=say('मजदूर कार्ड के लिए कौन से कागज़ चाहिए? या कहें, सभी योजनाएँ दिखाएँ।','मजदूर कार्ड खातिर का कागज चाहीं? भा कहीं, सगरी योजना देखाईं।');
    }
    $('vTitle').textContent=title;$('vBody').textContent=body;
    $('jump').hidden=!target;$('jump').textContent=target==='review'?'जाँच खोलें →':'नीचे देखें ↓';
    $('response').hidden=false;
    state(say('जवाब तैयार है।','जवाब तइयार बा।'));
  }
  $('jump').onclick=()=>{
    stopAudio();
    if(target==='review')location.assign('/review/');
    else if(target)$(target).scrollIntoView({block:'start'});
  };
  $('speak').onclick=()=>{
    stopAudio();
    const info=$('soundState');
    const failure=()=>{info.textContent='आवाज़ नहीं चल सकी। डिवाइस की हिंदी आवाज़ जाँचें या लिखा जवाब पढ़ें।';$('silence').hidden=true};
    if(!synth||!window.SpeechSynthesisUtterance)return failure();
    try{
      const u=new SpeechSynthesisUtterance($('vTitle').textContent+'। '+$('vBody').textContent);
      talk=u;
      const voices=synth.getVoices();
      const find=lang=>voices.find(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);
      const native=bho()&&find('bho'),voice=native||find('hi');
      if(voice)u.voice=voice;
      u.lang=voice?.lang||'hi-IN';u.rate=.92;
      info.textContent=bho()&&!native?'भोजपुरी पाठ हिंदी आवाज़ में पढ़ने की कोशिश हो रही है।':'आवाज़ शुरू हो रही है…';
      $('silence').hidden=false;
      u.onend=()=>{if(u===talk){info.textContent='पूरा हुआ।';$('silence').hidden=true;talk=null}};
      u.onerror=()=>{if(u===talk)failure()};
      synth.speak(u);
    }catch{failure()}
  };
  $('silence').onclick=stopAudio;
  $('heard').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)run()};
  $('heard').oninput=resetAnswer;
  $('runVoice').onclick=run;$('dialect').onchange=configure;
  $('reset').addEventListener('click',configure);
  window.addEventListener('pagehide',configure);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudio();if(active)endMic('माइक बंद हुआ।')}});
  configure();
}
