const types = {
  unknown:'पहचान नहीं हुई', id:'आधार', address:'निवास प्रमाण', school:'दसवीं का प्रमाण',
  bank:'बैंक पासबुक', birth:'जन्म प्रमाणपत्र', income:'आय प्रमाणपत्र', caste:'जाति प्रमाणपत्र'
};
const lists = {
  any:[[], 'अपनी ज़रूरत के अनुसार मूल कागज़ देखें।'],
  k:[['school','address','id'],'मूल कागज़ और स्वप्रमाणित प्रतियाँ अलग से जाँचें।'],
  e:[['id','bank'],'बैंक विवरण, IFSC और मोबाइल लिंक की पुष्टि अलग से करें।'],
  p:[['id','bank'],'बैंक लिंक, जन्मतिथि और ज़िले की जाँच अलग से करें।']
};
function digits(s){
  return s.normalize('NFC').replace(/[०-९]/g,c=>c.charCodeAt(0)-2406);
}
function date(s){
  const m=digits(s.trim()).match(/^(\d{1,2}|\d{4})[./-](\d{1,2})[./-](\d{1,2}|\d{4})$/);
  if(!m)return '';
  let [d,mo,y]=m.slice(1);
  if(d.length===4)[d,y]=[y,d];
  if(y.length!==4||d.length>2||+y<1000)return '';
  const v=new Date(Date.UTC(+y,mo-1,+d));
  return v.getUTCMonth()===mo-1 && v.getUTCDate()===+d?v.toISOString().slice(0,10):'';
}
function extract(text){
  const s=digits(text);
  const clues=[
    ['birth',/birth certificate|जन्म प्रमाण/iu],['address',/residen(?:ce|tial) certificate|domicile|निवास प्रमाण|आवासीय प्रमाण/iu],
    ['school',/matriculation|class\s*(10|X)\b|दसवीं|माध्यमिक परीक्षा/iu],
    ['income',/income certificate|आय प्रमाण/iu],['caste',/caste certificate|जाति प्रमाण/iu],
    ['bank',/pass\s*book|पासबुक|\bIFSC\b/iu],['id',/aadhaa?r|uidai|आधार/iu]
  ];
  const type=clues.find(([,re])=>re.test(s))?.[0]||'unknown';
  const name=s.match(/^\s*(?:name|नाम|आवेदक का नाम|applicant name)[ \t:ः।|\-]+([\p{L}\p{M} .'-]{2,90})/imu)?.[1].trim()||'';
  const dob=s.match(/(?:\bd\.?o\.?b\.?|date of birth|जन्म\s*(?:तिथि|दिनांक))[\s:ः।|\-]*(\d{1,4}[./-]\d{1,2}[./-]\d{1,4})/iu)?.[1]||'';
  return {type,name,dob};
}
function compare(rows,key){
  const vals=rows.map(r=>key==='dob'?date(r.dob):r.name.normalize('NFC').toLowerCase().replace(/[.\s]+/g,' ').trim()).filter(Boolean);
  const count=vals.length+'/'+rows.length;
  if(vals.length<2)return ['warn','मिलान अधूरा',count];
  if(key==='name' && vals.some(v=>/[a-z]/.test(v)) && vals.some(v=>/[\u0900-\u097f]/.test(v)))return ['warn','दो लिपियाँ • खुद जाँचें',count];
  if(new Set(vals).size>1)return ['bad','अंतर मिला',count];
  return vals.length===rows.length?['good','मेल मिला',count]:['warn','आंशिक मेल',count];
}
if(typeof module!=='undefined')module.exports={date,extract,compare};
