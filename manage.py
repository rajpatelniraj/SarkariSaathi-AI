"""Run locally after registering your own account."""
import argparse
import sqlite3
from backend.main import DB
from contextlib import closing

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('action',choices=['promote','demote'])
    parser.add_argument('username')
    args=parser.parse_args()
    if not DB.exists():
        parser.error('Start the app and register first')
    with closing(sqlite3.connect(DB)) as db,db:
        row=db.execute('SELECT id FROM users WHERE username=? AND active=1',(args.username.lower(),)).fetchone()
        if not row:
            parser.error('Active account not found')
        db.execute('UPDATE users SET admin=? WHERE id=?',(args.action=='promote',row[0]))
        db.execute('DELETE FROM sessions WHERE owner=?',(row[0],))
    print('Role updated. Sign in again.')
