import re,json,fitz,sys
from datetime import date,timedelta
from pathlib import Path
if len(sys.argv)!=2:
 raise SystemExit("Usage: python scripts/import-kmk.py <directory-with-official-pdfs>")
folder=Path(sys.argv[1])
root=Path(__file__).resolve().parents[1]
states=["BW","BY","BE","BB","HB","HH","HE","MV","NI","NW","RP","SL","SN","ST","SH","TH"]
names=["Baden-Württemberg","Bayern","Berlin","Brandenburg","Bremen","Hamburg","Hessen","Mecklenburg-Vorpommern","Niedersachsen","Nordrhein-Westfalen","Rheinland-Pfalz","Saarland","Sachsen","Sachsen-Anhalt","Schleswig-Holstein","Thüringen"]
kinds=["Herbst","Weihnachten","Winter","Ostern/Frühjahr","Himmelfahrt/Pfingsten","Sommer"]
pat=re.compile(r"(\d{1,2})\.(\d{1,2})\.?(?:\s*[-–−]\s*(\d{1,2})\.(\d{1,2})\.?)?")
src="https://www.kmk.org/fileadmin/Dateien/pdf/Ferienkalender/"
data={}
for y in range(2021,2028):
 fname=f"FER{y}_{(y+1)%100:02}"+("-neu" if y<2024 else "")+".pdf"
 doc=fitz.open(folder/fname);p=doc[0]
 shapes=[[item[1] for item in d['items'] if item[0]=='re'] for d in p.get_drawings()]
 vx=max(([r for r in group if r.height>300 and r.width<2] for group in shapes),key=len)
 hy=max(([r for r in group if r.width>645 and r.height<1.6] for group in shapes),key=len)
 xs=sorted((r.x0+r.x1)/2 for r in vx);ys=sorted((r.y0+r.y1)/2 for r in hy)
 if y<2024:
  t=p.find_tables(strategy="lines_strict").tables[0]
  assert t.row_count==17 and t.col_count==7
  rows=[[x.strip() for x in row] for row in t.extract()[1:]]
 else:
  assert len(xs)==8 and len(ys)==18,(fname,xs,ys)
  rows=[[p.get_textbox(fitz.Rect(left,top,right,bottom)).strip() for left,right in zip(xs,xs[1:])] for top,bottom in zip(ys[1:],ys[2:])]
 cells=[]
 for st,name,cols in zip(states,names,rows):
  assert re.sub(r"^\d+\s+", "",cols[0]).startswith(name),(fname,name,cols[0])
  move=re.search(r"\((\d+)\)",cols[0])
  events=[]
  for i,t in enumerate(cols[1:]):
   if t=="--":continue
   assert t and not re.sub(r"[\s,/]|und","",pat.sub("",t)),(fname,name,i,t)
   for dd,mm,endD,endM in pat.findall(t):
    m,d=int(mm),int(dd)
    year=y if i==0 or i==1 and m>=8 else y+1
    s=date(year,m,d)
    end=date(year+((int(endM),int(endD))<(m,d)),int(endM),int(endD)) if endD else s
    assert (end-s).days<65,(fname,name,t)
    events.append([s.isoformat(),(end+timedelta(days=1)).isoformat(),kinds[i]])
  cells.append((st,{"events":sorted(events),"movable":int(move[1]) if move else None}))
 stand=re.search(r"Stand:\s*(\d{2}\.\d{2}\.\d{4})",p.get_text()).group(1)
 data[str(y)]={"source":src+fname,"version":stand,"states":dict(cells)}
 print(y, sum(len(v["events"]) for _,v in cells),file=sys.stderr)
blocks=[]
for y,row in data.items():
 entries=[f"      {json.dumps(st)}: {json.dumps(v,ensure_ascii=False)}" for st,v in row["states"].items()]
 meta=f'    "source": {json.dumps(row["source"])},\n    "version": {json.dumps(row["version"])},'
 blocks.append(f'  "{y}": {{\n'+meta+'\n    "states": {\n'+",\n".join(entries)+'\n    }\n  }')
(root/'ferien-archiv.json').write_text("{\n"+",\n".join(blocks)+"\n}\n")
base=json.loads((root/'ferien.json').read_text())["states"]
for st in states:
 old={(a,b) for a,b,*_ in base[st]}; new={(a,b) for a,b,*_ in data["2026"]["states"][st]["events"]}
 if old!=new:print(st,"iCal only:",sorted(old-new),"PDF only:",sorted(new-old))
