exec(open(__import__('os').path.join(__import__('os').path.dirname(__file__),'roster_base.py')).read().split("from collections import Counter")[0])
C=[(n,(2 if n=="Quaxly" else b),t) for n,b,t in C]
NEW=[("Reshiram",8,"Dr Fi"),("Palkia",8,"W Dr"),("Ho-Oh",8,"Fi Fl"),("Celebi",8,"P G"),("Shaymin",8,"G"),("Arceus",8,"N"),("Regigigas",8,"N"),
("Dratini",3,"Dr"),("Dragonair",5,"Dr"),("Dragonite",7,"Dr Fl"),
("Horsea",2,"W"),("Seadra",4,"W"),("Kingdra",6,"W Dr"),
("Applin",2,"G Dr"),("Flapple",4,"G Dr"),("Appletun",4,"G Dr"),("Dipplin",5,"G Dr"),("Hydrapple",7,"G Dr"),
("Turtonator",5,"Fi Dr"),("Goomy",4,"Dr"),("Sliggoo",5,"Dr"),("Goodra",6,"Dr"),("Tatsugiri",4,"Dr W"),("Axew",4,"Dr"),("Fraxure",6,"Dr"),("Haxorus",7,"Dr"),("Drampa",6,"N Dr"),("Duraludon",6,"Dr Gr"),
("Meowth",1,"N"),("Persian",3,"N"),("Lillipup",2,"N"),("Herdier",4,"N"),("Stoutland",6,"N"),("Slakoth",2,"N"),("Vigoroth",4,"N"),("Slaking",6,"N"),("Lickitung",4,"N"),("Lickilicky",6,"N"),("Smeargle",4,"N"),("Litleo",3,"Fi N"),("Pyroar",5,"Fi N"),("Porygon",3,"N"),("Porygon2",5,"N"),("Porygon-Z",7,"N"),("Tauros",5,"N"),("Zangoose",5,"N"),("Miltank",5,"N"),("Kangaskhan",7,"N"),("Bouffalant",7,"N"),
("Vulpix",2,"Fi"),("Ninetales",4,"Fi"),("Growlithe",3,"Fi"),("Arcanine",6,"Fi"),("Charcadet",4,"Fi"),("Armarouge",7,"Fi P"),("Ceruledge",7,"Fi P"),("Torkoal",6,"Fi"),("Heatmor",6,"Fi"),
("Shellder",3,"W"),("Cloyster",5,"W"),("Psyduck",3,"W"),("Golduck",4,"W"),("Wailmer",4,"W"),("Wailord",6,"W"),("Lapras",7,"W"),("Dondozo",7,"W"),("Relicanth",7,"W Gr"),
("Oddish",2,"G D"),("Gloom",4,"G D"),("Vileplume",6,"G D"),("Bellossom",6,"G"),("Scyther",3,"G Fl"),("Scizor",5,"G Gr"),("Exeggcute",3,"G P"),("Exeggutor",7,"G P"),("Tropius",6,"G Fl"),
("Abra",1,"P"),("Kadabra",3,"P"),("Alakazam",5,"P"),("Spoink",1,"P"),("Grumpig",3,"P"),("Meditite",2,"Fg P"),("Medicham",4,"Fg P"),("Inkay",3,"D P"),("Malamar",5,"D P"),("Misdreavus",4,"P"),("Mismagius",6,"P"),
("Timburr",2,"Fg"),("Gurdurr",4,"Fg"),("Conkeldurr",7,"Fg"),("Mankey",2,"Fg"),("Primeape",4,"Fg"),("Scraggy",3,"D Fg"),("Scrafty",5,"D Fg"),("Pancham",4,"Fg"),("Pangoro",6,"Fg D"),("Falinks",5,"Fg"),("Sawk",5,"Fg"),("Kubfu",6,"Fg"),("Urshifu",8,"Fg D"),("Zamazenta",8,"Fg"),("Terrakion",7,"Gr Fg"),("Cobalion",7,"Gr Fg"),
("Purrloin",1,"D"),("Liepard",4,"D"),("Absol",5,"D"),("Darkrai",7,"D"),("Ting-Lu",8,"D Gr")]
C=C+NEW
from collections import Counter
NAMES={"Fi":"Fire","W":"Water","G":"Grass","P":"Psychic","Fg":"Fighting","D":"Dark","E":"Electric","Fl":"Flying","Gr":"Ground","N":"Normal","Dr":"Dragon"}
assert len({n for n,_,_ in C})==len(C), [n for n,c in Counter(n for n,_,_ in C).items() if c>1]
mvp={"Fi","W","G","P","Fg","D","N","Dr"}
post=[n for n,b,ts in C if not set(ts.split())&mvp]
print("new",len(NEW),"total",len(C),"MVP",len(C)-len(post))
print("post",post)
T=[2,3,4,5,5,4,3,2]; TD=[0,1,3,5,6,6,5,2]
print("| Type | "+" | ".join(f"B{i}" for i in range(1,9))+" | Total |"); print("|---|"+"---|"*9)
for t in ["Fi","W","G","P","Fg","D","N","Dr","E","Fl","Gr"]:
    tgt=TD if t=="Dr" else T
    have=Counter(b for n,b,ts in C if t in ts.split())
    cells=[f"{have[i+1]}/{tgt[i]}"+(" ✅" if have[i+1]==tgt[i] else (" ▲" if have[i+1]>tgt[i] else "")) for i in range(8)]
    print(f"| {NAMES[t]} | "+" | ".join(cells)+f" | {sum(have.values())}/{sum(tgt)} |")
mc=Counter(b for n,b,ts in C if set(ts.split())&mvp); print("MVP badges",[mc[i] for i in range(1,9)])
