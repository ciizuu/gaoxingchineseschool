# Builds small lookup files from CC-CEDICT (CC BY-SA 4.0, https://cc-cedict.org).
# Output: dict/sNN.json, 64 shards keyed by simplified headword; a headword lives in shard (codepoint of its first character) % 64.
import re,json,sys,os,collections
src,out=sys.argv[1],sys.argv[2]
TONE={'a':'āáǎàa','e':'ēéěèe','i':'īíǐìi','o':'ōóǒòo','u':'ūúǔùu','ü':'ǖǘǚǜü'}
def syl(s):
    m=re.match(r'^([A-Za-zü:]+)([1-5])$',s)
    if not m:return s.replace('u:','ü')
    w,t=m.group(1).replace('u:','ü').replace('U:','Ü'),int(m.group(2))
    lw=w.lower()
    for v in ['a','e']:
        if v in lw:i=lw.index(v);break
    else:
        i=lw.index('ou') if 'ou' in lw else max((k for k,ch in enumerate(lw) if ch in 'aeiouü'),default=-1)
    if i<0:return w
    ch=lw[i];mk=TONE[ch][t-1];mk=mk.upper() if w[i].isupper() else mk
    return w[:i]+mk+w[i+1:]
def pin(p):return ' '.join(syl(x) for x in p.split())
HAN=re.compile(r'^[㐀-鿿]{1,4}$')
D=collections.defaultdict(list)
for line in open(src,encoding='utf8'):
    if line.startswith('#'):continue
    m=re.match(r'^(\S+) (\S+) \[([^\]]*)\] /(.*)/\s*$',line)
    if not m:continue
    simp=m.group(2)
    if not HAN.match(simp):continue
    defs=[d for d in m.group(4).split('/') if d and not d.startswith('CL:') and not re.match(r'^(old |unofficial |archaic |Japanese |erroneous )?variant of \S*\|?'+re.escape(simp)+r'(\[|$)',d)]
    if not defs:continue
    py=m.group(3);proper=py[:1].isupper()
    txt='; '.join(defs)
    txt=re.sub(r'[^\s|\[\]();,]+\|([^\s\[\]();,]+)',r'\1',txt)
    txt=re.sub(r'\[([A-Za-z:]+[1-5](?: [A-Za-z:]+[1-5])*)\]',lambda m:'('+pin(m.group(1))+')',txt)
    if len(txt)>160:txt=txt[:157].rsplit(';',1)[0]+'…' if ';' in txt[:157] else txt[:157]+'…'
    weak=proper or all(re.match(r'^(variant of|old variant|surname|see |used in|archaic variant|Japanese variant)',d) for d in defs)
    D[simp].append((weak,pin(py),txt))
shards=[{} for _ in range(64)]
for k,v in D.items():
    v.sort(key=lambda x:x[0])
    seen=set();lst=[]
    for weak,p,t in v:
        if (p,t) in seen:continue
        seen.add((p,t));lst.append([p,t])
    shards[ord(k[0])%64][k]=lst[:4]
os.makedirs(out,exist_ok=True)
tot=0
for i,sh in enumerate(shards):
    s=json.dumps(sh,ensure_ascii=False,separators=(',',':'));tot+=len(s.encode())
    open(f'{out}/s{i:02d}.json','w',encoding='utf8').write(s)
print('headwords',len(D),'total KB',tot//1024,'avg shard KB',tot//1024//64)
