from tempfile import TemporaryDirectory
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch
import json
import os
import pymupdf
from fastapi.testclient import TestClient
from backend import main

PDF=Path('examples/Library-Demo.pdf').read_bytes()
URL='/api/documents'

class Documents(TestCase):
    def setUp(self):
        tmp=self.enterContext(TemporaryDirectory())
        self.enterContext(patch.object(main,'DB',Path(tmp)/'test.db'))
        self.enterContext(patch.dict(os.environ,SAATHI_CHAT_MODEL='',SAATHI_EMBED_MODEL=''))
        self.c=self.enterContext(TestClient(main.app))

    def upload(self,data=PDF):
        return self.c.post(URL,files={'file':('demo.pdf',data,'application/pdf')})

    def ask(self,q):
        return self.c.post(URL+'/1/ask',json={'question':q}).json()

    def test_languages(self):
        self.assertEqual(self.upload().status_code,200)
        for page,q in [(1,'उम्र कितनी है?'),(2,'कौन से दस्तावेज़ चाहिए?'),(2,'kagaz kya chahiye'),(3,'last date'),(3,'अंतिम तिथि कब है?')]:
            r=self.ask(q)
            self.assertEqual(r['sources'][0]['page'],page)
            self.assertIn(r['answer'],r['sources'][0]['text'])
        self.assertIn('15 मार्च',self.ask('अंतिम तिथि कब है?')['answer'])
        self.assertIn('निवास',self.ask('दस्तावेज़')['answer'])

    def test_no_match(self):
        self.upload()
        for q in ['आवेदन शुल्क कितना है?','XYZ-999','railway ticket','पेंशन']:
            self.assertFalse(self.ask(q)['sources'])
        self.assertEqual(self.c.post(URL+'/1/ask',json={'question':'  '}).status_code,422)

    def test_storage(self):
        self.assertFalse(self.upload().json()['duplicate'])
        self.assertTrue(self.upload().json()['duplicate'])
        with TestClient(main.app) as c:
            self.assertEqual(c.get(URL).json()[0]['pages'],3)
            self.assertEqual(c.get(URL+'/1/pdf').content,PDF)
        self.c.delete(URL+'/1')
        self.assertEqual(self.c.get(URL).json(),[])
        self.assertEqual(self.c.get(URL+'/1/pdf').status_code,404)
        self.assertEqual(self.c.post(URL+'/1/ask',json={'question':'test'}).status_code,404)

    def test_bad_input(self):
        self.assertEqual(self.upload(b'not pdf').status_code,422)
        with pymupdf.open() as doc:
            doc.new_page()
            self.assertEqual(self.upload(doc.tobytes()).status_code,422)
            self.assertEqual(self.upload(doc.tobytes(encryption=pymupdf.PDF_ENCRYPT_AES_256,user_pw='demo',owner_pw='demo')).status_code,422)

    @patch.dict(os.environ,SAATHI_EMBED_MODEL='example')
    @patch('backend.documents.embed',side_effect=[[[1,0],[0,1],[-1,0]],[[0,1]]])
    def test_dense(self,model):
        self.upload()
        self.assertEqual(self.ask('proofs')['sources'][0]['page'],2)

    @patch.dict(os.environ,SAATHI_CHAT_MODEL='example')
    @patch('backend.documents.HTTPConnection')
    def test_model(self,client):
        self.upload()
        r=client.return_value.getresponse.return_value
        r.status=200
        for p in [3,99]:
            r.read.return_value=json.dumps({'response':json.dumps(dict(answer='15 मार्च',pages=[p]))})
            self.assertEqual(bool(self.ask('अंतिम तिथि')['summary']),p==3)
        client.return_value.request.side_effect=TimeoutError()
        self.assertIsNone(self.ask('उम्र')['summary'])
