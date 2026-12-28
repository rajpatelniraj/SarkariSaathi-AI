from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend import main

class Saathi(TestCase):
    def setUp(self):
        folder=self.enterContext(TemporaryDirectory())
        self.enterContext(patch.object(main,'DB',Path(folder)/'test.sqlite'))
        self.c=self.enterContext(TestClient(main.app))

    def result(self,code,**data):
        rows=self.c.post('/api/match',json=data).json()
        return next(r['rank'] for r in rows if r['key']==code)

    def test_init(self):
        self.assertEqual(self.c.get('/api/health').json()['schemes'],3)
        self.assertEqual(self.c.get('/api/lists').json(),{})

    def test_search(self):
        for q,k in [('majdur card','e'),('पेंशन','p'),('KYP','k'),('abcxyz',None),('kyp pension',None)]:
            self.assertEqual(self.c.post('/api/search',json={'query':q}).json()['key'],k)

    def test_kyp(self):
        for a,r,expected in [(14,'28',2),(15,'28',0),(28,'',0),(29,'',1),(31,'31',0),(32,'31',2),(33,'33',0),(34,'33',2)]:
            self.assertEqual(self.result('k',age=a,relax=r,resident='y',tenth='y'),expected)

    def test_worker(self):
        for age,expected in [(15,2),(16,0),(59,0),(60,2)]:
            self.assertEqual(self.result('e',age=age,worker='y',tax='n',member='n'),expected)
        self.assertEqual(self.result('e',age=25,worker='y',tax='y',member='n'),2)

    def test_pension(self):
        self.assertEqual(self.result('p',age=60,resident='y',pension='n'),0)
        self.assertEqual(self.result('p',age=60,resident='y',pension='y'),2)
        self.assertEqual(self.result('p'),1)

    def test_invalid(self):
        for d in [{'age':-1},{'age':22.5},{'age':121},{'mobile':'no'},{'resident':True}]:
            self.assertEqual(self.c.post('/api/match',json=d).status_code,422)
        for a in [[-1],[0,0],[8],[True]]:
            self.assertEqual(self.c.put('/api/lists/k',json={'checked':a}).status_code,422)

    def test_persistence(self):
        url='/api/lists/k'
        original=self.c.put(url,json={'checked':[1,0]}).json()
        with TestClient(main.app) as other:
            self.assertEqual(other.get('/api/lists').json()['k'],original)
            self.assertEqual(other.put(url,json={'checked':[]}).status_code,409)
            updated=other.put(url,json=dict(original,checked=[3])).json()
            self.assertEqual(other.delete(url,params={'revision':original['revision']}).status_code,409)
            self.assertEqual(other.delete(url,params={'revision':updated['revision']}).status_code,200)
            self.assertEqual(self.c.get('/api/lists').json(),{})

    def test_other_origin(self):
        self.assertEqual(self.c.get('/api/catalog',headers={'origin':'https://example.org'}).status_code,403)
