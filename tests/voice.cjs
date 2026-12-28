const assert=require('node:assert/strict');
const detect=require('../frontend/voice.js');
const {schemes}=require('../backend/catalog.json');
for(const [text,key,docs] of [
 ['मजदूर कार्ड खातिर का कागज चाहीं','e',true],['ई श्रम कार्ड','e',false],
 ['बुढ़ौती पेंशन बताईं','p',false],['कंप्यूटर कहाँ सीखीं','k',false],
 ['yuva training','k',false],['mazdoor card kagaz','e',true],
 ['बुजुर्ग के लिए दस्तावेज़','p',true],['ई-श्रम के दस्तावेज़','e',true]
])assert.deepEqual(detect(text,schemes),{action:'scheme',key,docs});
for(const [text,action] of [
 ['हमार सूची खोलीं','saved'],['कागज जाँच खोलीं','review'],['PDF खोलें','knowledge'],
 ['सगरी योजना','all'],['पेंशन और युवा प्रशिक्षण','ambiguous'],['OTP 1234','private'],
 ['','help'],['अनजान','help']
])assert.equal(detect(text,schemes).action,action,text);
assert.equal(detect('कौन से कागज़ चाहिए',schemes,'e').key,'e');
console.log('17 voice checks passed');
