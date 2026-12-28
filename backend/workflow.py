"""A five-node, rule-based consultation with no persistent graph memory."""
from typing import TypedDict
from langgraph.graph import START, END, StateGraph
from langsmith import tracing_context
from .rules import assess


class State(TypedDict, total=False):
    profile: object
    scheme: str | None
    checked: dict
    catalog: dict
    answers: dict
    candidates: list
    matches: list
    papers: dict
    plans: dict
    trace: list


def stage(state,name,text,**data):
    return dict(trace=state.get('trace',[])+[dict(name=name,text=text)],**data)


def profile_agent(s):
    provided={k:v for k,v in s['profile'].model_dump().items() if v not in (None,'')}
    n=len(provided)
    text=f'{n} जवाब मिले। छोड़े गए सवालों को “नहीं” नहीं माना गया।' if n else 'अपनी उम्र और लागू जानकारी भरें। आप कोई भी सवाल छोड़ सकते हैं।'
    return stage(s,'प्रोफ़ाइल',text,answers=provided)


def discovery_agent(s):
    catalog=s['catalog']['schemes']
    if s['scheme']:
        keys=[s['scheme']]
        text='आपने चुना है — '+catalog[keys[0]]['title']
    else:
        questions=s['catalog']['questions']
        # Sort comparable candidates by the available evidence. Never hide a scheme.
        keys=sorted(catalog,key=lambda key:-sum(key in questions[q][1] for q in s['answers'] if q in questions))
        text=f'स्थानीय सूची में {len(keys)} विकल्प मिले। सभी की शर्तें जाँची गईं।'
    return stage(s,'योजना खोज',text,candidates=keys)


def eligibility_agent(s):
    rows=[assess(k,s['profile']) for k in s['candidates']]
    rows.sort(key=lambda r:(r['rank'],-len(r['pass'])))
    yes,unknown,no=[sum(r['rank']==i for r in rows) for i in range(3)]
    return stage(s,'पात्रता जाँच',f'शुरुआती मिलान {yes} · अधूरी जानकारी {unknown} · अंतर {no}',matches=rows)


def document_agent(s):
    papers={}
    for row in s['matches']:
        k=row['key']
        names=s['catalog']['schemes'][k]['docs']
        selected=set(s['checked'].get(k,[]))
        papers[k]=dict(ready=[name for i,name in enumerate(names) if i in selected],
                       pending=[name for i,name in enumerate(names) if i not in selected])
    total=sum(len(v['pending']) for v in papers.values())
    text=f'{total} बिंदुओं पर अभी टिक नहीं लगा है।' if total else 'सभी बिंदुओं पर टिक लगा है। विभाग दस्तावेज़ों की पुष्टि करेगा।'
    return stage(s,'कागज़ात',text,papers=papers)


PORTAL={
    'k':'युवा मिशन पोर्टल पर कुशल युवा कार्यक्रम चुनें। जिला निबंधन एवं परामर्श केंद्र (DRCC) से उम्र सीमा और सत्यापन की प्रक्रिया पूछें।',
    'e':'ई-श्रम पोर्टल पर पंजीकरण का विकल्प खोलें। मोबाइल आधार से नहीं जुड़ा है तो CSC पर बायोमेट्रिक सहायता लें।',
    'p':'पेंशन पोर्टल पर MVPY पंजीकरण देखें। आधार में नाम, जन्मतिथि और ज़िले का मिलान करें।'
}


def guidance_agent(s):
    plans={}
    for r in s['matches']:
        k=r['key']
        docs=s['papers'][k]
        scheme=s['catalog']['schemes'][k]
        if r['fail']:
            reason='review'
            steps=['इन शर्तों से मेल नहीं मिला — '+' • '.join(r['fail']),
                   'जवाब दोबारा जाँचें। अपवाद और मौजूदा नियम संबंधित विभाग से पूछें।']
        elif r['missing']:
            reason='questions'
            steps=['इन बिंदुओं की जानकारी भरें — '+' • '.join(r['missing']),
                   'जवाब पता नहीं है तो उसे खाली रखें और सरकारी स्रोत से पुष्टि करें।']
        else:
            reason='documents' if docs['pending'] else 'portal'
            steps=['पहले जाँचें — '+docs['pending'][0] if docs['pending'] else 'आपने सभी बिंदु चिह्नित किए हैं। पूरी सूची सरकारी पोर्टल पर मिलाएँ।',
                   PORTAL[k],'आवेदन करने पर मिली रसीद या पंजीकरण संख्या अपने पास रखें।']
        plans[k]=dict(**docs,reason=reason,steps=steps,portal=scheme['links'][-1])
    first=s['matches'][0]
    text='हर योजना के नीचे अगला कदम देखें।' if len(plans)>1 else plans[first['key']]['steps'][0]
    return stage(s,'अगला कदम',text,plans=plans)


builder=StateGraph(State)
previous=START
for name,fn in [('profile',profile_agent),('discovery',discovery_agent),('eligibility',eligibility_agent),
                ('documents',document_agent),('guidance',guidance_agent)]:
    builder.add_node(name,fn)
    builder.add_edge(previous,name)
    previous=name
builder.add_edge(previous,END)
workflow=builder.compile()


def run(profile,scheme,checked,catalog):
    with tracing_context(enabled=False):
        state=workflow.invoke(dict(profile=profile,scheme=scheme,checked=checked,catalog=catalog))
    return {k:state[k] for k in ('trace','matches','plans')}
