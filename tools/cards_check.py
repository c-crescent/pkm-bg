"""Checks every card file against the roster: badge, types and stat budget. Run: python3 tools/cards_check.py"""
import glob,os,re,sys
from collections import Counter
sys.dont_write_bytecode=True
import roster_check as r
BUDGET=[6,8,10,12,15,18]; docs=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","docs")
seen,bad={},[]
for p in sorted(glob.glob(os.path.join(docs,"cards-*.md"))):
    f=os.path.basename(p); k=0
    for n,b,ty,a,h,tx in re.findall(r"^\| \**([\w-]+)\** \| (\d) \| ([\w/]+) \| (\d+)/(\d+) \| (.+) \|$",open(p).read(),re.M):
        k+=1; b=int(b); s=int(a)+int(h); c=r.CARDS.get(n)
        if not c: bad.append(f"{n}: not in roster"); continue
        if n in seen: bad.append(f"{n}: listed twice")
        seen[n]=(b,s,tx)
        if c["badge"]!=b: bad.append(f"{n}: badge {b}, roster has {c['badge']}")
        if {r.NAMES[t] for t in c["types"]}!=set(ty.split("/")): bad.append(f"{n}: type {ty}")
        if s>=BUDGET[b-1]: bad.append(f"{n}: {s} stats with text, vanilla budget is {BUDGET[b-1]}")
    print(f"{f}: {k} cards")
print(f"Written {len(seen)}/{len(r.CARDS)}")
for t in r.MVP:
    own=[n for n,c in r.CARDS.items() if t in c["types"]]; miss=[n for n in own if n not in seen]
    print(f"  {r.NAMES[t]}: {len(own)-len(miss)}/{len(own)}"+(f"  missing: {', '.join(miss)}" if miss else " ✅"))
print("Average Atk+HP per badge:",[round(sum(s for b,s,_ in seen.values() if b==i)/max(1,sum(b==i for b,_,_ in seen.values())),1) for i in range(1,7)])
print("Problems:",bad or "none"); sys.exit(bool(bad))
