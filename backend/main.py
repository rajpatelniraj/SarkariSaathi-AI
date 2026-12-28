"""Local-only service for a Bihar scheme directory and document checklists."""
from contextlib import asynccontextmanager, closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal
import json
import os
import sqlite3

from . import documents, accounts
from .rules import assess
from .workflow import run
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, PlainTextResponse
from pydantic import BaseModel, ConfigDict, Field, StrictInt
from starlette.middleware.trustedhost import TrustedHostMiddleware

ROOT=Path(__file__).resolve().parents[1]
DB=Path(os.environ.get('SAATHI_DB',ROOT/'data/saathi.sqlite3'))
CATALOG=json.loads((ROOT/'backend/catalog.json').read_text(encoding='utf-8'))
Key=Literal['k','e','p']
Answer=Literal['y','n','']


class Model(BaseModel):
    model_config=ConfigDict(extra='forbid')


class Profile(Model):
    age: StrictInt | None=Field(default=None,ge=0,le=120)
    resident: Answer=''
    tenth: Answer=''
    relax: Literal['','28','31','33']=''
    worker: Answer=''
    member: Answer=''
    tax: Answer=''
    pension: Answer=''


class Query(Model):
    query: str=Field(max_length=180)


class Checklist(Model):
    checked: list[StrictInt]=Field(max_length=20)
    revision: str=Field(default='',max_length=64)


@asynccontextmanager
async def lifespan(app):
    DB.parent.mkdir(parents=True,exist_ok=True)
    with closing(sqlite3.connect(DB)) as db, db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS schemes(code TEXT PRIMARY KEY, info TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS lists(code TEXT PRIMARY KEY REFERENCES schemes(code),
            checked TEXT NOT NULL, revision TEXT NOT NULL);
        """)
        documents.setup(db)
        accounts.setup(db)
        for k,s in CATALOG['schemes'].items():
            db.execute('INSERT INTO schemes VALUES(?,?) ON CONFLICT(code) DO UPDATE SET info=excluded.info',
                       (k,json.dumps(s,ensure_ascii=False)))
    yield


import mimetypes
from fastapi.staticfiles import StaticFiles
mimetypes.add_type("text/javascript", ".mjs")
app=FastAPI(title='SarkariSaathi Bihar',version='7.0',lifespan=lifespan,docs_url=None,redoc_url=None)
app.mount("/review", StaticFiles(directory=ROOT/"frontend/review", html=True), name="review")
app.include_router(documents.routes(lambda: DB))
app.include_router(accounts.routes(lambda: DB))
app.mount('/account', StaticFiles(directory=ROOT/'frontend/account',html=True),name='account')
app.add_middleware(TrustedHostMiddleware,allowed_hosts=['localhost','127.0.0.1','testserver'])


@app.middleware('http')
async def local(request: Request, call_next):
    if request.headers.get('origin') not in (None,'http://'+request.headers.get('host','')):
        return PlainTextResponse('Origin rejected',403)
    response=await call_next(request)
    response.headers['Cache-Control']='no-store'
    response.headers['X-Frame-Options']='DENY'
    return response


@app.get('/')
def home():
    return FileResponse(ROOT/'frontend/index.html')


@app.get('/app.js')
def script():
    return FileResponse(ROOT/'frontend/app.js',media_type='text/javascript')


@app.get('/api/health')
def health():
    with closing(sqlite3.connect(DB)) as db:
        return {'app':'saathi-v7','schemes':db.execute('SELECT COUNT(*) FROM schemes').fetchone()[0]}


@app.get('/api/catalog')
def directory():
    with closing(sqlite3.connect(DB)) as db:
        return dict(schemes={k:json.loads(v) for k,v in db.execute('SELECT code,info FROM schemes')},
                    questions=CATALOG['questions'])


@app.post('/api/search')
def search(body:Query):
    text=body.query.lower().strip()
    scores={k:sum(w in text for w in v['keywords'].split()) for k,v in directory()['schemes'].items()}
    best=max(scores.values())
    winners=[k for k,s in scores.items() if s==best and best]
    return {'key':winners[0] if len(winners)==1 else None}


@app.post('/api/match')
def match(body:Profile):
    return sorted([assess(k,body) for k in CATALOG['schemes']],key=lambda r:(r['rank'],-len(r['pass'])))


@app.get('/api/lists')
def lists():
    with closing(sqlite3.connect(DB)) as db:
        return {k:dict(checked=json.loads(c),revision=r) for k,c,r in db.execute(
            'SELECT code,checked,revision FROM lists ORDER BY revision DESC')}


@app.put('/api/lists/{key}')
def save(key:Key, body:Checklist):
    count=len(CATALOG['schemes'][key]['docs'])
    if len(set(body.checked))!=len(body.checked) or any(i<0 or i>=count for i in body.checked):
        raise HTTPException(422,'Invalid document index')
    stamp=datetime.now(timezone.utc).isoformat(timespec='microseconds')
    with closing(sqlite3.connect(DB)) as db,db:
        db.execute('BEGIN IMMEDIATE')
        row=db.execute('SELECT revision FROM lists WHERE code=?',(key,)).fetchone()
        if (row[0] if row else '')!=body.revision:
            raise HTTPException(409,'Reload before overwriting another update')
        db.execute('INSERT OR REPLACE INTO lists VALUES(?,?,?)',(key,json.dumps(sorted(body.checked)),stamp))
    return {'checked':sorted(body.checked),'revision':stamp}


@app.delete('/api/lists/{key}')
def remove(key:Key,revision:str):
    with closing(sqlite3.connect(DB)) as db,db:
        if not db.execute('DELETE FROM lists WHERE code=? AND revision=?',(key,revision)).rowcount:
            raise HTTPException(409,'Reload before deleting another update')
    return {'deleted':True}


class Consultation(Model):
    profile: Profile=Field(default_factory=Profile)
    scheme: Key | None=None
    checked: dict[Key,list[StrictInt]]=Field(default_factory=dict)


@app.post('/api/guide')
def guide(body:Consultation):
    catalog=directory()
    for k,items in body.checked.items():
        if len(set(items))!=len(items) or any(i<0 or i>=len(catalog['schemes'][k]['docs']) for i in items):
            raise HTTPException(422,'Invalid document index')
    return run(body.profile,body.scheme,body.checked,catalog)


@app.get('/documents.js')
def document_script():
    return FileResponse(ROOT/'frontend/documents.js',media_type='text/javascript')


@app.get('/example.pdf')
def demo():
    return FileResponse(ROOT/'examples/Library-Demo.pdf',media_type='application/pdf')

@app.get('/voice.js')
def voice_script():
    return FileResponse(ROOT/'frontend/voice.js',media_type='text/javascript')

from fastapi.exceptions import RequestValidationError
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.responses import JSONResponse

@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    if request.url.path.startswith('/api/account/'):
        return JSONResponse({'detail':'Invalid account input'},status_code=422)
    return await request_validation_exception_handler(request,exc)
