C=[("Charmander",1,"Fi"),("Charmeleon",3,"Fi"),("Charizard",5,"Fi Fl"),
("Totodile",1,"W"),("Croconaw",3,"W"),("Feraligatr",5,"W"),
("Treecko",1,"G"),("Grovyle",3,"G"),("Sceptile",5,"G"),
("Chimchar",1,"Fi"),("Monferno",3,"Fi Fg"),("Infernape",5,"Fi Fg"),
("Snivy",2,"G"),("Servine",4,"G"),("Serperior",6,"G"),
("Froakie",2,"W"),("Frogadier",4,"W"),("Greninja",6,"W D"),
("Rowlet",1,"G Fl"),("Dartrix",3,"G Fl"),("Decidueye",5,"G P"),
("Scorbunny",2,"Fi"),("Raboot",4,"Fi"),("Cinderace",6,"Fi"),
("Quaxly",1,"W"),("Quaxwell",3,"W"),("Quaquaval",5,"W Fg"),
("Pichu",1,"E"),("Pikachu",2,"E"),("Raichu",4,"E"),("ARaichu",4,"E P"),
("Mareep",1,"E"),("Flaaffy",3,"E"),("Ampharos",4,"E"),
("Shinx",1,"E"),("Luxio",3,"E"),("Luxray",4,"E"),
("Ralts",2,"P"),("Kirlia",4,"P"),("Gardevoir",6,"P"),("Gallade",6,"P Fg"),
("Gastly",2,"P D"),("Haunter",4,"P D"),("Gengar",6,"P D"),
("Machop",1,"Fg"),("Machoke",3,"Fg"),("Machamp",4,"Fg"),("Riolu",1,"Fg"),("Lucario",3,"Fg Gr"),
("Hawlucha",6,"Fg Fl"),
("Zubat",1,"D Fl"),("Golbat",3,"D Fl"),("Crobat",4,"D Fl"),("Houndour",2,"D Fi"),("Houndoom",4,"D Fi"),
("Deino",3,"D Dr"),("Zweilous",5,"D Dr"),("Hydreigon",7,"D Dr"),
("Larvitar",3,"Gr"),("Pupitar",5,"Gr"),("Tyranitar",7,"Gr D"),
("Gible",3,"Dr Gr"),("Gabite",5,"Dr Gr"),("Garchomp",7,"Dr Gr"),
("Onix",2,"Gr"),("Steelix",5,"Gr"),("Drilbur",4,"Gr"),("Excadrill",6,"Gr"),
("Pidgey",1,"N Fl"),("Pidgeotto",3,"N Fl"),("Pidgeot",4,"N Fl"),
("Magikarp",1,"W"),("Gyarados",6,"W Fl"),
("Larvesta",4,"G Fi"),("Volcarona",7,"G Fi"),
("Eevee",2,"N"),("Vaporeon",5,"W"),("Jolteon",5,"E"),("Flareon",5,"Fi"),("Leafeon",5,"G"),("Espeon",5,"P"),("Umbreon",5,"D"),("Sylveon",5,"P"),
("Druddigon",6,"Dr"),("Glaceon",5,"W"),
("Zapdos",8,"E Fl"),("Mewtwo",8,"P"),("Groudon",8,"Gr"),("Kyogre",8,"W")]
from collections import Counter
import itertools
NAMES={"Fi":"Fire","W":"Water","G":"Grass","P":"Psychic","Fg":"Fighting","D":"Dark","E":"Electric","Fl":"Flying","Gr":"Ground","N":"Normal","Dr":"Dragon"}
print("total",len(C))
c=Counter(b for _,b,_ in C); print("| Cards | "+" | ".join(str(c[i]) for i in range(1,9))+" |")
tri={"Fire/Water/Grass":{"Fi","W","G"},"Psychic/Fighting/Dark":{"P","Fg","D"},"Electric/Flying/Ground":{"E","Fl","Gr"}}
neutral={"N","Dr"}
for a,b in itertools.combinations(tri,2):
    act=tri[a]|tri[b]|neutral; pool=[bd for n,bd,ts in C if set(ts.split())&act]
    c=Counter(pool); print(f"| {a} + {b} | {len(pool)} | "+" | ".join(str(c[i]) for i in range(1,9))+" |")
tc=Counter(t for *_,ts in C for t in ts.split())
print({NAMES[k]:v for k,v in tc.items()})
# neutral-only cards
print([n for n,b,ts in C if set(ts.split())<=neutral])

print()
T=[2,3,4,5,5,4,3,2]; TD=[0,1,3,5,6,6,5,2]
order=["Fi","W","G","P","Fg","D","E","Fl","Gr","N","Dr"]
print("| Type | "+" | ".join(f"B{i}" for i in range(1,9))+" | Total |")
print("|---|"+"---|"*9)
tot_gap=0
for t in order:
    tgt=TD if t=="Dr" else T
    have=Counter(b for n,b,ts in C if t in ts.split())
    cells=[]
    for i in range(8):
        h=have[i+1]; g=tgt[i]
        cells.append(f"{h}/{g}" + (" ✅" if h==g else (" ▲" if h>g else "")))
        tot_gap+=max(0,g-h)
    print(f"| {NAMES[t]} | "+" | ".join(cells)+f" | {sum(have.values())}/{sum(tgt)} |")
print("missing slots",tot_gap)
