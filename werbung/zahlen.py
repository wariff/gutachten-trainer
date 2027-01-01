"""Wertet die geposteten Videos aus. Aufruf: python3 zahlen.py <gespeicherte Antwort von list_posts mit status sent und includeMetrics true>.
Schreibt zahlen.md. Die Art je Video steht in zahlen-arten.json (Post-ID: [Name, Art]); neue Posts ohne Eintrag meldet das Skript."""
import json,sys,os,datetime as d,collections as co
O=os.path.dirname(os.path.abspath(__file__));r=json.load(open(sys.argv[1]))
t=r[0]["text"] if isinstance(r,list) else json.dumps(r);P=[e["node"] for e in json.JSONDecoder().raw_decode(t)[0]["edges"]]
AR=json.load(open(O+"/zahlen-arten.json"));Z=[];G=co.defaultdict(list)
for n in P:
    m={x["type"]:x["value"] for x in n.get("metrics") or []};s=((n["assets"] or [{}])[0].get("video") or {}).get("durationMs",0)/1000
    if n["id"] not in AR:print("Art fehlt:",n["id"],n["sentAt"],n["text"][:60])
    na,a=AR.get(n["id"],[n["text"][:30].replace("|"," "),"?"]);w=m.get("averageTimeWatched",0);v=int(m.get("views",0))
    z=(w,na,a,(d.datetime.fromisoformat(n["sentAt"].replace("Z","+00:00"))+d.timedelta(hours=1)).strftime("%d.%m. %H:%M"),v,s,int(m.get("reactions",0)),int(m.get("comments",0)),int(m.get("shares",0)))
    Z.append(z)
    if v>=200:G[a].append(z)
Z.sort(reverse=True);k=lambda x,q=1:f"{x:.{q}f}".replace(".",",")
o=["# Zahlen der geposteten Videos","","Stand "+max((n.get("metricsUpdatedAt") or "")[:16] for n in P).replace("T"," ")+" UTC, aus Buffer, erzeugt mit `zahlen.py`. Zeiten deutsche Winterzeit. Videos unter 200 Aufrufen (*) zählen nicht im Vergleich.","","| Art | Videos | Ø Sekunden | Ø Anteil gesehen |","|---|---|---|---|"]
for a,l in sorted(G.items(),key=lambda q:-sum(z[0] for z in q[1])/len(q[1])):o.append(f"| {a} | {len(l)} | {k(sum(z[0] for z in l)/len(l))} | {k(sum(100*z[0]/z[5] for z in l)/len(l),0)} % |")
o+=["","| Video | Art | Gepostet | Aufrufe | Ø Sekunden | Anteil | Likes | Kommentare | Geteilt |","|---|---|---|---|---|---|---|---|---|"]
for w,na,a,t,v,s,l,c,g in Z:o.append(f"| {na} | {a} | {t} | {v}{'*' if v<200 else ''} | {k(w)} | {k(100*w/s,0) if s else '?'} % | {l} | {c} | {g} |")
open(O+"/zahlen.md","w").write("\n".join(o)+"\n");print("\n".join(o))
