"""Print HSSC's key for the booklet typed as a paper. Run: python3 -I police/key.py <paper id>"""
import json,os,sys
S=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sets.json')));i=sys.argv[1];b=next(iter(S['order'][i]));k=S['keys'][i][b]
print('set',b);[print('  '.join(f"{n+1}:{'ABCD'[k[n][0]-1]}" for n in range(r,r+10))) for r in range(0,100,10)]
