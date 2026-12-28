# SarkariSaathi AI • सरकारी साथी बिहार

## GitHub से शुरू करें

```powershell
git clone https://github.com/rajpatelniraj/SarkariSaathi-AI.git
cd SarkariSaathi-AI
.\Start.bat
```

[Frontend](frontend/) · [Backend](backend/) · [API](docs/API.md) · [Tests](tests/) · [Screenshots](docs/)

हिंदी में योजना खोज, शुरुआती पात्रता जाँच और दस्तावेज़ों की सूची। यह एक स्वतंत्र प्रोटोटाइप है। यह आवेदन जमा नहीं करता और अंतिम पात्रता तय नहीं करता।

## Phase 7 • मेरा खाता और रिमाइंडर

1. Windows 11 पर प्रोजेक्ट फ़ोल्डर खोलें। Python 3.12 इंस्टॉल करके **Start.bat** खोलें। पहली बार पैकेज डाउनलोड करने के लिए इंटरनेट चाहिए। [होम पेज](http://127.0.0.1:8786/) पर **मेरा खाता और रिमाइंडर** चुनें या [सीधे खाता खोलें](http://127.0.0.1:8786/account/)।
2. **नया खाता बनाएँ** दबाएँ। यूज़रनेम और कम से कम 12 अक्षरों का अलग पासवर्ड रखें। इस संस्करण में पासवर्ड रीसेट की सुविधा नहीं है। लॉगिन आठ घंटे तक चलता है। साझा डिवाइस पर लॉग आउट करें।

![खाता खोलने की स्क्रीन](docs/14-account.png)

3. योजना और वर्तमान स्थिति चुनें। **स्थिति सेव करें** दबाएँ। नई जानकारी मिलने पर **बदलें** से स्थिति अपडेट करें। यह आपकी निजी डायरी है। ऐप सरकारी पोर्टल से स्थिति नहीं लाता और आवेदन जमा नहीं करता।
4. प्रमाणपत्र चुनकर उसकी वास्तविक अंतिम तारीख डालें। **तारीख सेव करें** दबाएँ। हर प्रकार की एक तारीख रख सकते हैं। बीती तारीख, आज और अगले 30 दिनों की गिनती भारतीय समय के अनुसार होती है। पेज खुला रहे तो **फिर से देखें** दबाएँ। ये रिमाइंडर डैशबोर्ड पर दिखते हैं। SMS, ईमेल या बैकग्राउंड अलर्ट नहीं भेजे जाते।

![अभ्यास खाते का ट्रैकर और रिमाइंडर](docs/15-dashboard.png)

### एडमिन सेटअप

5. पहले अपना सामान्य खाता बनाएँ। प्रोजेक्ट फ़ोल्डर में PowerShell खोलें। नीचे demo_admin की जगह अपना यूज़रनेम डालें। भूमिका बदलने पर उस खाते को दोबारा लॉग इन करना होगा।

```powershell
.\.venv\Scripts\python.exe manage.py promote demo_admin
```

6. एडमिन डैशबोर्ड में सामान्य खाता रोकने या फिर चालू करने की पुष्टि करें। रोकने से उसका डेटा नहीं मिटता। एडमिन हटाने के लिए उसी कमांड में promote की जगह demote लिखें। एडमिन स्क्रीन पर निजी आवेदन या तारीखें नहीं दिखतीं।

![एडमिन के लिए खाता नियंत्रण](docs/16-admin.png)

### डेटा और पुराना संस्करण

- यह स्थानीय उपयोग के लिए है। होम पेज की पुरानी चेकलिस्ट और सार्वजनिक PDF सभी स्थानीय उपयोगकर्ताओं को दिखाई देती हैं। निजी दस्तावेज़ों के लिए अलग OCR स्क्रीन है। खाते में केवल योजना की स्थिति, दस्तावेज़ का प्रकार और तारीख भरें।
- Phase 6 से आने पर दोनों सर्वर बंद करें। पुरानी data/saathi.sqlite3 की बैकअप कॉपी नए फ़ोल्डर में उसी पथ पर रखें। पहले से मौजूद डेटाबेस को ओवरराइट न करें। पहली बार चलने पर नई तालिकाएँ जुड़ेंगी। पुरानी साझा सामग्री अपने आप किसी खाते में नहीं जाएगी।
- पासवर्ड के लिए अलग salt और scrypt इस्तेमाल होता है। SQLite फ़ाइल में आवेदन और तारीखें बिना एन्क्रिप्शन रहती हैं। कंप्यूटर और बैकअप की पहुँच सीमित रखें। इसे सार्वजनिक इंटरनेट पर न खोलें।

### Docker Compose का विकल्प

Windows वाला सर्वर पहले बंद करें। Docker वाले ऐप का डेटा अलग named volume में रहता है।

```sh
docker compose up --build -d
docker compose ps
```

उसी स्थानीय पते पर खाता बनाएँ। यदि एडमिन चाहिए तो अपना नाम देकर चलाएँ।

```sh
docker compose exec saathi python manage.py promote demo_admin
```

बंद करने के लिए `docker compose down` चलाएँ। डेटा रखने के लिए -v विकल्प न जोड़ें। इस पैकेज की जाँच के दौरान Docker इंजन उपलब्ध नहीं था। GitHub Actions में कंटेनर शुरू करने और health endpoint जाँचने का चरण शामिल है।

### डेवलपर गाइड

[API विवरण](docs/API.md) · [OpenAPI JSON](docs/openapi.json) · [GitHub Actions](.github/workflows/check.yml)

Python वातावरण में dependencies इंस्टॉल करके और Node.js उपलब्ध होने पर चलाएँ।

```sh
python -m pip install -r requirements.txt httpx==0.28.1
python -m unittest discover -s tests
node tests/review.cjs
node tests/voice.cjs
```

नीचे पुराने चरणों के उदाहरण हैं। पहली बार सेटअप के लिए ऊपर के चरण पर्याप्त हैं।

## Phase 6 • आवाज़ से योजना खोजें

1. प्रोजेक्ट फ़ोल्डर खोलें। पुराने सर्वर को बंद करें। Windows पर Python 3.12 से **Start.bat** चलाएँ। पहली बार Python पैकेज के लिए इंटरनेट चाहिए। [सरकारी साथी](http://127.0.0.1:8786/) खोलें। Phase 5 की सेव सूचियाँ या सार्वजनिक PDF चाहिए तो दोनों सर्वर बंद करके पुरानी data/saathi.sqlite3 की बैकअप कॉपी खाली data फ़ोल्डर में रखें। मौजूदा डेटाबेस को न बदलें।
2. **आवाज़ से पूछें** में हिंदी चुनें। बिना माइक के **ई-श्रम के दस्तावेज़** दबाकर देखें। बोलने के लिए **माइक शुरू करें** दबाएँ और ब्राउज़र में अनुमति दें। एक छोटा सवाल पूछें। जैसे “मजदूर कार्ड के लिए कौन से कागज़ चाहिए?” लिखे हुए शब्द जाँचें और **जवाब दिखाएँ** दबाएँ।
3. **जवाब सुनें** से स्क्रीन का संक्षिप्त जवाब सुनें। **आवाज़ रोकें** से प्लेबैक बंद करें। **नीचे देखें** से योजना के कार्ड पर जाएँ। किसी एक योजना को चुनने के बाद “कौन से कागज़ चाहिए” भी पूछ सकते हैं।

![हिंदी में ई-श्रम के कागज़](docs/12-voice.png)

4. **भोजपुरी** चुनें। “बुढ़ौती पेंशन बताईं” या “कंप्यूटर कहाँ सीखीं” आज़माएँ। **जवाब सुनीं** दबाएँ। योजना का आधिकारिक नाम और कागज़ों की मूल सूची हिंदी में रहती है।

![भोजपुरी में पेंशन का जवाब](docs/13-bhojpuri.png)

5. “हमार सूची खोलीं”, “PDF खोलें”, “कागज जाँच खोलीं” या “सभी योजनाएँ दिखाएँ” बोलें। टेक्स्ट की पुष्टि करें और दिखे बटन से संबंधित भाग खोलें। माइक अपने आप आवेदन, अपलोड या सेव नहीं करता।

### भाषा, गोपनीयता और परीक्षण

- यह तीन योजनाओं की मौजूदा सूची पर शब्द और वाक्यांश मिलाता है। एक बार में एक योजना पूछें। भोजपुरी के कुछ वाक्य और छोटे जवाब शामिल हैं। माइक दोनों भाषाओं में हिंदी (hi-IN) पहचान इस्तेमाल करता है। गलत शब्द हाथ से सुधारें। अलग भोजपुरी आवाज़ न मिलने पर ऐप हिंदी आवाज़ माँगता है।
- ब्राउज़र की आवाज़ सेवाओं को इंटरनेट की ज़रूरत हो सकती है। ऑडियो ब्राउज़र की सेवा को जा सकता है। कोई निजी जानकारी न बोलें। ऐप स्वयं ऑडियो रिकॉर्ड करके डेटाबेस में नहीं रखता। माइक या आवाज़ उपलब्ध न हो तो लिखें, उदाहरण चुनें और स्क्रीन पर जवाब पढ़ें।
- डेवलपर परीक्षण के लिए प्रोजेक्ट फ़ोल्डर से `node tests/voice.cjs`, `node tests/review.cjs` और Python dependencies वाले वातावरण में `python -m unittest discover -s tests` चलाएँ। ऐप चलाने के लिए Node.js ज़रूरी नहीं है।
- असली डिवाइस पर जाँचने के लिए एक बार माइक अनुमति रोककर लिखित सवाल आज़माएँ। फिर अनुमति देकर बोलें, पहचाने शब्द जाँचें और प्लेबैक सुनें। परीक्षण में आवाज़ सेवाओं का अनुकरण किया गया था।

## Phase 5 • निजी दस्तावेज़ जाँच

1. Windows 11 पर Python 3.12 के साथ प्रोजेक्ट फ़ोल्डर खोलें। पुराना सर्वर बंद करें। **Start.bat** खोलें। पहली बार Python पैकेज के लिए इंटरनेट चाहिए। [होम पेज](http://127.0.0.1:8786/) से **दस्तावेज़ जाँच खोलें** चुनें या सीधे [निजी जाँच](http://127.0.0.1:8786/review/) खोलें।
2. **कुशल युवा कार्यक्रम** चुनकर **उदाहरण आज़माएँ** दबाएँ। ऐप दो काल्पनिक अंग्रेज़ी पन्नों को पढ़ेगा। अपनी जाँच के लिए एक ही व्यक्ति की सभी फ़ाइलें साथ चुनें। प्रति फ़ाइल 10 MiB तक, कुल 6 पेज तक। साफ़, सीधी JPG, PNG, WebP या बिना पासवर्ड की स्कैन PDF लें। फोटो 24 मेगापिक्सेल तक रखें।

![फ़ाइलें और भाषा चुनना](docs/09-ocr.png)

3. उदाहरण में नाम समान है और जन्मतिथियाँ अलग हैं। आधार नहीं मिला क्योंकि नमूने में सिर्फ़ दसवीं और निवास प्रमाण हैं। किसी प्रकार की पहचान चूक जाए तो पेज के मेन्यू में सही प्रकार चुनें। पहचान न होने से कागज़ की अनुपस्थिति साबित नहीं होती।

![अंतर और छूटे कागज़](docs/10-review.png)

4. **निजी जानकारी दिखाएँ और सुधारें** खोलें। अभ्यास में दूसरे पेज पर 12/06/2001 डालकर देखें कि नतीजा कैसे बदलता है। असली कागज़ों में केवल OCR की गलतियाँ मूल देखकर सुधारें। इससे मूल PDF या तस्वीर नहीं बदलती। अलग लिपियों में लिखे नाम खुद मिलाएँ। हर पेज एक अलग रिकॉर्ड है। दो पेजों पर मेल एक ही दस्तावेज़ के अंदर भी हो सकता है।

![काल्पनिक रिकॉर्ड में सुधार](docs/11-correct.png)

5. **रिपोर्ट डाउनलोड करें** से Saathi-review.txt मिलता है। इसमें योजना, मिलान, कागज़ों के प्रकार और संशोधन की स्थिति रहती है। नाम, जन्मतिथि, मूल फ़ाइल नाम और OCR पाठ नहीं लिखे जाते। **सब मिटाएँ** से वर्तमान जाँच हटती है। मूल फ़ाइलें और डाउनलोड अलग से संभालें।

### निजी जाँच की सीमाएँ

- यह स्क्रीन ब्राउज़र में OCR और नियमों से तुलना करती है। ऐप स्कैन या निकाला हुआ पाठ अपने सर्वर, SQLite या किसी बाहरी मॉडल को नहीं भेजता। खुला पूरा पाठ निजी अंक दिखा सकता है। भरोसेमंद डिवाइस इस्तेमाल करें। नीचे वर्णित सार्वजनिक PDF लाइब्रेरी में निजी फ़ाइलें न डालें।
- नाम और जन्मतिथि के लिए स्पष्ट लेबल चाहिए। खराब स्कैन, अलग प्रारूप, पुराने फ़ॉन्ट, बहुत बड़ी तस्वीरें और हस्तलिखित सामग्री गलत या खाली परिणाम दे सकती हैं। भाषा बदलकर दोबारा कोशिश करें। यह जालसाजी, सरकारी रिकॉर्ड, खाता लिंक या पहचान की प्रामाणिकता नहीं जाँचता।
- पुरानी सूची और सार्वजनिक PDF लाने के लिए दोनों सर्वर बंद करें। Phase 4 की data/saathi.sqlite3 की बैकअप कॉपी नए data फ़ोल्डर में तभी रखें जब वहाँ पहले से डेटाबेस न हो।
- frontend/review/vendor में Tesseract.js 6.0.1, tesseract.js-core 6.1.2, PDF.js 4.10.38 और उनके लाइसेंस हैं। भाषा डेटा [naptha/tessdata](https://github.com/naptha/tessdata) के @tesseract.js-data/eng और hin 1.0.0 से है (4.0.0_best_int)। Node.js ऐप चलाने के लिए ज़रूरी नहीं है। डेवलपर चाहें तो `node tests/review.cjs` से मिलान के नियम जाँच सकते हैं।

## Phase 4 • योजना की PDF से पूछें

1. Windows पर नीचे दिए setup से ऐप शुरू करें। **उदाहरण आज़माएँ** दबाएँ। तीन पेज की [अभ्यास पुस्तिका](examples/Library-Demo.pdf) खुलेगी। यह एक काल्पनिक पुस्तकालय कार्यक्रम है। इसमें लिखी तारीखें और शर्तें किसी असली योजना की नहीं हैं।
2. अपनी योजना के लिए **+ PDF जोड़ें** दबाएँ और विभाग से प्राप्त विश्वसनीय, सार्वजनिक, text वाली PDF चुनें। सही संस्करण चुनने के लिए फ़ाइल का नाम, तारीख और जारी करने वाला विभाग देखें। एक बार में एक PDF से सवाल पूछें।

![उदाहरण और दस्तावेज़ चयन](docs/06-documents.png)

3. **कौन से दस्तावेज़ चाहिए?** दबाएँ या अपना पूरा सवाल लिखें। **पेज 2 खोलें** और PDF में पूरा नियम पढ़ें। पेज संख्या PDF के क्रम से गिनी जाती है। यह कागज़ पर छपी पेज संख्या से अलग हो सकती है। कुछ browsers केवल पहली स्क्रीन खोलते हैं, ऐसी स्थिति में दिए पेज पर जाएँ।

![मूल पेज और अंश](docs/07-citation.png)

4. दूसरे सवाल आज़माएँ। अभ्यास पुस्तिका में *umar kitni hai* का अंश पेज 1, *kagaz kya chahiye* का पेज 2 और *last date kya hai* का पेज 3 पर है। हर सवाल अलग से पूछा जाता है। बातचीत का पुराना संदर्भ अगली खोज में इस्तेमाल नहीं होता।
5. **आवेदन शुल्क कितना है?** पूछें। अभ्यास पुस्तिका में शुल्क का विवरण नहीं है। मिलान न मिलने का अर्थ यह नहीं कि शुल्क शून्य है।

![खोज में पर्याप्त साक्ष्य नहीं](docs/08-unknown.png)

6. **बातचीत साफ़ करें** वर्तमान चैट हटाता है। PDF बदलने या पेज reload करने पर भी चैट साफ़ होती है। **हटाएँ** से चुनी गई PDF और उसका index स्थानीय database से हटते हैं। सेव की गई योजना checklists अलग रहती हैं।

### गोपनीयता और सीमाएँ

- 12 MiB, 300 पेज और 1,200 पाठ खंड तक की फ़ाइल लें। पासवर्ड लगी PDF और बिना पाठ वाले scans समर्थित नहीं हैं। पहले OCR करें। कुछ पुराने हिंदी fonts या जटिल tables का पाठ गलत निकल सकता है। मूल पेज से मिलान करें।
- ऐप कोई PDF अपने आप सरकारी वेबसाइट से नहीं लाता। यह PDF की प्रामाणिकता या नियमों की वर्तमान वैधता प्रमाणित नहीं करता। जवाब पात्रता, तारीख या वित्तीय लाभ की अंतिम पुष्टि नहीं है। Phase 3 की शुरुआती जाँच केवल अपने catalog पर चलती है।
- आवेदन फ़ॉर्म, पहचान पत्र, बैंक रिकॉर्ड और निजी दस्तावेज़ अपलोड न करें। एक कंप्यूटर पर इस ऐप के सभी उपयोगकर्ता सेव PDF खोल सकते हैं। SQLite में PDF, नाम, पाठ और search vectors बिना encryption रखे जाते हैं। चैट ऐप के database में नहीं लिखी जाती। हटाना logical deletion है, सुरक्षित मिटाना नहीं।
- Phase 3 की सूची लाने के लिए दोनों servers बंद करके पुरानी data/saathi.sqlite3 की निजी कॉपी नए data folder में रखें। अगर वहाँ पहले से database है तो overwrite न करें। पुरानी .venv न लाएँ।

### Optional local models

Default search uses page-bounded text, TF-IDF vectors, cosine similarity and a small Hindi, Hinglish and English glossary. It shows an extract from the best passage and links up to three distinct pages. No paid key is required. Search is approximate and can miss or misrank relevant passages.

To enable neural semantic retrieval or Hindi summary generation, run Ollama locally with suitable installed local models. Set either or both variables before starting the server in PowerShell. Substitute the actual installed model names.

```powershell
$env:SAATHI_EMBED_MODEL = "YOUR_LOCAL_EMBEDDING_MODEL"
$env:SAATHI_CHAT_MODEL = "YOUR_LOCAL_CHAT_MODEL"
.\Start.bat
```

Upload a PDF again under the embedding model to create its dense index. Select the corresponding model entry. Keep the embedding model available or re-index without that variable. Local Ollama receives passages and search questions for embeddings, or the question and retrieved excerpts for summaries, at 127.0.0.1 port 11434. Do not configure cloud-backed models for private data. A failed summary or invalid page numbers leave the original excerpt visible. Valid page IDs alone cannot guarantee a correct summary. Model integrations were tested using mock responses.

| Method | Route | Purpose |
|---|---|---|
| GET | /api/documents | List documents and skipped pages |
| POST | /api/documents | Upload multipart field file |
| POST | /api/documents/{id}/ask | JSON body with question string |
| GET | /api/documents/{id}/pdf | Read the PDF, optionally append #page=2 |
| DELETE | /api/documents/{id} | Delete document and vectors |

## Phase 3 में क्या बदला

**आपकी योजना जाँच** में पाँच LangGraph चरण हैं। हर बदलाव पर केवल मौजूदा जवाबों और टिक से नई सलाह बनती है। सर्वर का workflow स्थानीय है। इसके लिए API key की ज़रूरत नहीं है।

| चरण | काम |
|---|---|
| प्रोफ़ाइल | भरे हुए जवाब पहचानना और छोड़े हुए सवाल अलग रखना |
| योजना खोज | चुनी योजना या तीनों स्थानीय विकल्प लेना |
| पात्रता जाँच | मिली, अधूरी और अलग शर्तें दिखाना |
| कागज़ात | आपकी सूची के टिक और बचे हुए बिंदु अलग करना |
| अगला कदम | शर्तों के हिसाब से अगला सवाल, बचा हुआ कागज़ या सरकारी पोर्टल दिखाना |

![ई-श्रम के लिए पाँच चरण](docs/04-agents.png)

**Phase 2 से अपग्रेड** — पहले पुराना और नया सर्वर बंद करें। पुरानी data/saathi.sqlite3 की निजी backup copy रखें। नए प्रोजेक्ट में data folder बनाकर उसमें पुरानी database की copy रखें, बशर्ते उस नाम की फ़ाइल पहले से न हो। नई .venv को Start.bat से बनवाएँ। दोनों संस्करण एक साथ पोर्ट 8786 पर नहीं चलेंगे।

## 1. Windows 11 पर शुरुआत

1. Git से डाउनलोड किया गया फ़ोल्डर खोलें। पूरे project folder को साथ रखें।
2. Python 3.12 के साथ **Start.bat** खोलें। पहली बार dependencies डाउनलोड करने के लिए इंटरनेट चाहिए। Terminal खुला रखें।
3. Browser में [स्थानीय ऐप](http://127.0.0.1:8786/) खोलें अगर पेज अपने आप नहीं खुला। frontend/index.html को सीधे खोलने पर backend काम नहीं करेगा।
4. बंद करने के लिए terminal में Ctrl+C दबाएँ। दोबारा Start.bat से खोलें।

![योजना खोज और प्रोफ़ाइल](docs/01-home.png)

## 2. अपनी जानकारी मिलाएँ

**मजदूर पंजीकरण** चुनें या *majdur card* खोजें। जो जानकारी पक्की नहीं है, उसे छोड़ दें। तीन तरह के परिणाम आते हैं।

- **शुरुआती शर्तें मिलीं** का मतलब है कि आपके जवाब ऐप में जाँची गई शर्तों से मेल खाते हैं।
- **जानकारी अधूरी है** में आगे की जाँच के लिए ज़रूरी जवाब दिए जाते हैं।
- **कुछ शर्तें नहीं मिलीं** में अलग दिख रही शर्तें फिर से पढ़ें और सरकारी पोर्टल पर पुष्टि करें।

![उदाहरण में ई-श्रम की जाँच और दस्तावेज़](docs/02-match.png)

## 3. सूची दोबारा खोलें

**कागज़ात तैयार** खोलकर उपलब्ध कागज़ों पर टिक करें। **सूची सेव करें** दबाएँ। अगली बार **मेरी सेव की गई सूचियाँ** में योजना के नाम पर क्लिक करें। एक योजना के लिए एक ही सूची रहती है। पुराने पेज से किसी दूसरे tab के बदलाव को overwrite करने पर चेतावनी मिलती है।

![स्थानीय डेटाबेस में सेव सूची और हटाने का बटन](docs/03-history.png)

- **साफ़ करें** से फ़ॉर्म और मौजूदा टिक साफ़ होंगे। सेव की गई सूची बनी रहेगी। उसे मिटाने के लिए **हटाएँ** चुनकर पुष्टि करें।
- **प्रिंट / PDF** से browser का print dialog खुलेगा। फ़ाइल बनाने के लिए Save as PDF चुनें।
- यह single-user local app है। कोई login नहीं है। कंप्यूटर साझा है तो सेव की गई सूचियाँ दूसरों को दिख सकती हैं। आधार नंबर, OTP, बैंक विवरण या नाम न डालें। डेटा फ़ाइल encrypted नहीं है।
- SQLite में योजनाओं का catalog और आपकी चुनी हुई योजना का कोड, दस्तावेज़ों के क्रमांक तथा save का समय रहते हैं। खोज और पात्रता के जवाब स्थानीय server पर process होते हैं और database में सेव नहीं होते। सर्वर बंद करके data/saathi.sqlite3 का निजी backup ले सकते हैं।

## 4. अगला कदम समझें

उदाहरण के लिए, वृद्धजन पेंशन चुनें और डेमो में उम्र 65, बिहार का स्थायी निवास हाँ और सरकारी वेतन या पेंशन नहीं चुनें। उपलब्ध दस्तावेज़ों पर टिक करते जाएँ। जब सभी बिंदुओं पर टिक लग जाता है तो ऐप आधिकारिक प्रक्रिया की पुष्टि करने का रास्ता दिखाता है। उम्र 59 करने पर सलाह बदलती है। दस्तावेज़ों पर टिक लगाने से पात्रता की शर्तें नहीं बदलतीं।

![उदाहरण में पूरी सूची और पेंशन पोर्टल का लिंक](docs/05-ready.png)

## दायरा और स्रोत

Phase 1 के तीन विकल्प और उनके लिंक backend/catalog.json में हैं। नियम 28 दिसंबर 2026 के snapshot पर आधारित हैं और अपने आप update नहीं होते। कुछ पुराने KYP दस्तावेज़ों में अलग आयु सीमा है। आवेदन से पहले DRCC से पुष्टि करें। तीसरे पक्ष के पोर्टल पर आवेदन और सत्यापन अलग से होता है।

- [कुशल युवा कार्यक्रम की पात्रता](https://mkcl.skillmissionbihar.org/kushal-yuva-program/eligibility)
- [ई-श्रम FAQ](https://eshram.gov.in/faqs?page=0)
- [मुख्यमंत्री वृद्धजन पेंशन योजना का फॉर्म](https://www.sspmis.bihar.gov.in/MVPY_Scheme_Doc.pdf)

## Developer notes

Use Python 3.12 from the project root. Windows PowerShell commands for manual setup and tests follow.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip install httpx==0.28.1
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe start.py
```

| Method | Route | Purpose |
|---|---|---|
| GET | /api/health | Check server and scheme count |
| GET | /api/catalog | Get scheme records and prompts |
| POST | /api/search | Match query keywords |
| POST | /api/guide | Run five LangGraph nodes and return trace, matches and per-scheme plans |
| POST | /api/match | Compare profile with the three rule sets |
| GET | /api/lists | Retrieve saved progress |
| PUT | /api/lists/{key} | Store checked zero-based document indexes and supply previous revision for updates |
| DELETE | /api/lists/{key}?revision=... | Delete the matching saved revision |

Keys are k, e and p. Use the API schema at /openapi.json for request fields. SAATHI_DB overrides the SQLite file path. Catalog document indexes must remain stable across updates. The app uses deterministic rules and keyword matching. The eligibility engine is rule-based. Optional local generation applies only to PDF summaries.


### API example

Send this JSON to POST /api/guide. Keys k, e and p refer to KYP, e-Shram and MVPY. Omit scheme to compare all options. The response contains trace, matches and plans. Checked indexes refer to the current catalog. No checklist is saved by this endpoint. Use PUT /api/lists/{key} for explicit saves.

```json
{"profile":{"age":30,"worker":"y","member":"n","tax":"n"},"scheme":"e","checked":{"e":[0]}}
```

backend/workflow.py defines the graph. backend/rules.py is shared with the Phase 2 eligibility endpoint. No graph checkpointing or remote tracing is enabled for consultations. Keep the application on localhost. The rule engine does not search the live web, verify identity, use uploaded files or submit applications.
