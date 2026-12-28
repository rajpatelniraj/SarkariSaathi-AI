import sqlite3
from contextlib import closing
from datetime import datetime,timedelta
from tempfile import TemporaryDirectory
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend import main,accounts

prefix='/api/account/'
class Accounts(TestCase):
    def setUp(self):
        folder=self.enterContext(TemporaryDirectory())
        self.enterContext(patch.object(main,'DB',Path(folder)/'db.sqlite'))
        self.a=self.enterContext(TestClient(main.app))
        self.b=self.enterContext(TestClient(main.app))
        self.creds={'username':'tester','password':'example-passphrase'}
        self.assertEqual(self.a.post(prefix+'register',json=self.creds).status_code,201)

    def test_login(self):
        self.assertEqual(self.b.get(prefix+'dashboard').status_code,401)
        self.assertEqual(self.b.post(prefix+'register',json=self.creds).status_code,409)
        self.assertEqual(self.b.post(prefix+'login',json=self.creds).status_code,200)
        token=self.b.cookies[accounts.COOKIE]
        self.b.post(prefix+'logout')
        self.b.cookies.set(accounts.COOKIE,token)
        self.assertEqual(self.b.get(prefix+'dashboard').status_code,401)
        self.assertEqual(self.a.get(prefix+'dashboard').status_code,200)

    def test_guard(self):
        r=self.b.post(prefix+'register',json=dict(self.creds,admin=True))
        self.assertEqual(r.status_code,422)
        self.assertNotIn(self.creds['password'],r.text)
        self.assertEqual(self.a.get(prefix+'dashboard',headers={'X-Saathi-User':'other'}).status_code,401)
        self.assertEqual(self.a.post(prefix+'logout',headers={'Origin':'https://example.org'}).status_code,403)
        self.assertEqual(self.a.get(prefix+'admin/users').status_code,403)

    def test_private(self):
        self.b.post(prefix+'register',json=dict(self.creds,username='other'))
        for stage in ['draft','review']:
            self.assertTrue(self.a.put(prefix+'applications',json={'scheme':'k','stage':stage}).is_success)
        today=datetime.now(accounts.IST).date()
        for n,doc in zip([-1,0,30,31],['other','income','residence','caste']):
            self.assertTrue(self.a.put(prefix+'reminders',json={'document':doc,'expiry':str(today+timedelta(days=n))}).is_success)
        data=self.a.get(prefix+'dashboard').json()
        self.assertEqual([i['days'] for i in data['reminders']],[-1,0,30,31])
        self.assertEqual([i['stage'] for i in data['applications']],['review'])
        for kind in ['applications','reminders']:
            self.assertEqual(self.b.get(prefix+'dashboard').json()[kind],[])
            path=prefix+kind+'/'+str(data[kind][0]['id'])
            self.assertEqual(self.b.delete(path).status_code,404)
            self.assertTrue(self.a.delete(path).is_success)

    def test_admin(self):
        self.b.post(prefix+'register',json=dict(self.creds,username='other'))
        with closing(sqlite3.connect(main.DB)) as db,db:
            db.execute('UPDATE users SET admin=1 WHERE username="tester"')
        users=self.a.get(prefix+'admin/users').json()
        self.assertEqual(set(users[0]),{'id','username','admin','active'})
        self.assertEqual(self.a.patch(prefix+'admin/users/1',json={'active':False}).status_code,409)
        self.assertTrue(self.a.patch(prefix+'admin/users/2',json={'active':False}).is_success)
        self.assertEqual(self.b.get(prefix+'dashboard').status_code,401)
        self.assertTrue(self.a.patch(prefix+'admin/users/2',json={'active':True}).is_success)
        self.assertEqual(self.b.get(prefix+'dashboard').status_code,401)
