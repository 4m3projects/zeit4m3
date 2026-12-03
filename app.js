"use strict";
const regions={BW:"Baden-Württemberg",BY:"Bayern",BE:"Berlin",BB:"Brandenburg",HB:"Bremen",HH:"Hamburg",HE:"Hessen",MV:"Mecklenburg-Vorpommern",NI:"Niedersachsen",NW:"Nordrhein-Westfalen",RP:"Rheinland-Pfalz",SL:"Saarland",SN:"Sachsen",ST:"Sachsen-Anhalt",SH:"Schleswig-Holstein",TH:"Thüringen"};
const cities={"Europe/Berlin":"Berlin","Europe/London":"London","Europe/Paris":"Paris","Europe/Istanbul":"Istanbul","Europe/Zurich":"Zürich","Europe/Vienna":"Wien","America/New_York":"New York","America/Los_Angeles":"Los Angeles","America/Sao_Paulo":"São Paulo","Africa/Johannesburg":"Johannesburg","Asia/Dubai":"Dubai","Asia/Kolkata":"Neu-Delhi","Asia/Singapore":"Singapur","Asia/Tokyo":"Tokio","Asia/Seoul":"Seoul","Australia/Sydney":"Sydney","Pacific/Auckland":"Auckland","UTC":"UTC"};
const pad=n=>String(n).padStart(2,"0");
const key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const localDay=(y,m,d)=>new Date(y,m,d,12);
function span(ms,precise=false){
 const v=Math.max(0,ms),s=precise?Math.floor(v/1000):Math.ceil(v/1000);
 return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(pad).join(":")+(precise?","+pad(Math.floor(v/10)%100):"");
}
function easter(y){
 const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),q=h+l-7*m+114;
 return localDay(y,Math.floor(q/31)-1,q%31+1);
}
function holidays(y,region){
 if(y<2026||y>2035)return {};
 const t={},fixed=(m,d,n)=>{t[key(localDay(y,m-1,d))]=n;};
 const add=(when,states,m,d,n)=>{if(states.includes(when))fixed(m,d,n);};
 const es=easter(y),rel=(d,n)=>{t[key(localDay(y,es.getMonth(),es.getDate()+d))]=n;};
 fixed(1,1,"Neujahr");fixed(5,1,"Tag der Arbeit");fixed(10,3,"Tag der Deutschen Einheit");fixed(12,25,"1. Weihnachtstag");fixed(12,26,"2. Weihnachtstag");
 rel(-2,"Karfreitag");rel(1,"Ostermontag");rel(39,"Christi Himmelfahrt");rel(50,"Pfingstmontag");
 if(region==="BB"){rel(0,"Ostersonntag");rel(49,"Pfingstsonntag");}
 if(["BW","BY","HE","NW","RP","SL"].includes(region))rel(60,"Fronleichnam");
 add(region,["BW","BY","ST"],1,6,"Heilige Drei Könige");add(region,["BE","MV"],3,8,"Internationaler Frauentag");
 add(region,["SL"],8,15,"Mariä Himmelfahrt");add(region,["TH"],9,20,"Weltkindertag");
 add(region,["BB","HB","HH","MV","NI","SN","ST","SH","TH"],10,31,"Reformationstag");
 add(region,["BW","BY","NW","RP","SL"],11,1,"Allerheiligen");
 if(region==="SN"){const d=localDay(y,10,22);d.setDate(22-((d.getDay()+4)%7));t[key(d)]="Buß- und Bettag";}
 return t;
}
function nextAlarm(now,hh,mm){
 const d=new Date(now);d.setHours(hh,mm,0,0);
 if(d<=now){d.setDate(d.getDate()+1);d.setHours(hh,mm,0,0);}
 return d;
}
function stepTime(value,maximum,steps){
 const n=Number(value), base=Number.isFinite(n)?Math.min(maximum,Math.max(0,Math.trunc(n))):0;
 const size=maximum+1;
 return ((base+steps)%size+size)%size;
}
if(typeof module!=="undefined")module.exports={regions,easter,holidays,nextAlarm,span,key,stepTime};
if(typeof document!=="undefined"){
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const el=(tag,txt,cls)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;if(cls)a.className=cls;return a;};
 const set=(sel,s)=>{const a=$(sel);if(a.textContent!==s)a.textContent=s;};
 let saved={};try{saved=JSON.parse(localStorage.getItem("zeit4m3:v1"))||{};}catch{}
 function save(){try{localStorage.setItem("zeit4m3:v1",JSON.stringify(saved));}catch{}}
 const views={weltuhr:"Weltuhr",stoppuhr:"Stoppuhr",timer:"Timer",wecker:"Wecker",kalender:"Kalender"};
 let mode="weltuhr";
 function route(){
  const h=location.hash.slice(1);mode=Object.hasOwn(views,h)?h:"weltuhr";
  all(".view").forEach(s=>s.hidden=s.id!==mode);
  all(".top nav a").forEach(a=>a.hash==="#"+mode?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  set("#crumb",views[mode]);document.title=views[mode]+" · Zeit4M3";
  if(mode==="kalender")calendar();if(mode==="weltuhr")clock();if(mode==="stoppuhr")stop();if(mode==="timer")timer();if(mode==="wecker")updateAlarms(Date.now());
 }
 window.addEventListener("hashchange",()=>{route();window.scrollTo(0,0);});
 const formats=new Map();
 function fmt(zone,kind){
  const k=zone+kind;if(!formats.has(k))formats.set(k,new Intl.DateTimeFormat("de-DE",{
   ...(zone?{timeZone:zone}:{}),...(kind==="time"?{hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}:
   kind==="date"?{weekday:"long",day:"numeric",month:"long",year:"numeric"}:{timeZoneName:"shortOffset",hour:"numeric"})
  }));return formats.get(k);
 }
 const cityEntries=Object.entries(cities);cityEntries.sort((a,b)=>a[1].localeCompare(b[1],"de"));
 let selected=Array.isArray(saved.cities)?[...new Set(saved.cities.filter(z=>Object.hasOwn(cities,z)))]:["Europe/Berlin","America/New_York","Asia/Tokyo"];
 let display=new Map();
 function renderCities(){
  display=new Map();
  $("#zone").replaceChildren(...cityEntries.filter(([z])=>!selected.includes(z)).map(([z,name])=>new Option(name,z)));
  $("#zone-form button").disabled=!$("#zone").options.length;
  const list=$("#zones");list.replaceChildren();
  selected.forEach(z=>{
   const card=el("article"),head=el("div","","city-head"),remove=el("button","Entfernen","remove");
   remove.type="button";remove.setAttribute("aria-label",cities[z]+" entfernen");
   remove.addEventListener("click",()=>{selected=selected.filter(x=>x!==z);saved.cities=selected;save();renderCities();$("#zone").focus();});
   head.append(el("h3",cities[z]),remove);
   const reading=el("p","","digits"),date=el("p","","hint");card.append(head,reading,date);list.append(card);display.set(z,[reading,date]);
  });clock();
 }
 $("#zone-form").addEventListener("submit",e=>{e.preventDefault();const z=$("#zone").value;if(!Object.hasOwn(cities,z)||selected.includes(z))return;selected.push(z);saved.cities=selected;save();renderCities();});
 set("#local-zone",Intl.DateTimeFormat().resolvedOptions().timeZone||"Gerätezeit");
 let lastClock=0;
 function clock(){
  const n=new Date();lastClock=n.getTime();set("#local-time",fmt("","time").format(n));set("#local-date",fmt("","date").format(n));
  for(const [z,[t,d]] of display){t.textContent=fmt(z,"time").format(n);d.textContent=fmt(z,"date").format(n)+" · "+fmt(z,"offset").formatToParts(n).find(p=>p.type==="timeZoneName")?.value;}
 }
 let ac,signalBuffer,preview=null,previewVersion=0;
 const signals={timer:{},alarm:{}};
 function enableAudio(){
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return Promise.resolve(false);
  try{ac??=new Audio();return ac.resume().then(()=>ac.state==="running",()=>false);}catch{return Promise.resolve(false);}
 }
 function ringBuffer(){
  if(signalBuffer)return signalBuffer;
  const rate=ac.sampleRate;
  signalBuffer=ac.createBuffer(1,Math.round(2.4*rate),rate);
  const samples=signalBuffer.getChannelData(0);
  [0,.28,.56,.94,1.22,1.5].forEach((delay,i)=>{
   const at=Math.round(delay*rate),frequency=i%3===2?990:740;
   for(let frame=0;frame<.205*rate;frame++){
    const t=frame/rate,envelope=Math.min(1,t/.025,(.205-t)/.125);
    samples[at+frame]=.32*envelope*Math.sin(2*Math.PI*frequency*t);
   }
  });
  return signalBuffer;
 }
 function playSignal(kind,repeat,onEnd){
  if(!ac||ac.state!=="running")return null;
  try{
   const source=ac.createBufferSource(), gain=ac.createGain();
   source.buffer=ringBuffer();source.loop=repeat;gain.gain.value=signals[kind].volume/100;
   source.connect(gain);gain.connect(ac.destination);
   source.onended=()=>{source.disconnect();gain.disconnect();onEnd?.();};
   source.start();
   return {source,gain,kind};
  }catch{return null;}
 }
 function stopSound(sound){if(sound){try{sound.source.stop();}catch{}}}
 function stopPreview(){previewVersion++;stopSound(preview);preview=null;}
 function stopSignal(kind){
  const signal=signals[kind];stopSound(signal.sound);signal.sound=null;
  $("#alert-"+kind).hidden=true;
 }
 function signalEnded(kind,message){
  if(kind==="alarm"&&signals.alarm.sound){set("#alert-alarm-text",message);return;}
  stopPreview();stopSignal(kind);
  const signal=signals[kind],wantLoop=signal.repeat;
  const button=$("#dismiss-"+kind);
  const sound=playSignal(kind,wantLoop,()=>{
   if(signal.sound!==sound)return;
   signal.sound=null;
   button.textContent="Schließen";
   });
  signal.sound=sound;
  set("#alert-"+kind+"-text",sound?message:message+" Der Browser konnte keinen Ton abspielen.");
  button.textContent=sound?"Ton ausschalten":"Schließen";
  $("#alert-"+kind).hidden=false;
 }
 for(const kind of Object.keys(signals)){
  const signal=signals[kind],volume=$("#"+kind+"-volume"),repeat=$("#"+kind+"-repeat");
  const cfg=saved[kind+"Sound"];
  signal.volume=Number.isInteger(cfg?.volume)&&cfg.volume>=0&&cfg.volume<=100?cfg.volume:75;
  signal.repeat=cfg?.repeat!==false;
  volume.value=signal.volume;repeat.value=signal.repeat?"repeat":"once";
  const updateVolume=()=>{
   const value=signal.volume+" %";set("#"+kind+"-volume-value",value);volume.setAttribute("aria-valuetext",value);
   for(const sound of [signal.sound,preview?.kind===kind?preview:null])if(sound)sound.gain.gain.setTargetAtTime(signal.volume/100,ac.currentTime,.015);
  };
  const persist=()=>{saved[kind+"Sound"]={volume:signal.volume,repeat:signal.repeat};save();};
  updateVolume();
  volume.addEventListener("input",()=>{signal.volume=Number(volume.value);updateVolume();persist();});
  repeat.addEventListener("change",()=>{signal.repeat=repeat.value==="repeat";persist();});
  $("#dismiss-"+kind).addEventListener("click",()=>stopSignal(kind));
  $("#"+kind+"-test").addEventListener("click",async()=>{
   const status="#"+kind+"-test-state";
   if(Object.values(signals).some(s=>s.sound)){set(status,"Schalte zuerst den laufenden Signalton aus.");return;}
   stopPreview();const version=previewVersion;set(status,"");
   const ready=await enableAudio();
   if(version!==previewVersion)return;
   if(!ready||!(preview=playSignal(kind,false,()=>{if(version===previewVersion)preview=null;})))set(status,"Der Browser konnte den Ton nicht freigeben.");
  });
 }
 let sw=null,swAccum=0,laps=0,lastLap=0;
 const elapsed=()=>swAccum+(sw===null?0:performance.now()-sw);
 function stop(){
  set("#stop-read",span(elapsed(),true));set("#stop-start",sw===null?swAccum?"Weiter":"Start":"Pause");
  $("#stop-lap").disabled=sw===null;
 }
 $("#stop-start").addEventListener("click",()=>{if(sw!==null){swAccum=elapsed();sw=null;}else sw=performance.now();stop();});
 $("#stop-reset").addEventListener("click",()=>{sw=null;swAccum=0;laps=0;lastLap=0;$("#laps").replaceChildren();stop();});
 $("#stop-lap").addEventListener("click",()=>{const t=elapsed(),a=el("li",span(t-lastLap,true)+" · Gesamt "+span(t,true));a.value=++laps;lastLap=t;$("#laps").prepend(a);});
 let timerEnd=null,remaining=null;
 const alarms=new Map();
 const alarmClock=new Intl.DateTimeFormat("de-DE",{hour:"2-digit",minute:"2-digit"});
 const alarmDate=new Intl.DateTimeFormat("de-DE",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 const durationFields=["hours","minutes","seconds"].map(id=>$("#"+id)),preset=$("#timer-preset");
 const alarmFields=[$("#alarm-hours"),$("#alarm-minutes")];
 for(const input of all("[data-time-part]")){
  const name=input.labels[0].textContent;
  const change=steps=>{
   input.value=pad(stepTime(input.value,Number(input.max),steps));
   input.dispatchEvent(new Event("input",{bubbles:true}));
  };
  const keys=el("div","","time-keys");
  for(const [delta,label,sign] of [[-1,"verringern","−"],[1,"erhöhen","+"]]){
   const button=el("button",sign);
   button.type="button";button.setAttribute("aria-label",name+" "+label);
   let delay,interval,pointer=null,repeated=false;
   const stop=()=>{clearTimeout(delay);clearInterval(interval);pointer=null;};
   button.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||e.button!==0||pointer!==null)return;
    pointer=e.pointerId;repeated=false;button.setPointerCapture(pointer);
    delay=setTimeout(()=>{repeated=true;change(delta);interval=setInterval(()=>change(delta),85);},380);
   });
   for(const event of ["pointerup","pointercancel","lostpointercapture"]){
    button.addEventListener(event,e=>{if(e.pointerId===pointer)stop();});
   }
   button.addEventListener("keydown",e=>{
    if((e.key===" "||e.key==="Enter")&&e.repeat)e.preventDefault();
   });
   button.addEventListener("click",e=>{if(e.detail===0||!repeated)change(delta);repeated=false;});
   button.addEventListener("contextmenu",e=>e.preventDefault());
   window.addEventListener("blur",stop);
   document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
   window.addEventListener("hashchange",stop);
   keys.append(button);
  }
  input.after(keys);
  let drag=null,ignoreClick=false;
  input.addEventListener("pointerdown",e=>{
   if(e.pointerType!=="touch"||!e.isPrimary)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,steps:0};ignoreClick=false;
  });
  input.addEventListener("pointermove",e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dy=drag.y-e.clientY,dx=e.clientX-drag.x;
   if(!ignoreClick){
    if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>12){drag=null;return;}
    if(Math.abs(dy)<14)return;
    ignoreClick=true;input.setPointerCapture(e.pointerId);
   }
   const steps=Math.trunc(dy/14);
   if(steps!==drag.steps){change(steps-drag.steps);drag.steps=steps;}
  });
  for(const event of ["pointerup","pointercancel"]){
   input.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
  }
  input.addEventListener("click",e=>{if(ignoreClick&&(e.pointerType==="touch"||e.sourceCapabilities?.firesTouchEvents)){e.preventDefault();ignoreClick=false;}});
  input.addEventListener("blur",()=>{if(input.validity.valid)input.value=pad(Number(input.value));});
  if(input.validity.valid)input.value=pad(Number(input.value));
 }
 const presets=new Set([...preset.options].slice(1).map(o=>Number(o.value)));
 function inputMS(){const [h,m,s]=durationFields.map(f=>Number(f.value));return (h*3600+m*60+s)*1000;}
 function fillDuration(s){
  const values=[Math.floor(s/3600),Math.floor(s/60)%60,s%60];
  durationFields.forEach((f,i)=>{f.value=pad(values[i]);});
 }
 function syncPreset(){
  const seconds=inputMS()/1000;preset.value=presets.has(seconds)?String(seconds):"";
 }
 if(Number.isInteger(saved.timerDuration)&&saved.timerDuration>=0&&saved.timerDuration<=86399)fillDuration(saved.timerDuration);
 if(typeof saved.alarmTime==="string"&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(saved.alarmTime)){
  const parts=saved.alarmTime.split(":");alarmFields.forEach((f,i)=>{f.value=parts[i];});
 }
 syncPreset();
 function rememberDuration(){
  syncPreset();
  if(durationFields.every(f=>f.validity.valid)){saved.timerDuration=inputMS()/1000;save();}
  if(timerEnd===null&&!(remaining>0)){remaining=null;timer();}
 }
 durationFields.forEach(f=>f.addEventListener("input",rememberDuration));
 preset.addEventListener("change",()=>{if(preset.value){fillDuration(Number(preset.value));rememberDuration();}else durationFields[0].focus();});
 function rememberAlarm(){
  if(alarmFields.every(f=>f.validity.valid)){saved.alarmTime=alarmFields.map(f=>pad(Number(f.value))).join(":");save();}
  alarmPreview(Date.now());
 }
 alarmFields.forEach(f=>f.addEventListener("input",rememberAlarm));
 function timer(){
  set("#timer-read",span(timerEnd===null?remaining??inputMS():timerEnd-Date.now()));
  $("#timer-pause").disabled=timerEnd===null&&!(remaining>0);
  set("#timer-pause",timerEnd===null&&remaining>0?"Fortsetzen":"Pause");
 }
 function audioStatus(target,text){set(target,text);enableAudio().then(ok=>{if(!ok&&$(target).textContent===text)set(target,text+" Ton nicht freigegeben.");});}
 $("#timer-form").addEventListener("submit",e=>{e.preventDefault();const ms=inputMS();if(ms<=0){set("#timer-state","Gib eine Dauer größer als null ein.");return;}
  rememberDuration();stopPreview();stopSignal("timer");timerEnd=Date.now()+ms;remaining=null;timer();audioStatus("#timer-state","Timer läuft.");});
 $("#timer-pause").addEventListener("click",()=>{
  if(timerEnd!==null){remaining=Math.max(0,timerEnd-Date.now());timerEnd=null;set("#timer-state","Timer pausiert.");}
  else if(remaining>0){timerEnd=Date.now()+remaining;remaining=null;audioStatus("#timer-state","Timer läuft.");}timer();
 });
 $("#timer-reset").addEventListener("click",()=>{timerEnd=null;remaining=null;stopSignal("timer");set("#timer-state","");timer();});
 function alarmDay(target,now){
  const n=new Date(now),later=new Date(n);
  later.setDate(n.getDate()+1);
  const day=key(new Date(target));
  return day===key(n)?"Heute":day===key(later)?"Morgen":"";
 }
 function alarmPreview(now){
  if(!alarmFields.every(f=>f.validity.valid)){set("#alarm-preview","");return;}
  const [h,m]=alarmFields.map(f=>Number(f.value)),target=+nextAlarm(now,h,m);
  const relative=alarmDay(target,now);
  set("#alarm-preview","Klingelt beim Hinzufügen: "+(relative?relative+", ":"")+alarmDate.format(target)+", "+alarmClock.format(target)+" Uhr.");
 }
 function addAlarm(target,now){
  const row=el("li","","alarm-entry"),info=el("div"),clock=el("strong",alarmClock.format(target)+" Uhr","alarm-time");
  const date=el("p","","hint"),count=el("p","Noch "+span(target-now),"alarm-count");
  count.setAttribute("role","timer");
  info.append(clock,date,count);
  const remove=el("button","Entfernen");
  remove.type="button";remove.setAttribute("aria-label","Wecker um "+alarmClock.format(target)+" Uhr entfernen");
  remove.addEventListener("click",()=>{
   const sibling=row.nextElementSibling?.querySelector("button")||row.previousElementSibling?.querySelector("button");
   alarms.delete(target);row.remove();$("#alarm-empty").hidden=alarms.size>0;
   set("#alarm-state","Wecker um "+alarmClock.format(target)+" Uhr entfernt.");
   (sibling||$("#alarm-list-heading")).focus();
  });
  row.append(info,remove);
  const following=[...alarms.keys()].filter(t=>t>target).sort((a,b)=>a-b)[0];
  $("#alarm-list").insertBefore(row,alarms.get(following)?.row??null);
  alarms.set(target,{row,date,count});$("#alarm-empty").hidden=true;
  updateAlarms(now);
 }
 function updateAlarms(now){
  alarmPreview(now);
  for(const [target,{date,count}] of alarms){
   const relative=alarmDay(target,now);
   const dateText=(relative?relative+" · ":"")+alarmDate.format(target),remainingText="Noch "+span(target-now);
   if(date.textContent!==dateText)date.textContent=dateText;
   if(count.textContent!==remainingText)count.textContent=remainingText;
  }
 }
 $("#alarm-now").addEventListener("click",()=>{
  const now=new Date(Date.now());
  alarmFields[0].value=pad(now.getHours());alarmFields[1].value=pad(now.getMinutes());
  rememberAlarm();
  set("#alarm-state","Aktuelle Uhrzeit übernommen. Noch kein neuer Wecker gestellt.");
 });
 $("#alarm-form").addEventListener("submit",e=>{
  e.preventDefault();if(!alarmFields.every(f=>f.validity.valid))return;
  const [h,m]=alarmFields.map(f=>Number(f.value)),now=Date.now(),target=+nextAlarm(now,h,m);
  if(alarms.has(target)){set("#alarm-state","Für "+alarmClock.format(target)+" Uhr ist schon ein Wecker gestellt.");return;}
  rememberAlarm();stopPreview();addAlarm(target,now);
  audioStatus("#alarm-state","Wecker für "+alarmClock.format(target)+" Uhr hinzugefügt.");
 });
 let lastAlarmSecond=-1;
 function tick(){
  const n=Date.now();if(mode==="weltuhr"&&Math.floor(n/1000)!==Math.floor(lastClock/1000))clock();
  if(timerEnd!==null&&n>=timerEnd){timerEnd=null;remaining=0;set("#timer-state","Timer abgelaufen.");signalEnded("timer","Der Timer ist abgelaufen.");}
  const due=[...alarms.keys()].filter(t=>t<=n).sort((a,b)=>a-b);
  if(due.length){
   for(const target of due){alarms.get(target).row.remove();alarms.delete(target);}
   $("#alarm-empty").hidden=alarms.size>0;
   const message=(due.length===1?"Weckzeit erreicht: ":"Weckzeiten erreicht: ")+due.map(t=>alarmClock.format(t)+" Uhr").join(", ")+".";
   set("#alarm-state",message);signalEnded("alarm",message);
  }
  if(mode==="wecker"&&Math.floor(n/1000)!==lastAlarmSecond){lastAlarmSecond=Math.floor(n/1000);updateAlarms(n);}
  if(mode==="stoppuhr"&&sw!==null)stop();if(mode==="timer")timer();
 }
 setInterval(tick,55);document.addEventListener("visibilitychange",tick);window.addEventListener("pageshow",tick);
 let activeDay=key(new Date()),shown=localDay(new Date().getFullYear(),new Date().getMonth(),1),schoolData=null,schoolFailed=false;
 $("#region").replaceChildren(...Object.entries(regions).map(([z,n])=>new Option(n,z)));
 $("#region").value=Object.hasOwn(regions,saved.region)?saved.region:"NW";
 $("#holidays").checked=saved.holidays!==false;$("#school").checked=saved.school!==false;
 function dayEvents(k,region,map){
  const h=$("#holidays").checked&&map[k],f=$("#school").checked&&schoolData?(schoolData.states[region]??[]).filter(([a,b])=>k>=a&&k<b).map(r=>r[2]):[];
  return {h,f};
 }
 function calendar(){
  const y=shown.getFullYear(),m=shown.getMonth(),region=$("#region").value;
  const grid=$("#days"),forms=new Intl.DateTimeFormat("de-DE",{month:"long",year:"numeric"}),days=new Intl.DateTimeFormat("de-DE",{dateStyle:"full"});
  set("#month",forms.format(shown));grid.replaceChildren();
  const map={...holidays(y-1,region),...holidays(y,region),...holidays(y+1,region)};
  const dayOffset=(shown.getDay()+6)%7,now=key(new Date());
  for(const n of ["Mo","Di","Mi","Do","Fr","Sa","So"])grid.append(el("span",n,"weekday"));
  for(let i=0;i<42;i++){
   const d=localDay(y,m,1-dayOffset+i),k=key(d),events=dayEvents(k,region,map),b=el("button","","day");
   b.type="button";b.dataset.day=k;b.setAttribute("aria-label",days.format(d)+[events.h,...events.f].filter(Boolean).map(s=>", "+s).join(""));
   b.setAttribute("aria-pressed",k===activeDay);if(k===now)b.setAttribute("aria-current","date");if(d.getMonth()!==m)b.classList.add("outside");
   const marks=el("span","","marks");marks.setAttribute("aria-hidden","true");if(events.h)marks.append(el("span","●","h"));if(events.f.length)marks.append(el("span","●","f"));
   b.append(el("span",String(d.getDate()),"num"),marks);
   b.addEventListener("click",()=>{activeDay=k;if(d.getMonth()!==m){shown=localDay(d.getFullYear(),d.getMonth(),1);calendar();grid.querySelector('[data-day="'+k+'"]')?.focus();}else{all(".day").forEach(a=>a.setAttribute("aria-pressed",a===b));detail();}});
   grid.append(b);
  }
  function detail(){
   const [yy,mm,dd]=activeDay.split("-").map(Number),events=dayEvents(activeDay,region,map),out=$("#day-detail");
   out.replaceChildren(el("strong",days.format(localDay(yy,mm-1,dd))));
   const lines=[events.h,...events.f].filter(Boolean);
   if(lines.length){const l=el("ul");lines.forEach(s=>l.append(el("li",s)));out.append(l);}else out.append(el("p","Keine eingeblendeten Termine für diesen Tag.","hint"));
  }
  detail();
  const monthStart=key(shown),monthEnd=key(localDay(y,m+1,1));
  set("#school-state",!$("#school").checked||!schoolData&&!schoolFailed?"":schoolFailed?"Die Ferienübersicht konnte nicht geladen werden.":monthStart<schoolData.from||monthEnd>schoolData.to?"Für diesen Monat sind hier keine vollständigen Ferientermine hinterlegt. Bitte prüfe den KMK-Ferienkalender.":"Schulferien: KMK-Daten für "+schoolData.schoolYear+".");
  if(y<2026||y>2035)set("#school-state",$("#school-state").textContent+" Feiertage werden nur für 2026 bis 2035 angezeigt.");
 }
 for(const [id,n] of [["#prev",-1],["#next",1]])$(id).addEventListener("click",()=>{shown=localDay(shown.getFullYear(),shown.getMonth()+n,1);activeDay=key(shown);calendar();});
 $("#today").addEventListener("click",()=>{const d=new Date();activeDay=key(d);shown=localDay(d.getFullYear(),d.getMonth(),1);calendar();});
 for(const id of ["region","holidays","school"])$("#"+id).addEventListener("change",()=>{saved[id]=id==="region"?$("#"+id).value:$("#"+id).checked;save();calendar();});
 fetch("ferien.json").then(r=>{if(!r.ok)throw Error();return r.json();}).then(r=>{schoolData=r;if(mode==="kalender")calendar();}).catch(()=>{schoolFailed=true;if(mode==="kalender")calendar();});
 renderCities();route();stop();timer();
}
