"""Find questions that came back in a later paper."""
import re,difflib
def repeats(QS,T,MAN='',DROP=()):
    """groups of questions asked again in another paper: near-identical wording, plus the hand-reviewed groups in MAN, minus DROP. T: question id -> text"""
    Y={q['i']:q['y'] for q in QS}
    def stem(i):
        s=re.sub(r'^\d+\.\s*','',T[i]); s=re.split(r'[\(\[]?1[\)\]]',s)[0]+' '+s
        return re.findall(r'[a-z0-9+#]+',s.lower())
    W={q['i']:stem(q['i']) for q in QS if not(q['t'].startswith('HIN'))}
    ids=list(W);sets={i:set(W[i]) for i in ids};par={i:i for i in ids};cand=[]
    def f(i):
        while par[i]!=i:i=par[i]
        return i
    for a in range(len(ids)):
        for b in range(a+1,len(ids)):
            x,z=ids[a],ids[b]
            if Y[x]==Y[z]:continue
            j=len(sets[x]&sets[z])/max(1,len(sets[x]|sets[z]))
            if j>.5 and difflib.SequenceMatcher(None,W[x],W[z]).ratio()>.66: cand.append((x,z)); par[f(x)]=f(z)
    # reviewed by hand: same question or same fact asked again
    for g in MAN.split('|') if MAN else []:
        g=[x for x in g.split() if x in par]
        for x in g[1:]: par[f(x)]=f(g[0])
    G={}
    for i in ids:G.setdefault(f(i),[]).append(i)
    REP=sorted([sorted(g) for g in G.values() if len(g)>1 and set(g) not in DROP],key=lambda g:(-len(g),g))

    return REP
