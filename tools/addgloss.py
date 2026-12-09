# Adds a per-chapter word list ("g": {word: [pinyin, short meaning]}) to book chapter files,
# using the CC-CEDICT shards in dict/ (CC BY-SA 4.0). Usage: python3 addgloss.py books/xiyouji
import json,os,re,sys
root=os.path.join(os.path.dirname(__file__),'..')
D={}
for i in range(64):D.update(json.load(open(f'{root}/dict/s{i:02d}.json',encoding='utf8')))
HAN=re.compile(r'[㐀-鿿]')
def short(entries):
    py,d=entries[0]
    first=d.split(';')[0].strip()
    if not first.startswith('('):first=re.sub(r'\s*\([^)]*\)','',first).strip() or first
    if len(first)>26:first=first[:24].rstrip()+'…'
    return [py,first]
def segment(p):
    a=list(p);i=0;out=[]
    while i<len(a):
        if not HAN.match(a[i]):i+=1;continue
        for L in (4,3,2,1):
            w=''.join(a[i:i+L])
            if len(w)==L and all(HAN.match(c) for c in w) and w in D:out.append(w);i+=L;break
        else:i+=1
    return out
d=sys.argv[1]
for f in sorted(os.listdir(d)):
    if not f.endswith('.json'):continue
    ch=json.load(open(f'{d}/{f}',encoding='utf8'))
    g={}
    for p in ch['p']+ch.get('r',[]):
        for w in segment(p):
            if w not in g:g[w]=short(D[w])
    ch['g']=g
    json.dump(ch,open(f'{d}/{f}','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print('done',d)
