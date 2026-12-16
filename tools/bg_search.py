"""Search the saved Battlegrounds database by text or name (regex). See docs/reference/README.md."""
import argparse,json,os,re
a=argparse.ArgumentParser(); a.add_argument("pattern"); a.add_argument("--kind"); a.add_argument("--type"); a.add_argument("--tier",type=int); a=a.parse_args()
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","docs","reference","hsbg-cards.json"); n=0
for c in json.load(open(p)):
    if a.kind and c["kind"]!=a.kind or a.tier and c.get("tier")!=a.tier: continue
    if a.type and a.type.lower() not in [t.lower() for t in c.get("types",[])]: continue
    if not re.search(a.pattern,c["name"]+" "+c.get("text",""),re.I): continue
    n+=1; s=f" {c.get('attack',0)}/{c.get('health',0)}" if c["kind"]=="minion" else ""
    print(f"[{c['kind']} T{c.get('tier','-')}{s}] {c['name']} ({'/'.join(c.get('types',[])) or 'no type'}): {c.get('text','')}")
print(n,"cards")
