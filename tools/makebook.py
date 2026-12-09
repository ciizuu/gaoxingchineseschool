# Usage: python3 makebook.py BOOK.txt BOOK_ID books/BOOK_ID
# Splits a plain-text Chinese novel into per-chapter JSON in simplified characters.
import re,json,sys,os,collections
import os
# Folder holding OpenCC's TSCharacters.txt and TSPhrases.txt (https://github.com/BYVoid/OpenCC, Apache 2.0)
D=os.environ.get('OPENCC_DICT','opencc/data/dictionary/')
def load(f):
    m={}
    for l in open(D+f,encoding='utf8'):
        if l.startswith('#') or '\t' not in l:continue
        k,v=l.rstrip('\n').split('\t',1);m[k]=v.split(' ')[0]
    return m
CH=load('TSCharacters.txt');PH=load('TSPhrases.txt');MAXP=max(map(len,PH))
def t2s(s):
    out=[];i=0;n=len(s)
    while i<n:
        for L in range(min(MAXP,n-i),1,-1):
            w=s[i:i+L]
            if w in PH:out.append(PH[w]);i+=L;break
        else:
            out.append(CH.get(s[i],s[i]));i+=1
    return ''.join(out)
src,bid,outdir=sys.argv[1],sys.argv[2],sys.argv[3]
raw=open(src,encoding='utf8').read().replace('\r','')
a=raw.index('*** START OF');a=raw.index('\n',a)+1
b=raw.index('*** END OF')
body=raw[a:b]
HEAD=re.compile(r'^[ 　]*第([一二三四五六七八九十〇零百]+)回?[ 　]+(.+)$',re.M)
heads=list(HEAD.finditer(body))
print('chapters found',len(heads))
NUM={'〇':0,'零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}
def cnum(s):
    if '百' in s or '十' in s:
        t=0;cur=0
        for ch in s:
            if ch=='百':t+=(cur or 1)*100;cur=0
            elif ch=='十':t+=(cur or 1)*10;cur=0
            else:cur=NUM[ch]
        return t+cur
    return int(''.join(str(NUM[c]) for c in s))
def paras(text):
    out=[]
    for block in re.split(r'\n\s*\n',text):
        buf=''
        for line in block.split('\n'):
            if not line.strip():continue
            if line.startswith('　'):
                if buf:out.append(buf);buf=''
                out.append(line.strip('　 '))
            else:buf+=line.strip()
        if buf:out.append(buf)
    res=[]
    for p in out:
        p=p.replace('﹔','；').replace('﹕','：')
        if len(p)<=350:res.append(p);continue
        cur=''
        for sent in re.split(r'(?<=[。！？])',p):
            if len(cur)+len(sent)>300 and cur:res.append(cur);cur=''
            cur+=sent
        if cur:res.append(cur)
    return [p for p in res if p.strip()]
os.makedirs(outdir,exist_ok=True)
titles=[];freq=collections.Counter();nums=[]
for i,h in enumerate(heads):
    n=cnum(h.group(1));nums.append(n)
    end=heads[i+1].start() if i+1<len(heads) else len(body)
    title=t2s(re.sub(r'[ 　]+','　',h.group(2).strip()))
    ps=[t2s(p).replace('「','“').replace('」','”').replace('『','‘').replace('』','’') for p in paras(body[h.end():end])]
    for p in ps:
        for c in p:
            if '㐀'<=c<='鿿':freq[c]+=1
    titles.append(title)
    json.dump({'n':n,'t':title,'p':ps},open(f'{outdir}/{n:03d}.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print('numbers ok',nums==list(range(1,len(nums)+1)),'unique chars',len(freq),'tokens',sum(freq.values()))
json.dump({'titles':titles,'freq':dict(freq)},open(f'{outdir}/../{bid}-meta.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
