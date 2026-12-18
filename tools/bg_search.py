"""Search the saved Battlegrounds database by text or name (regex). See docs/reference/README.md."""
import argparse,json,os,re
a=argparse.ArgumentParser(); a.add_argument("pattern"); a.add_argument("--kind"); a.add_argument("--type"); a.add_argument("--tier",type=int); a.add_argument("--pool",choices=["current","legacy","both"],default="both"); a=a.parse_args()
r=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","docs","reference"); n=0
cards=[]
for pool,f in (("current","hsbg-cards.json"),("legacy","hsbg-cards-legacy.json")):
    if a.pool in (pool,"both"): cards+=[dict(c,_pool=pool) for c in json.load(open(os.path.join(r,f)))]
for c in cards:
    if a.kind and c["kind"]!=a.kind or a.tier and c.get("tier")!=a.tier: continue
    if a.type and a.type.lower() not in [t.lower() for t in c.get("types",[])]: continue
    if not re.search(a.pattern,c["name"]+" "+c.get("text",""),re.I): continue
    n+=1; s=f" {c.get('attack',0)}/{c.get('health',0)}" if c["kind"]=="minion" else ""
    tag=" legacy" if c["_pool"]=="legacy" else ""; text=" ".join(c.get("text","").split())
    print(f"[{c['kind']} T{c.get('tier','-')}{s}{tag}] {c['name']} ({'/'.join(c.get('types',[])) or 'no type'}): {text}")
print(n,"cards")
