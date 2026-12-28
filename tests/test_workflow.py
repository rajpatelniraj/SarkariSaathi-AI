import tempfile
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend import main


class AgentTests(TestCase):
    def setUp(self):
        tmp=self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.object(main,'DB',Path(tmp)/'test.db'))
        self.c=self.enterContext(TestClient(main.app))

    def guide(self,**body):
        result=self.c.post('/api/guide',json=body)
        self.assertEqual(result.status_code,200)
        return result.json()

    def test_trace(self):
        result=self.guide()
        self.assertEqual(len(result['trace']),5)
        self.assertEqual(set(result['plans']),set('kep'))
        self.assertTrue(all(x['reason']=='questions' for x in result['plans'].values()))

    def test_profile(self):
        result=self.guide(profile=dict(age=65,resident='y',pension='n'))
        self.assertEqual(result['matches'][0]['key'],'p')
        self.assertEqual(result['plans']['p']['reason'],'documents')
        self.assertEqual(result['plans']['k']['reason'],'review')

    def test_missing(self):
        p=dict(age=30,resident='y',tenth='y')
        self.assertEqual(self.guide(scheme='k',profile=p)['plans']['k']['reason'],'questions')
        p['relax']='31'
        self.assertEqual(self.guide(scheme='k',profile=p)['plans']['k']['reason'],'documents')

    def test_documents(self):
        data=dict(scheme='e',profile=dict(age=35,worker='y',member='n',tax='n'))
        for n in range(4):
            r=self.guide(**data,checked={'e':list(range(n))})
            self.assertEqual(list(r['plans']),['e'])
            plan=r['plans']['e']
            self.assertEqual(len(plan['pending']),3-n)
            self.assertEqual(plan['reason'],'portal' if n==3 else 'documents')
        self.assertEqual(self.c.get('/api/lists').json(),{})
        self.assertEqual(len(self.guide(**data)['plans']['e']['ready']),0)

    def test_invalid(self):
        for body in [dict(scheme='x'),dict(profile={'age':-1}),dict(checked={'e':[3]}),dict(checked={'p':[0,0]}),dict(checked={'k':[True]})]:
            self.assertEqual(self.c.post('/api/guide',json=body).status_code,422)

    def test_disagreement(self):
        r=self.guide(scheme='p',profile=dict(age=59,resident='y',pension='n'),checked={'p':[0,1,2]})
        self.assertEqual(r['plans']['p']['reason'],'review')
