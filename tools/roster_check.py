"""MVP roster (6 badges) and its checks. Run: python3 tools/roster_check.py [--lines]
This file is the source of truth for which cards are in the MVP, their badges and types."""
import sys
from collections import Counter
NAMES={"Fi":"Fire","W":"Water","G":"Grass","P":"Psychic","Fg":"Fighting","D":"Dark","N":"Normal","Dr":"Dragon","Fl":"Flying","Gr":"Ground","E":"Electric"}
MVP=["Fi","W","G","P","Fg","D","N","Dr"]
TARGET={t:[2,3,4,5,4,3] for t in MVP}; TARGET["Dr"]=[0,1,4,6,6,4]
# name, badge, types, evolves from (None = first stage), method (T = triple, else item)
R="""
#Fire
Charmander 1 Fi; Charmeleon 3 Fi <Charmander T; Charizard 5 Fi/Fl <Charmeleon T
Chimchar 1 Fi; Monferno 3 Fi/Fg <Chimchar T; Infernape 5 Fi/Fg <Monferno T
Scorbunny 2 Fi; Raboot 4 Fi <Scorbunny T; Cinderace 5 Fi <Raboot T
Vulpix 2 Fi; Ninetales 4 Fi <Vulpix Fire Stone
Charcadet 3 Fi; Armarouge 4 Fi/P <Charcadet Auspicious Armor
Torkoal 3 Fi
Reshiram 6 Dr/Fi *
Ho-Oh 6 Fi/Fl *
#Water
Totodile 1 W; Croconaw 3 W <Totodile T; Feraligatr 5 W <Croconaw T
Quaxly 2 W; Quaxwell 3 W <Quaxly T; Quaquaval 5 W/Fg <Quaxwell T
Froakie 2 W; Frogadier 4 W <Froakie T; Greninja 5 W/D <Frogadier T
Magikarp 1 W; Gyarados 6 W/Fl <Magikarp T
Wailmer 2 W; Wailord 4 W <Wailmer T
Psyduck 3 W; Golduck 4 W <Psyduck T
Shellder 3 W; Cloyster 4 W <Shellder Water Stone
Tatsugiri 4 Dr/W
Kyogre 6 W *
Palkia 6 W/Dr *
#Grass
Treecko 1 G; Grovyle 3 G <Treecko T; Sceptile 5 G <Grovyle T
Rowlet 1 G/Fl; Dartrix 3 G/Fl <Rowlet T; Decidueye 5 G/P <Dartrix T
Snivy 2 G; Servine 4 G <Snivy T; Serperior 5 G <Servine T
Oddish 2 G/D; Gloom 3 G/D <Oddish T; Vileplume 4 G/D <Gloom Leaf Stone
Applin 2 G/Dr; Flapple 4 G/Dr <Applin Tart Apple; Appletun 4 G/Dr <Applin Sweet Apple
Larvesta 4 G/Fi; Volcarona 6 G/Fi <Larvesta T
Tropius 3 G/Fl
Celebi 6 P/G *
Shaymin 6 G *
#Psychic
Abra 1 P; Kadabra 3 P <Abra T; Alakazam 4 P <Kadabra T
Spoink 1 P; Grumpig 3 P <Spoink T
Gastly 2 P/D; Haunter 3 P/D <Gastly T; Gengar 5 P/D <Haunter T
Ralts 2 P; Kirlia 4 P <Ralts T; Gardevoir 6 P <Kirlia T; Gallade 5 P/Fg <Kirlia Dawn Stone
Misdreavus 3 P; Mismagius 4 P <Misdreavus Dusk Stone
Mewtwo 6 P *
#Fighting
Machop 1 Fg; Machoke 3 Fg <Machop T; Machamp 4 Fg <Machoke T
Riolu 1 Fg; Lucario 3 Fg/Gr <Riolu T
Meditite 2 Fg/P; Medicham 4 Fg/P <Meditite T
Mankey 2 Fg; Primeape 4 Fg <Mankey T
Timburr 2 Fg; Gurdurr 3 Fg <Timburr T; Conkeldurr 5 Fg <Gurdurr T
Hawlucha 4 Fg/Fl
Kubfu 4 Fg *; Urshifu 6 Fg/D <Kubfu Scroll of Darkness *
Zamazenta 6 Fg *
Terrakion 6 Gr/Fg *
#Dark
Zubat 1 D/Fl; Golbat 3 D/Fl <Zubat T; Crobat 4 D/Fl <Golbat T
Purrloin 1 D; Liepard 4 D <Purrloin T
Houndour 2 D/Fi; Houndoom 4 D/Fi <Houndour T
Deino 3 D/Dr; Zweilous 5 D/Dr <Deino T; Hydreigon 6 D/Dr <Zweilous T
Absol 4 D
Darkrai 6 D *
#Normal
Pidgey 1 N/Fl; Pidgeotto 3 N/Fl <Pidgey T; Pidgeot 4 N/Fl <Pidgeotto T
Meowth 1 N; Persian 3 N <Meowth T
Eevee 2 N; Vaporeon 5 W <Eevee Water Stone; Flareon 5 Fi <Eevee Fire Stone; Leafeon 5 G <Eevee Leaf Stone; Espeon 5 P <Eevee Dawn Stone; Umbreon 5 D <Eevee Dusk Stone
Lillipup 2 N; Herdier 4 N <Lillipup T; Stoutland 5 N <Herdier T
Slakoth 2 N; Vigoroth 4 N <Slakoth T; Slaking 6 N <Vigoroth T
Porygon 3 N; Porygon2 4 N <Porygon Up-Grade; Porygon-Z 5 N <Porygon2 Dubious Disc
Lickitung 3 N; Lickilicky 5 N <Lickitung T
Smeargle 4 N
Terapagos 6 N *
Regigigas 6 N *
#Dragon
Dratini 3 Dr; Dragonair 5 Dr <Dratini T; Dragonite 6 Dr/Fl <Dragonair T
Gible 3 Dr/Gr; Gabite 4 Dr/Gr <Gible T; Garchomp 5 Dr/Gr <Gabite T
Axew 3 Dr; Fraxure 4 Dr <Axew T; Haxorus 5 Dr <Fraxure T
Duraludon 4 Dr/Gr
Druddigon 5 Dr
Drampa 5 N/Dr
"""
SECTIONS=[]; CARDS={}
for row in R.strip().splitlines():
    if row[0]=="#": SECTIONS.append((row[1:],[])); continue
    line=[]
    for part in row.split(";"):
        part=part.strip(); leg=part.endswith("*"); part=part.rstrip("* ")
        head,_,evo=part.partition(" <"); n,b,t=head.split()
        frm,how=(evo.split(" ",1) if evo else (None,None))
        assert n not in CARDS,f"duplicate {n}"
        CARDS[n]=dict(badge=int(b),types=t.split("/"),frm=frm,how=how,legendary=leg); line.append(n)
    SECTIONS[-1][1].append(line)
def check():
    bad=[]
    for n,c in CARDS.items():
        if not 1<=c["badge"]<=6: bad.append(f"{n}: badge {c['badge']}")
        if not set(c["types"])&set(MVP): bad.append(f"{n}: no MVP type")
        if c["frm"]:
            if c["frm"] not in CARDS: bad.append(f"{n}: earlier stage {c['frm']} missing")
            elif CARDS[c["frm"]]["badge"]>=c["badge"]: bad.append(f"{n}: not above {c['frm']}")
    return bad
def coverage():
    print("| Type | B1 | B2 | B3 | B4 | B5 | B6 | Total |\n|---|---|---|---|---|---|---|---|"); ok=True
    for t in MVP:
        h=Counter(c["badge"] for c in CARDS.values() if t in c["types"]); g=TARGET[t]
        ok&=[h[i+1] for i in range(6)]==g
        print(f"| {NAMES[t]} | "+" | ".join(f"{h[i+1]}/{g[i]} "+("✅" if h[i+1]==g[i] else "❌") for i in range(6))+f" | {sum(h.values())}/{sum(g)} |")
    return ok
def lines():
    for s,ls in SECTIONS:
        print(f"\n### {s}\n| Line | Badges | Game types | Evolution |\n|---|---|---|---|")
        for l in ls:
            f=lambda k:" / ".join(k)
            ty=[ "/".join(NAMES[x] for x in CARDS[n]["types"]) for n in l]
            ev=[f"{CARDS[n]['frm']} → {n}: "+("T" if CARDS[n]["how"]=="T" else f"S ({CARDS[n]['how']})") for n in l if CARDS[n]["frm"]]
            print(f"| {f(l)} | {f(str(CARDS[n]['badge']) for n in l)} | {ty[0] if len(set(ty))==1 else ' · '.join(ty)} | {'; '.join(ev) or ('Legendary' if CARDS[l[0]]['legendary'] else '—')} |")
if __name__=="__main__":
    if "--lines" in sys.argv: lines(); print()
    ok=coverage(); bad=check(); m=Counter(c["badge"] for c in CARDS.values())
    print("\nMVP cards:",len(CARDS),"| per badge:",[m[i] for i in range(1,7)])
    b6=[n for n,c in CARDS.items() if c["badge"]==6]
    print("Badge 6:",len(b6),"of which legendary/mythical:",sum(CARDS[n]["legendary"] for n in b6))
    print("Rule problems:",bad or "none"); sys.exit(0 if ok and not bad else 1)
