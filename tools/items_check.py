"""Checks docs/items.md: 3 items per type at Badges 3/4/5 (none for Normal), costs, and evolution items vs the roster."""
import os,re,sys
sys.dont_write_bytecode=True
import roster_check as r
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","docs","items.md")
I=[(n,int(b),t,int(c),x) for n,b,t,c,x in re.findall(r"^\| ([^|]+) \| (\d) \| (\w+) \| (\d) \| (.+) \|$",open(p).read(),re.M)]
bad=[]
if len({i[0] for i in I})!=len(I): bad.append("duplicate item")
for n,b,t,c,x in I:
    if not (1<=b<=6 and 1<=c<=3): bad.append(f"{n}: badge {b}, cost {c}")
for t in r.MVP:
    g=sorted(b for _,b,ty,_,_ in I if ty==r.NAMES[t])
    if g!=([] if t=="N" else [3,4,5]): bad.append(f"{r.NAMES[t]}: badges {g}")
need={(c["frm"],n,c["how"]) for n,c in r.CARDS.items() if c["frm"] and c["how"]!="T"}
have={(*m,n) for n,_,t,_,x in I if t=="Evolution" for m in re.findall(r"([\w-]+) → ([\w-]+)",x)}
if need!=have: bad.append(f"evolution mismatch: {sorted(need^have)}")
kind=lambda t:t if t in("Neutral","Evolution") else "Type"
print("Items:",len(I),{k:sum(kind(i[2])==k for i in I) for k in("Type","Neutral","Evolution")})
for b in range(1,7):
    e=[i for i in I if i[1]<=b]; s=2 if b>=5 else 1
    if e: print(f"Badge {b}: {len(e)} items can appear, {s} slot(s), a specific one shows in about 1 of {len(e)/s:.0f} shops")
print("Problems:",bad or "none"); sys.exit(bool(bad))
