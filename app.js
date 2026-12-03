"use strict";
const lang=typeof module!=="undefined"?require("./i18n.js"):ZeitLanguage;
const {en,locale,t,pick}=lang;
const schoolHolidaysAvailable=/^de(?:-|$)/i.test(locale);
function calendarRouteForLocale(hash,allowSchool){
 return !allowSchool&&hash.split("?")[0]==="#ferien"?"#kalender":hash;
}
const sky=typeof module!=="undefined"?require("./calendar-sky.js"):CalendarSky;
const regions={BW:"Baden-Württemberg",BY:t("Bayern"),BE:"Berlin",BB:"Brandenburg",HB:"Bremen",HH:"Hamburg",HE:t("Hessen"),MV:t("Mecklenburg-Vorpommern"),NI:t("Niedersachsen"),NW:t("Nordrhein-Westfalen"),RP:t("Rheinland-Pfalz"),SL:"Saarland",SN:t("Sachsen"),ST:t("Sachsen-Anhalt"),SH:"Schleswig-Holstein",TH:t("Thüringen")};
const cities={"Europe/Berlin":"Berlin","Europe/London":"London","Europe/Paris":"Paris","Europe/Istanbul":"Istanbul","Europe/Zurich":"Zürich","Europe/Vienna":t("Wien"),"America/New_York":"New York","America/Los_Angeles":"Los Angeles","America/Sao_Paulo":"São Paulo","Africa/Johannesburg":"Johannesburg","Asia/Dubai":"Dubai","Asia/Kolkata":t("Neu-Delhi"),"Asia/Singapore":t("Singapur"),"Asia/Tokyo":t("Tokio"),"Asia/Seoul":"Seoul","Australia/Sydney":"Sydney","Pacific/Auckland":"Auckland","UTC":"UTC"};
const testedZones=new Map();
function validZone(z){
 if(typeof z!=="string"||z.length>65||z!=="UTC"&&!/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+){1,2}$/.test(z))return false;
 if(testedZones.has(z))return testedZones.get(z);
 let ok=false;try{new Intl.DateTimeFormat(locale,{timeZone:z});ok=true;}catch{}
 if(testedZones.size>=600)testedZones.clear();
 testedZones.set(z,ok);return ok;
}
const zoneName=z=>cities[z]??z.split("/").at(-1).replaceAll("_"," ");
function utcOffset(label){
 const m=/^GMT([+−-])(\d{1,2})(?::(\d{2}))?$/.exec(label);
 return m?(m[1]==="+"?1:-1)*(Number(m[2])*60+Number(m[3]??0)):0;
}
function utcLabel(minutes){
 const n=Math.abs(minutes);
 return minutes===0?"UTC±00:00":"UTC"+(minutes<0?"−":"+")+pad(Math.floor(n/60))+":"+pad(n%60);
}
function zoneColor(n){
 const hue=n===0?161:n<0?235-(Math.abs(n)/720)*48:94-(n/840)*63;
 const light=n===0?51:45+(Math.floor(Math.abs(n)/60)%3)*6;
 return "hsl("+hue+" 58% "+light+"%)";
}
const pad=n=>String(n).padStart(2,"0");
const key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const localDay=(y,m,d)=>new Date(y,m,d,12);
function span(ms,precise=false){
 const v=Math.max(0,ms),s=precise?Math.floor(v/1000):Math.ceil(v/1000);
 return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(pad).join(":")+(precise?pick(",",".")+pad(Math.floor(v/10)%100):"");
}
function easter(y){
 const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),q=h+l-7*m+114;
 return localDay(y,Math.floor(q/31)-1,q%31+1);
}
function holidays(y,region){
 if(y<2026||y>2035)return {};
 const dates={},fixed=(m,d,n)=>{dates[key(localDay(y,m-1,d))]=n;};
 const add=(when,states,m,d,n)=>{if(states.includes(when))fixed(m,d,n);};
 const es=easter(y),rel=(d,n)=>{dates[key(localDay(y,es.getMonth(),es.getDate()+d))]=n;};
 fixed(1,1,t("Neujahr"));fixed(5,1,t("Tag der Arbeit"));fixed(10,3,t("Tag der Deutschen Einheit"));fixed(12,25,t("1. Weihnachtstag"));fixed(12,26,t("2. Weihnachtstag"));
 rel(-2,t("Karfreitag"));rel(1,t("Ostermontag"));rel(39,t("Christi Himmelfahrt"));rel(50,t("Pfingstmontag"));
 if(region==="BB"){rel(0,t("Ostersonntag"));rel(49,t("Pfingstsonntag"));}
 if(["BW","BY","HE","NW","RP","SL"].includes(region))rel(60,t("Fronleichnam"));
 add(region,["BW","BY","ST"],1,6,t("Heilige Drei Könige"));add(region,["BE","MV"],3,8,t("Internationaler Frauentag"));
 add(region,["SL"],8,15,t("Mariä Himmelfahrt"));add(region,["TH"],9,20,t("Weltkindertag"));
 add(region,["BB","HB","HH","MV","NI","SN","ST","SH","TH"],10,31,t("Reformationstag"));
 add(region,["BW","BY","NW","RP","SL"],11,1,t("Allerheiligen"));
 if(region==="SN"){const d=localDay(y,10,22);d.setDate(22-((d.getDay()+4)%7));dates[key(d)]=t("Buß- und Bettag");}
 return dates;
}
function nextAlarm(now,hh,mm){
 const d=new Date(now);d.setHours(hh,mm,0,0);
 if(d<=now){d.setDate(d.getDate()+1);d.setHours(hh,mm,0,0);}
 return d;
}
const alarmSessionKey="zeit4m3:alarms:v1";
function pendingAlarmTimes(values,now){
 if(!Array.isArray(values))return [];
 return [...new Set(values.filter(t=>Number.isSafeInteger(t)&&t>now&&t<=now+172800000))].sort((a,b)=>a-b);
}
function stepTime(value,maximum,steps){
 const n=Number(value), base=Number.isFinite(n)?Math.min(maximum,Math.max(0,Math.trunc(n))):0;
 const size=maximum+1;
 return ((base+steps)%size+size)%size;
}
const timeStepPixels=14;
function timeFlingSteps(velocity){
 const speed=Math.abs(velocity);
 if(!Number.isFinite(speed)||speed<.34)return 0;
 return Math.sign(velocity)*Math.min(11,Math.max(1,Math.round((speed-.34)*150/timeStepPixels)));
}
const shareLimit=2000, stopLabelLimit=100;
const validStopLabel=v=>typeof v==="string"&&v.length<=stopLabelLimit;
const stopLabel=v=>String(v??"").trim().slice(0,stopLabelLimit);
const safeInt=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const exactArray=(a,n)=>Array.isArray(a)&&a.length===n;
const timeStamp=n=>safeInt(n,0,253402300799999);
const stopMax=365*86400*100;
function validRun(r){
 if(!(exactArray(r,3)||exactArray(r,4)&&validStopLabel(r[3]))||!timeStamp(r[0])||!safeInt(r[1],0,stopMax)||!Array.isArray(r[2]))return false;
 return r[2].every((t,i)=>safeInt(t,i?r[2][i-1]:0,r[1]));
}
function validShare(view,v){
 if(view==="weltuhr")return Array.isArray(v)&&v.length<=450&&v.every(validZone)&&new Set(v).size===v.length;
 if(view==="stoppuhr")return (exactArray(v,3)||exactArray(v,4)&&validStopLabel(v[3]))&&validRun([0,v[0],v[1]])&&Array.isArray(v[2])&&v[2].every(validRun);
 if(view==="timer")return exactArray(v,4)&&safeInt(v[0],0,86399)&&(v[1]===null||safeInt(v[1],0,86399000))&&safeInt(v[2],0,100)&&typeof v[3]==="boolean";
 if(view==="wecker")return exactArray(v,5)&&safeInt(v[0],0,23)&&safeInt(v[1],0,59)&&safeInt(v[2],0,100)&&typeof v[3]==="boolean"&&Array.isArray(v[4])&&v[4].every(a=>exactArray(a,2)&&timeStamp(a[0])&&safeInt(a[1],0,100000));
 if(view==="ferien")return exactArray(v,2)&&safeInt(v[0],1950,2100)&&typeof v[1]==="string"&&Object.hasOwn(regions,v[1]);
 if(view==="kalender"){
  if(!(exactArray(v,6)||exactArray(v,9)&&typeof v[6]==="boolean"&&typeof v[7]==="boolean"&&typeof v[8]==="string"&&Object.hasOwn(sky.places,v[8]))||!safeInt(v[0],100,9999)||!safeInt(v[1],0,11)||typeof v[2]!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v[2])||typeof v[3]!=="string"||!Object.hasOwn(regions,v[3])||typeof v[4]!=="boolean"||typeof v[5]!=="boolean")return false;
  const [y,m,d]=v[2].split("-").map(Number);
  return key(localDay(y,m-1,d))===v[2]&&y>=v[0]-1&&y<=v[0]+1;
 }
 return false;
}
function makeShareURL(href,view,values){
 if(!validShare(view,values))return null;
 const u=new URL(href),language=u.searchParams.get("lang");u.search="";
 if(language==="en")u.searchParams.set("lang","en");
 const serialized=JSON.stringify([1,values]);
 if(serialized.length>shareLimit)return null;
 const bytes=new TextEncoder().encode(serialized);
 u.hash=view+"?s="+btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
 return u.href.length<=shareLimit?u.href:null;
}
function readShare(href,view){
 if(href.length>shareLimit)return null;
 const token=new URL(href).hash.split("?s=")[1];
 if(!token||!/^[A-Za-z0-9_-]+$/.test(token))return null;
 try{
  const bytes=Uint8Array.from(atob(token.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  const v=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  return exactArray(v,2)&&v[0]===1&&validShare(view,v[1])?v[1]:null;
 }catch{return null;}
}
if(typeof module!=="undefined")module.exports={regions,easter,holidays,nextAlarm,span,key,stepTime,timeFlingSteps,makeShareURL,readShare,pendingAlarmTimes,validZone,utcOffset,utcLabel,calendarRouteForLocale};
if(typeof document!=="undefined"){
 lang.apply();
 if(en)document.querySelector("link[rel=canonical]").href="https://4m3projects.github.io/zeit4m3/?lang=en";
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 if(!schoolHolidaysAvailable)for(const item of all("[data-school-only]"))item.hidden=true;
 const el=(tag,txt,cls)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;if(cls)a.className=cls;return a;};
 const set=(sel,s)=>{const a=$(sel);if(a.textContent!==s)a.textContent=s;};
 const offlineCopy=document.documentElement.hasAttribute("data-offline");
 const shareBase=offlineCopy?lang.url("https://4m3projects.github.io/zeit4m3/",en?"en":"de").href:location.href;
 const offlineDownload=$("#offline-confirm");
 if(en&&!offlineCopy)offlineDownload.href=lang.url(offlineDownload.href,"en").href;
 const utilityDock=$("#utility-dock");
 $("#offline-copy-note").hidden=!offlineCopy;$("#offline-save").hidden=offlineCopy;
 const openers=new WeakMap();
 function openSiteDialog(dialog,opener,fallback){
  if(dialog.open)return;
  openers.set(dialog,{opener,fallback});
  dialog.returnValue="";
  dialog.showModal();
  dialog.querySelector(".dialog-body").scrollTop=0;
 }
 for(const dialog of all(".site-dialog"))dialog.addEventListener("close",()=>{
  const entry=openers.get(dialog);
  openers.delete(dialog);
  if(!entry)return;
  // Wait until close actions (for example deleting the last history entry)
  // have updated which controls are still available.
  requestAnimationFrame(()=>{
   if(document.querySelector(".site-dialog[open]"))return;
   const control=entry.opener.disabled||entry.opener.closest("[hidden]")?entry.fallback:entry.opener;
   control?.focus({preventScroll:true});
  });
 });
 const offlineDialog=$("#offline-dialog");
 if(!offlineCopy){
  $("#offline-save").addEventListener("click",e=>openSiteDialog(offlineDialog,e.currentTarget));
  $("#offline-confirm").addEventListener("click",()=>offlineDialog.close());
 }
 function fitUtilityDock(){
  document.documentElement.style.setProperty("--utility-size",Math.ceil(utilityDock.getBoundingClientRect().height)+"px");
 }
 if(typeof ResizeObserver==="function")new ResizeObserver(fitUtilityDock).observe(utilityDock);
 window.addEventListener("resize",fitUtilityDock);
 fitUtilityDock();
 const screenRoot=document.documentElement;
 const utilityBar=$("#utility-bar"),openFullscreen=$("#fullscreen-open"),closeFullscreen=$("#fullscreen-close");
 let fullscreenMode="",fullscreenPending=false;
 function setFullscreenMode(mode){
  fullscreenMode=mode;
  if(mode)screenRoot.dataset.focusMode=mode;else delete screenRoot.dataset.focusMode;
  utilityBar.hidden=Boolean(mode);
  $("#fullscreen-controls").hidden=!mode;
  $("#fullscreen-fallback").hidden=mode!=="fallback";
  fitUtilityDock();
 }
 function finishFullscreen(){
  setFullscreenMode("");
  openFullscreen.focus({preventScroll:true});
 }
 openFullscreen.addEventListener("click",async()=>{
  if(fullscreenMode||fullscreenPending)return;
  fullscreenPending=true;
  try{
   if(document.fullscreenEnabled!==false&&typeof screenRoot.requestFullscreen==="function"){
    await screenRoot.requestFullscreen();
    if(document.fullscreenElement===screenRoot)setFullscreenMode("native");
   }
  }catch{/* Einige Browser und lokale Vorschauen erlauben kein echtes Vollbild. */}
  finally{fullscreenPending=false;}
  if(!fullscreenMode)setFullscreenMode("fallback");
  closeFullscreen.focus({preventScroll:true});
 });
 async function leaveFullscreen(){
  if(!fullscreenMode)return;
  if(fullscreenMode==="native"&&document.fullscreenElement===screenRoot){
   try{await document.exitFullscreen();}catch{return;}
   if(document.fullscreenElement===screenRoot)return;
   if(!fullscreenMode)return;
  }
  finishFullscreen();
 }
 closeFullscreen.addEventListener("click",leaveFullscreen);
 document.addEventListener("fullscreenchange",()=>{
  if(fullscreenMode==="native"&&document.fullscreenElement!==screenRoot)finishFullscreen();
 });
 document.addEventListener("keydown",event=>{
  if(event.key!=="Escape"||event.defaultPrevented||!fullscreenMode||document.querySelector("dialog[open]"))return;
  event.preventDefault();
  leaveFullscreen();
 });


 const themeKey="4m3.theme.v1"+(offlineCopy?".offline":"");
 const lightScheme=matchMedia("(prefers-color-scheme: light)");
 const themeOptions=all('input[name="theme"]');
 const themeDialog=$("#theme-dialog");
 const getTheme=()=>{try{return localStorage.getItem(themeKey);}catch{return null;}};
 let themeChoice="system";
 function applyTheme(value){
  themeChoice=value==="light"||value==="dark"?value:"system";
  screenRoot.dataset.theme=themeChoice==="system"?(lightScheme.matches?"light":"dark"):themeChoice;
  for(const option of themeOptions)option.checked=option.value===themeChoice;
 }
 applyTheme(getTheme());
 for(const option of themeOptions)option.addEventListener("change",()=>{
  if(!option.checked)return;
  applyTheme(option.value);
  try{localStorage.setItem(themeKey,themeChoice);}catch{}
 });
 if(lightScheme.addEventListener)lightScheme.addEventListener("change",()=>applyTheme(themeChoice));
 else if(lightScheme.addListener)lightScheme.addListener(()=>applyTheme(themeChoice));
 window.addEventListener("storage",event=>{if(event.key===themeKey||event.key===null)applyTheme(getTheme());});
 $("#theme-open").addEventListener("click",e=>openSiteDialog(themeDialog,e.currentTarget));
 function appData(name,url){
  const embedded=document.getElementById(name);
  if(embedded)return Promise.resolve().then(()=>JSON.parse(embedded.textContent));
  return fetch(url).then(r=>{if(!r.ok)throw Error();return r.json();});
 }
 if(offlineCopy){
  const source=$("#offline-map-data"),link=$("#zone-data-download");
  if(source&&link){
   const url=URL.createObjectURL(new Blob([source.textContent],{type:"application/json"}));
   link.href=url;
  }
 }
 let saved={};try{saved=JSON.parse(localStorage.getItem("zeit4m3:v1"))||{};}catch{}
 function save(){try{localStorage.setItem("zeit4m3:v1",JSON.stringify(saved));}catch{}}
 const views={weltuhr:t("Weltuhr"),stoppuhr:t("Stoppuhr"),timer:"Timer",wecker:t("Wecker"),kalender:t("Kalender"),...(schoolHolidaysAvailable?{ferien:t("Ferien")}:{})};
 let mode="weltuhr";
 const helpDialog=$("#help-dialog"),helpSelect=$("#help-topic"),helpOpen=$("#help-open");
 const helpState=$("#help-state"),helpContent=$("#help-content"),helpRetry=$("#help-retry");
 let helpData=null,helpRequest=null;
 helpSelect.replaceChildren(...Object.entries(views).map(([id,title])=>new Option(id==="ferien"?t("Ferienübersicht"):title,id)));
 function helpStatus(message,retry=false){
  helpState.textContent=message;
  helpState.hidden=!message;helpContent.hidden=Boolean(message);helpRetry.hidden=!retry;
 }
 function showHelpImages(images){
  const figures=[];
  for(const image of Array.isArray(images)?images:[]){
   if(!image||typeof image.file!=="string"||!/^[-a-z0-9_]+\.webp$/.test(image.file)||
      typeof image.alt!=="string"||!image.alt||typeof image.caption!=="string"||!image.caption||
      !Number.isSafeInteger(image.width)||image.width<1||!Number.isSafeInteger(image.height)||image.height<1)continue;
   const picture=el("img");
   picture.alt=image.alt;
   picture.width=image.width;
   picture.height=image.height;
   picture.loading="lazy";
   picture.decoding="async";
   picture.src=document.documentElement.hasAttribute("data-offline")&&/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(image.src)
    ?image.src:"docs/help/images/"+image.file;
   const figure=el("figure",null,"help-figure");
   figure.append(picture,el("figcaption",image.caption));
   figures.push(figure);
  }
  $("#help-images").replaceChildren(...figures);
 }
 function showHelpTopic(){
  if(!helpData)return;
  const topic=helpData[helpSelect.value];
  if(!topic||typeof topic.title!=="string"||!Array.isArray(topic.steps)){
   helpStatus(t("Für diese Ansicht ist noch keine Hilfe verfügbar."));return;
  }
  set("#help-topic-title",topic.title);
  set("#help-intro",topic.intro);
  $("#help-steps").replaceChildren(...topic.steps.map(step=>el("li",step)));
  showHelpImages(topic.images);
  set("#help-note",topic.note);
  helpStatus("");
  $("#help-body").scrollTop=0;
 }
 function loadHelp(){
  if(helpData){showHelpTopic();return;}
  if(helpRequest)return;
  helpStatus(t("Die Hilfe wird geladen …"));
  helpRequest=appData(en?"offline-help-data-en":"offline-help-data",en?"docs/help/topics.en.json":"docs/help/topics.json").then(data=>{
   helpData=data;showHelpTopic();
  }).catch(()=>helpStatus(t("Die Hilfe konnte nicht geladen werden."),true)).finally(()=>{helpRequest=null;});
 }
 function openHelp(){
  if(helpDialog.open)return;
  helpSelect.value=mode;
  loadHelp();
  openSiteDialog(helpDialog,helpOpen);
 }
 helpOpen.addEventListener("click",openHelp);
 helpRetry.addEventListener("click",loadHelp);
 helpSelect.addEventListener("change",showHelpTopic);
 function openLinkedHelp(){
  if(new URLSearchParams(location.search).get("hilfe")!=="1")return;
  if(helpDialog.open){helpSelect.value=mode;showHelpTopic();}
  else openHelp();
 }
 helpDialog.addEventListener("close",()=>{
  const url=new URL(location.href);
  if(url.searchParams.get("hilfe")==="1"){
   url.searchParams.delete("hilfe");
   try{history.replaceState(history.state,"",url);}catch{/* Lokale Dateivorschau. */}
  }
 });

 function route(){
  const hash=calendarRouteForLocale(location.hash,schoolHolidaysAvailable);
  if(hash!==location.hash){
   try{history.replaceState(history.state,"",hash);}catch{location.replace(hash);}
   languageLinks();
  }
  const h=hash.slice(1).split("?")[0];mode=Object.hasOwn(views,h)?h:"weltuhr";
  all(".view").forEach(s=>s.hidden=s.id!==mode);
  all(".top nav a").forEach(a=>{
   if(a.hash==="#"+mode)a.setAttribute("aria-current","page");
   else if(mode==="ferien"&&a.hash==="#kalender")a.setAttribute("aria-current","location");
   else a.removeAttribute("aria-current");
  });
  $("#crumb-calendar-parent").hidden=mode!=="ferien";
  set("#crumb",views[mode]);document.title=views[mode]+" · Zeit4M3";
  showShareNote();
  if(mode==="kalender")calendar();if(mode==="ferien")renderFerien();if(mode==="weltuhr"){clock();loadZoneMap();}if(mode==="stoppuhr")stop();if(mode==="timer")timer();if(mode==="wecker")updateAlarms(Date.now());
 }
 window.addEventListener("hashchange",()=>{importShare();route();openLinkedHelp();window.scrollTo(0,0);});
 const formats=new Map();
 function fmt(zone,kind){
  const k=zone+kind;if(!formats.has(k))formats.set(k,new Intl.DateTimeFormat(locale,{
   ...(zone?{timeZone:zone}:{}),...(kind==="time"?{hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}:
   kind==="date"?{weekday:"long",day:"numeric",month:"long",year:"numeric"}:{timeZoneName:"shortOffset",hour:"numeric"})
  }));return formats.get(k);
 }
 const mapZones=new Map();
 let selected=Array.isArray(saved.cities)?[...new Set(saved.cities.filter(validZone))]:["Europe/Berlin","America/New_York","Asia/Tokyo"];
 let display=new Map();
 function renderCities(){
  display=new Map();
  const picker=$("#zone"),oldValue=picker.value;
  const sort=(a,b)=>zoneName(a).localeCompare(zoneName(b),locale);
  const groups=[[t("Häufig gewählt"),Object.keys(cities)],[t("Weitere Zeitzonen"),[...mapZones.keys()].filter(z=>!Object.hasOwn(cities,z))]];
  picker.replaceChildren();
  for(const [name,zones] of groups){
   const options=zones.filter(z=>!selected.includes(z)).sort(sort).map(z=>new Option(zoneName(z),z));
   if(options.length){const g=document.createElement("optgroup");g.label=name;g.append(...options);picker.append(g);}
  }
  if(Array.from(picker.options).some(o=>o.value===oldValue))picker.value=oldValue;
  $("#zone-form button").disabled=!$("#zone").options.length;
  const list=$("#zones");list.replaceChildren();
  selected.forEach(z=>{
   const card=el("article"),head=el("div","","city-head"),remove=el("button",t("Entfernen"),"remove");
   remove.type="button";remove.setAttribute("aria-label",zoneName(z)+t(" entfernen"));
   remove.addEventListener("click",()=>{selected=selected.filter(x=>x!==z);saved.cities=selected;save();renderCities();$("#zone").focus();});
   head.append(el("h3",zoneName(z)),remove);
   const reading=el("p","","digits"),date=el("p","","hint");card.append(head,reading,date);list.append(card);display.set(z,[reading,date]);
  });clock();syncMapSelection();
 }
 function addZone(z){
  if(!validZone(z)||selected.includes(z))return;
  selected.push(z);saved.cities=selected;save();renderCities();
 }
 $("#zone-form").addEventListener("submit",e=>{e.preventDefault();addZone($("#zone").value);});
 let mapState="new",mapZone=null,mapZoom=1,mapColorMinute=-1,pinch=null,skipTapUntil=0;
 let mapOffset=null,legendSignature="",mapRegionsSignature="";
 const zoneOffsets=new Map(),offsetButtons=new Map();
 const mapFrame=$("#map-frame"),zoneSvg=$("#zone-map"),ns="http://www.w3.org/2000/svg";
 function loadZoneMap(){
  if(mapState!=="new")return;
  mapState="loading";
  appData("offline-map-data","world-time-zones.json?v=2026f").then(data=>{
   const frag=document.createDocumentFragment();
   for(const [z,d] of data.zones){
    const path=document.createElementNS(ns,"path");path.setAttribute("d",d);
    path.setAttribute("fill-rule","evenodd");
    if(validZone(z)){
     path.dataset.zone=z;mapZones.set(z,path);
     const title=document.createElementNS(ns,"title");title.textContent=zoneName(z)+" · "+z;path.append(title);
    }
    frag.append(path);
   }
   $("#map-areas").append(frag);mapState="loaded";$("#map-status").hidden=true;
   $("#map-in").disabled=false;
   renderCities();
  }).catch(()=>{mapState="failed";set("#map-status",t("Die Karte konnte nicht geladen werden. Die Städteauswahl funktioniert weiterhin."));});
 }
 function syncMapSelection(){
  if(!mapZone)return;
  $("#map-preview").hidden=false;
  set("#map-zone-name",zoneName(mapZone));
  const added=selected.includes(mapZone);
  $("#map-add").disabled=added;
  set("#map-add",added?t("Schon hinzugefügt"):t("Zur Weltuhr hinzufügen"));
 }
 function filterMap(){
  const matching=[];
  for(const [z,path] of mapZones){
   const match=mapOffset===null||zoneOffsets.get(z)===mapOffset;
   path.classList.toggle("offset-muted",!match);
   if(match&&mapOffset!==null)matching.push(z);
  }
  for(const [n,b] of offsetButtons)b.setAttribute("aria-pressed",String(n===mapOffset));
  const picker=$("#map-offset-zones"),key=matching.join(",");
  $("#map-offset-zones-label").hidden=mapOffset===null;
  if(key!==mapRegionsSignature){
   mapRegionsSignature=key;
   picker.replaceChildren(new Option(t("Region auswählen …"),""),...matching.sort((a,b)=>zoneName(a).localeCompare(zoneName(b),locale)).map(z=>new Option(zoneName(z),z)));
  }
  picker.value=matching.includes(mapZone)?mapZone:"";
  set("#map-offset-status",mapOffset===null?t("Alle Zeitzonen sind sichtbar.")
   :utcLabel(mapOffset)+" · "+matching.length+(matching.length===1?t(" Region hervorgehoben."):t(" Regionen hervorgehoben.")));
 }
 function renderOffsetLegend(){
  const values=[...new Set(zoneOffsets.values())].sort((a,b)=>a-b),signature=values.join(",");
  if(signature!==legendSignature){
   if(mapOffset!==null&&!values.includes(mapOffset))mapOffset=null;
   legendSignature=signature;offsetButtons.clear();
   const panel=$("#map-offsets");panel.replaceChildren();
   for(const n of [null,...values]){
    const b=el("button",n===null?t("Alle"):utcLabel(n),"map-offset");
    b.type="button";
    if(n!==null){const swatch=el("span","","map-swatch");swatch.style.backgroundColor=zoneColor(n);swatch.setAttribute("aria-hidden","true");b.prepend(swatch);}
    b.addEventListener("click",()=>{mapOffset=mapOffset===n?null:n;filterMap();});
    panel.append(b);offsetButtons.set(n,b);
   }
   $("#map-legend").hidden=false;
  }
  filterMap();
 }
 function showMapTime(now){
  if(mapZone){
   set("#map-zone-time",fmt(mapZone,"time").format(now));
   set("#map-zone-offset",utcLabel(utcOffset(clockOffset(mapZone,now)))+" · "+mapZone);
  }
  if(mapState!=="loaded"||Math.floor(+now/60000)===mapColorMinute)return;
  mapColorMinute=Math.floor(+now/60000);
  for(const [z,path] of mapZones){
   const n=utcOffset(clockOffset(z,now));
   zoneOffsets.set(z,n);path.style.fill=zoneColor(n);
  }
  renderOffsetLegend();
 }
 function clockOffset(z,now){return fmt(z,"offset").formatToParts(now).find(p=>p.type==="timeZoneName")?.value??"GMT";}
 function chooseMapZone(z){
  if(!z||!mapZones.has(z))return;
  if(mapZone)mapZones.get(mapZone)?.classList.remove("chosen");
  mapZone=z;mapZones.get(z).classList.add("chosen");
  if(mapOffset!==null)$("#map-offset-zones").value=zoneOffsets.get(z)===mapOffset?z:"";
  syncMapSelection();showMapTime(new Date());
 }
 zoneSvg.addEventListener("click",e=>{
  if(performance.now()>=skipTapUntil)chooseMapZone(e.target.closest("[data-zone]")?.dataset.zone);
 });
 $("#map-offset-zones").addEventListener("change",e=>chooseMapZone(e.target.value));
 $("#map-add").addEventListener("click",()=>{if(mapZone)addZone(mapZone);});
 function zoomMap(n,anchor){
  const centerX=anchor?.x??mapFrame.clientWidth/2,centerY=anchor?.y??mapFrame.clientHeight/2;
  const coordinateX=anchor?.u??(mapFrame.scrollLeft+centerX)/mapFrame.scrollWidth;
  const coordinateY=anchor?.v??(mapFrame.scrollTop+centerY)/mapFrame.scrollHeight;
  mapZoom=Math.max(1,Math.min(4,n));zoneSvg.style.width=(100*mapZoom)+"%";
  mapFrame.scrollLeft=mapZoom===1?0:coordinateX*mapFrame.scrollWidth-centerX;
  mapFrame.scrollTop=mapZoom===1?0:coordinateY*mapFrame.scrollHeight-centerY;
  $("#map-out").disabled=$("#map-reset").disabled=mapZoom===1;$("#map-in").disabled=mapZoom===4;
 }
 function pinchPoint(touches){
  const a=touches[0],b=touches[1],rect=mapFrame.getBoundingClientRect();
  return {x:(a.clientX+b.clientX)/2-rect.left-mapFrame.clientLeft,
          y:(a.clientY+b.clientY)/2-rect.top-mapFrame.clientTop,
          distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
 }
 mapFrame.addEventListener("touchstart",e=>{
  if(e.touches.length!==2||mapState!=="loaded")return;
  const p=pinchPoint(e.touches);
  if(p.distance<1)return;
  if(e.cancelable)e.preventDefault();
  pinch={distance:p.distance,zoom:mapZoom,
         u:(mapFrame.scrollLeft+p.x)/mapFrame.scrollWidth,
         v:(mapFrame.scrollTop+p.y)/mapFrame.scrollHeight};
 },{passive:false});
 mapFrame.addEventListener("touchmove",e=>{
  if(!pinch||e.touches.length!==2)return;
  if(e.cancelable)e.preventDefault();
  const p=pinchPoint(e.touches);
  zoomMap(pinch.zoom*p.distance/pinch.distance,{x:p.x,y:p.y,u:pinch.u,v:pinch.v});
 },{passive:false});
 for(const type of ["touchend","touchcancel"])mapFrame.addEventListener(type,()=>{
  if(pinch){pinch=null;skipTapUntil=performance.now()+300;}
 });
 $("#map-out").addEventListener("click",()=>zoomMap(mapZoom-1));
 $("#map-in").addEventListener("click",()=>zoomMap(mapZoom+1));
 $("#map-reset").addEventListener("click",()=>zoomMap(1));
 set("#local-zone",Intl.DateTimeFormat().resolvedOptions().timeZone||t("Gerätezeit"));
 let lastClock=0;
 function clock(){
  const n=new Date();lastClock=n.getTime();set("#local-time",fmt("","time").format(n));set("#local-date",fmt("","date").format(n));
  for(const [z,[t,d]] of display){t.textContent=fmt(z,"time").format(n);d.textContent=fmt(z,"date").format(n)+" · "+clockOffset(z,n).replace(/^GMT/,"UTC");}
  showMapTime(n);
 }
 let ac,signalBuffer,preview=null,previewVersion=0;
 const signals={timer:{},alarm:{}};
 function enableAudio(){
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return Promise.resolve(false);
  try{ac??=new Audio();return ac.resume().then(()=>{
   const ready=ac.state==="running";
   if(ready){needsAlarmAudio=false;syncAlarmUnlock();}
   return ready;
  },()=>false);}catch{return Promise.resolve(false);}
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
   button.textContent=t("Schließen");
   });
  signal.sound=sound;
  set("#alert-"+kind+"-text",sound?message:message+t(" Der Browser konnte keinen Ton abspielen."));
  button.textContent=sound?t("Ton ausschalten"):t("Schließen");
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
   if(Object.values(signals).some(s=>s.sound)){set(status,t("Schalte zuerst den laufenden Signalton aus."));return;}
   stopPreview();const version=previewVersion;set(status,"");
   const ready=await enableAudio();
   if(version!==previewVersion)return;
   if(!ready||!(preview=playSignal(kind,false,()=>{if(version===previewVersion)preview=null;})))set(status,t("Der Browser konnte den Ton nicht freigeben."));
  });
 }
 let sw=null,swAccum=0,lapTimes=[],usingSharedHistory=false;
 let stopHistory=Array.isArray(saved.stopHistory)?saved.stopHistory.filter(validRun):[];
 const labelInput=$("#stop-label");
 function updateLabelSummary(){
  const name=stopLabel(labelInput.value);
  set("#stop-label-summary",name?t("Beschriftung: ")+name:t("Beschriftung hinzufügen"));
 }
 labelInput.addEventListener("input",updateLabelSummary);
 const elapsed=()=>swAccum+(sw===null?0:performance.now()-sw);
 const ticks=ms=>Math.max(0,Math.floor(ms/10));
 function stop(){
  set("#stop-read",span(elapsed(),true));set("#stop-start",sw===null?swAccum?t("Weiter"):"Start":"Pause");
  $("#stop-lap").disabled=sw===null;
  $("#stop-reset").disabled=sw===null&&!swAccum;
 }
 function lapItem(allTimes,i){
  const at=allTimes[i],before=i?allTimes[i-1]:0;
  const node=el("li",span((at-before)*10,true)+t(" · Gesamt ")+span(at*10,true));
  node.value=i+1;return node;
 }
 function renderLaps(){
  $("#laps").replaceChildren(...lapTimes.map((_,i)=>lapItem(lapTimes,i)).reverse());
 }
 function renderStopHistory(){
  const list=$("#stop-history-list"),date=new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short"});
  list.replaceChildren();
  for(const [i,run] of stopHistory.entries()){
   const [stamp,total,rounds,name]=run;
   const row=el("li"),box=el("details"),sum=el("summary"),caption=el("span",name,"run-label");
   caption.hidden=!name;
   sum.append(el("strong",span(total*10,true)),el("span",date.format(stamp)+" · "+rounds.length+(rounds.length===1?t(" Runde"):t(" Runden")),"hint"),caption);
   box.append(sum);
   if(rounds.length){const ordered=el("ol");rounds.forEach((_,i)=>ordered.append(lapItem(rounds,i)));box.append(ordered);}
   else box.append(el("p",t("Keine Runden erfasst."),"hint"));
   const form=el("form","","stop-label-editor"),label=el("label",t("Beschriftung")),input=el("input"),commit=el("button",t("Speichern"));
   input.id="stop-history-label-"+i;input.type="text";input.maxLength=stopLabelLimit;input.value=name??"";
   label.htmlFor=input.id;label.append(input);commit.type="submit";
   form.append(label,commit);box.append(form);
   form.addEventListener("submit",e=>{
    e.preventDefault();const name=stopLabel(input.value);input.value=name;
    if(name)run[3]=name;else run.length=3;
    caption.textContent=name;caption.hidden=!name;
    if(saveStopHistory())set("#stop-history-state",name?t("Beschriftung gespeichert."):t("Beschriftung entfernt."));
   });
   row.append(box);list.append(row);
  }
  $("#stop-history-empty").hidden=stopHistory.length>0;
  $("#stop-clear").disabled=!stopHistory.length;
 }
 function saveStopHistory(){
  if(usingSharedHistory)return true;
  saved.stopHistory=stopHistory;
  try{localStorage.setItem("zeit4m3:v1",JSON.stringify(saved));set("#stop-history-state","");return true;}
  catch{set("#stop-history-state",t("Der Verlauf konnte nicht dauerhaft gespeichert werden. Er bleibt in diesem Tab sichtbar."));return false;}
 }
 $("#stop-start").addEventListener("click",()=>{if(sw!==null){swAccum=elapsed();sw=null;}else sw=performance.now();stop();});
 $("#stop-reset").addEventListener("click",()=>{
  const total=ticks(elapsed());
  if(total||lapTimes.length){
   const run=[Date.now(),total,lapTimes],name=stopLabel(labelInput.value);
   if(name)run.push(name);
   stopHistory.unshift(run);saveStopHistory();renderStopHistory();
  }
  labelInput.value="";updateLabelSummary();
  sw=null;swAccum=0;lapTimes=[];renderLaps();stop();
 });
 $("#stop-lap").addEventListener("click",()=>{lapTimes.push(ticks(elapsed()));$("#laps").prepend(lapItem(lapTimes,lapTimes.length-1));});
 $("#stop-clear").addEventListener("click",e=>openSiteDialog($("#stop-clear-dialog"),e.currentTarget,$("#stop-start")));
 $("#stop-clear-dialog").addEventListener("close",()=>{
  if($("#stop-clear-dialog").returnValue!=="clear")return;
  stopHistory=[];saveStopHistory();renderStopHistory();
 });
 let timerEnd=null,remaining=null;
 let sharedAlarms=[];
 const alarms=new Map();
 let needsAlarmAudio=false;
 function syncAlarmUnlock(){
  $("#alarm-audio-notice").hidden=!needsAlarmAudio||(!alarms.size&&timerEnd===null);
  fitUtilityDock();
 }
 function saveAlarms(){
  try{sessionStorage.setItem(alarmSessionKey,JSON.stringify([...alarms.keys()]));}
  catch{return false;}
  return true;
 }
 function restoreAlarms(){
  const now=Date.now();
  let restored=[];try{restored=pendingAlarmTimes(JSON.parse(sessionStorage.getItem(alarmSessionKey)),now);}catch{}
  for(const time of restored)addAlarm(time,now);
  if(restored.length){
   needsAlarmAudio=true;syncAlarmUnlock();
   set("#alarm-state",restored.length===1?t("1 Wecker läuft weiter."):restored.length+t(" Wecker laufen weiter."));
  }
  saveAlarms();
 }
 $("#alarm-audio-enable").addEventListener("click",async()=>{
  if(!await enableAudio()){
   set("#alarm-audio-text",t("Der Browser hat den Weckton nicht freigegeben. Du kannst es erneut versuchen."));
   fitUtilityDock();
  }
 });
 const alarmClock=new Intl.DateTimeFormat(locale,{hour:"2-digit",minute:"2-digit"});
 const alarmDate=new Intl.DateTimeFormat(locale,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 const durationFields=["hours","minutes","seconds"].map(id=>$("#"+id)),preset=$("#timer-preset");
 const alarmFields=[$("#alarm-hours"),$("#alarm-minutes")];
 for(const input of all("[data-time-part]")){
  const name=input.labels[0].textContent;
  const change=steps=>{
   input.value=pad(stepTime(input.value,Number(input.max),steps));
   input.dispatchEvent(new Event("input",{bubbles:true}));
  };
  const keys=el("div","","time-keys");
  for(const [delta,label,sign] of [[-1,t("verringern"),"−"],[1,t("erhöhen"),"+"]]){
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
  let drag=null,ignoreClick=false,glideFrame=null;
  function cancelGlide(){
   if(glideFrame!==null)cancelAnimationFrame(glideFrame);
   glideFrame=null;
  }
  for(const event of ["pointerdown","keydown","hashchange","blur","pagehide"]){
   window.addEventListener(event,cancelGlide,{capture:true});
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden)cancelGlide();});
  input.form.addEventListener("submit",cancelGlide,{capture:true});
  input.addEventListener("input",e=>{if(e.isTrusted)cancelGlide();});
  function rememberPoint(e){
   const points=drag.points;
   if(e.timeStamp===points.at(-1).time)points.pop();
   points.push({y:e.clientY,time:e.timeStamp});
   while(points.length>2&&e.timeStamp-points[1].time>110)points.shift();
  }
  input.addEventListener("pointerdown",e=>{
   if(e.pointerType!=="touch"||!e.isPrimary)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,steps:0,movedAt:e.timeStamp,points:[{y:e.clientY,time:e.timeStamp}]};
   ignoreClick=false;
  });
  input.addEventListener("pointermove",e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dy=drag.y-e.clientY,dx=e.clientX-drag.x;
   if(!ignoreClick){
    if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>12){drag=null;return;}
    if(Math.abs(dy)<timeStepPixels){rememberPoint(e);return;}
    ignoreClick=true;input.setPointerCapture(e.pointerId);
   }
   if(e.clientY!==drag.points.at(-1).y)drag.movedAt=e.timeStamp;
   rememberPoint(e);
   const steps=Math.trunc(dy/timeStepPixels);
   if(steps!==drag.steps){change(steps-drag.steps);drag.steps=steps;}
  });
  input.addEventListener("pointerup",e=>{
   if(drag?.id!==e.pointerId)return;
   const gesture=drag;drag=null;
   if(!ignoreClick)return;
   const releasedSteps=Math.trunc((gesture.y-e.clientY)/timeStepPixels);
   if(releasedSteps!==gesture.steps)change(releasedSteps-gesture.steps);
   if(e.timeStamp-gesture.movedAt>85||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
   const trail=gesture.points;
   const base=trail.find(p=>e.timeStamp-p.time<=120&&e.timeStamp-p.time>=18);
   if(!base)return;
   const goal=timeFlingSteps((base.y-e.clientY)/(e.timeStamp-base.time));
   if(!goal)return;
   const duration=180+Math.abs(goal)*18,start=performance.now();
   let applied=0;
   function glide(t){
    const progress=Math.min(1,Math.max(0,(t-start)/duration));
    const steps=Math.round(goal*(1-(1-progress)**2));
    if(steps!==applied){change(steps-applied);applied=steps;}
    glideFrame=progress<1?requestAnimationFrame(glide):null;
   }
   glideFrame=requestAnimationFrame(glide);
  });
  input.addEventListener("pointercancel",e=>{if(drag?.id===e.pointerId)drag=null;});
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
  set("#timer-pause",timerEnd===null&&remaining>0?t("Fortsetzen"):"Pause");
 }
 function audioStatus(target,text){set(target,text);enableAudio().then(ok=>{if(!ok&&$(target).textContent===text)set(target,text+t(" Ton nicht freigegeben."));});}
 $("#timer-form").addEventListener("submit",e=>{e.preventDefault();const ms=inputMS();if(ms<=0){set("#timer-state",t("Gib eine Dauer größer als null ein."));return;}
  rememberDuration();stopPreview();stopSignal("timer");timerEnd=Date.now()+ms;remaining=null;timer();audioStatus("#timer-state",t("Timer läuft."));});
 $("#timer-pause").addEventListener("click",()=>{
  if(timerEnd!==null){remaining=Math.max(0,timerEnd-Date.now());timerEnd=null;syncAlarmUnlock();set("#timer-state",t("Timer pausiert."));}
  else if(remaining>0){timerEnd=Date.now()+remaining;remaining=null;audioStatus("#timer-state",t("Timer läuft."));}timer();
 });
 $("#timer-reset").addEventListener("click",()=>{timerEnd=null;remaining=null;stopSignal("timer");syncAlarmUnlock();set("#timer-state","");timer();});
 function alarmDay(target,now){
  const n=new Date(now),later=new Date(n);
  later.setDate(n.getDate()+1);
  const day=key(new Date(target));
  return day===key(n)?t("Heute"):day===key(later)?t("Morgen"):"";
 }
 function alarmPreview(now){
  if(!alarmFields.every(f=>f.validity.valid)){set("#alarm-preview","");return;}
  const [h,m]=alarmFields.map(f=>Number(f.value)),target=+nextAlarm(now,h,m);
  const relative=alarmDay(target,now);
  set("#alarm-preview",t("Klingelt beim Hinzufügen: ")+(relative?relative+", ":"")+alarmDate.format(target)+", "+alarmClock.format(target)+t(" Uhr."));
 }
 function addAlarm(target,now){
  const row=el("li","","alarm-entry"),info=el("div"),clock=el("strong",alarmClock.format(target)+t(" Uhr"),"alarm-time");
  const date=el("p","","hint"),count=el("p",t("Noch ")+span(target-now),"alarm-count");
  count.setAttribute("role","timer");
  row.tabIndex=-1;
  info.append(clock,date,count);
  const remove=el("button",t("Entfernen"));
  remove.type="button";remove.setAttribute("aria-label",pick("Wecker um "+alarmClock.format(target)+" Uhr entfernen","Remove alarm at "+alarmClock.format(target)));
  remove.addEventListener("click",()=>{
   const sibling=row.nextElementSibling?.querySelector("button")||row.previousElementSibling?.querySelector("button");
   alarms.delete(target);row.remove();$("#alarm-empty").hidden=alarms.size>0;saveAlarms();syncAlarmUnlock();
   set("#alarm-state",pick("Wecker um "+alarmClock.format(target)+" Uhr entfernt.","Alarm at "+alarmClock.format(target)+" removed."));
   (sibling||$("#alarm-list-heading")).focus();
  });
  row.append(info,remove);
  const following=[...alarms.keys()].filter(t=>t>target).sort((a,b)=>a-b)[0];
  $("#alarm-list").insertBefore(row,alarms.get(following)?.row??null);
  alarms.set(target,{row,date,count});$("#alarm-empty").hidden=true;
  updateAlarms(now);
  return row;
 }
 function revealAlarm(row){
  row.focus({preventScroll:true});
  requestAnimationFrame(()=>{
   if(!row.isConnected||mode!=="wecker"||document.activeElement!==row)return;
   const stickyBottom=$(".sticky").getBoundingClientRect().bottom;
   const top=Math.max(0,window.scrollY+row.getBoundingClientRect().top-stickyBottom-12);
   window.scrollTo({top,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  });
 }
 function updateAlarms(now){
  alarmPreview(now);
  for(const [target,{date,count}] of alarms){
   const relative=alarmDay(target,now);
   const dateText=(relative?relative+" · ":"")+alarmDate.format(target),remainingText=t("Noch ")+span(target-now);
   if(date.textContent!==dateText)date.textContent=dateText;
   if(count.textContent!==remainingText)count.textContent=remainingText;
  }
 }
 $("#alarm-now").addEventListener("click",()=>{
  const now=new Date(Date.now());
  alarmFields[0].value=pad(now.getHours());alarmFields[1].value=pad(now.getMinutes());
  rememberAlarm();
  set("#alarm-state",t("Aktuelle Uhrzeit übernommen. Noch kein neuer Wecker gestellt."));
 });
 $("#alarm-form").addEventListener("submit",e=>{
  e.preventDefault();if(!alarmFields.every(f=>f.validity.valid))return;
  const [h,m]=alarmFields.map(f=>Number(f.value)),now=Date.now(),target=+nextAlarm(now,h,m);
  const existing=alarms.get(target);
  if(existing){set("#alarm-state",pick("Für "+alarmClock.format(target)+" Uhr ist schon ein Wecker gestellt.","An alarm is already set for "+alarmClock.format(target)+"."));revealAlarm(existing.row);return;}
  rememberAlarm();stopPreview();const row=addAlarm(target,now);
  audioStatus("#alarm-state",pick("Wecker für "+alarmClock.format(target)+" Uhr hinzugefügt.","Alarm set for "+alarmClock.format(target)+".")+(saveAlarms()?"":t(" Dieser Browser speichert ihn nicht beim Neuladen.")));
  revealAlarm(row);
 });
 let lastAlarmSecond=-1;
 function tick(){
  const n=Date.now();if(mode==="weltuhr"&&Math.floor(n/1000)!==Math.floor(lastClock/1000))clock();
  if(timerEnd!==null&&n>=timerEnd){timerEnd=null;remaining=0;set("#timer-state",t("Timer abgelaufen."));syncAlarmUnlock();signalEnded("timer",t("Der Timer ist abgelaufen."));}
  const due=[...alarms.keys()].filter(t=>t<=n).sort((a,b)=>a-b);
  if(due.length){
   for(const target of due){alarms.get(target).row.remove();alarms.delete(target);}
   $("#alarm-empty").hidden=alarms.size>0;saveAlarms();syncAlarmUnlock();
   const message=(due.length===1?t("Weckzeit erreicht: "):t("Weckzeiten erreicht: "))+due.map(time=>alarmClock.format(time)+t(" Uhr")).join(", ")+".";
   set("#alarm-state",message);signalEnded("alarm",message);
  }
  if(mode==="wecker"&&Math.floor(n/1000)!==lastAlarmSecond){lastAlarmSecond=Math.floor(n/1000);updateAlarms(n);}
  if(mode==="stoppuhr"&&sw!==null)stop();if(mode==="timer")timer();
 }
 setInterval(tick,55);document.addEventListener("visibilitychange",tick);window.addEventListener("pageshow",tick);
 let activeDay=key(new Date()),shown=localDay(new Date().getFullYear(),new Date().getMonth(),1),schoolFailed=false;
 let schoolArchive=null,ferienYear=null,ferienRequestedYear=null;
 const ferienRegion=$("#ferien-region"),ferienSelect=$("#ferien-year");
 function asDay(k){const [y,m,d]=k.split("-").map(Number);return localDay(y,m-1,d);}
 const schoolYears=()=>Object.keys(schoolArchive??{}).map(Number).sort((a,b)=>a-b);
 function currentSchoolYear(){
  const n=new Date();return n.getFullYear()-(n.getMonth()<8?1:0);
 }
 function chooseFerienYear(y,years){
  return years.includes(y)?y:years.reduce((a,b)=>Math.abs(a-y)>Math.abs(b-y)?b:a,years[0]);
 }
 function renderFerien(){
  if(!schoolHolidaysAvailable)return;
  const years=schoolYears(),st=ferienRegion.value,list=$("#ferien-list"),src=$("#ferien-source");
  if(!years.length){
   set("#ferien-status",schoolFailed?t("Die Ferienübersicht konnte nicht geladen werden."):t("Ferientermine werden geladen …"));
   return;
  }
  ferienYear=chooseFerienYear(ferienRequestedYear??ferienYear??currentSchoolYear(),years);
  ferienSelect.value=String(ferienYear);
  const dataset=schoolArchive[ferienYear],entry=dataset.states[st];
  set("#holiday-title",regions[st]+" · "+ferienYear+"/"+(ferienYear+1));
  const missing=ferienRequestedYear!==null&&ferienRequestedYear!==ferienYear
   ?pick("Für "+ferienRequestedYear+"/"+(ferienRequestedYear+1)+" liegen hier keine Termine vor. Angezeigt wird das nächstgelegene verfügbare Schuljahr.","No dates are available for "+ferienRequestedYear+"/"+(ferienRequestedYear+1)+". Showing the nearest available school year."):"";
  set("#ferien-status",missing||(entry.events.length?"":t("Keine landesweiten Termine aufgeführt.")));
  list.replaceChildren();src.replaceChildren();
  const format=new Intl.DateTimeFormat(locale,{dateStyle:"medium"});
  for(const [a,b,name] of entry.events){
   const start=asDay(a),last=asDay(b);last.setDate(last.getDate()-1);
   const item=el("li","","ferien-item"),desc=el("div");
   desc.append(el("strong",t(name)),el("p",format.format(start)+(a===key(last)?"":t(" bis ")+format.format(last)),"hint"));
   const link=el("a",t("Im Kalender öffnen"),"ferien-open");
   const target=makeShareURL(shareBase,"kalender",[start.getFullYear(),start.getMonth(),a,st,true,true,moonToggle.checked,sunToggle.checked,skyPlace.value]);
   link.href=target?new URL(target).hash:"#kalender";
   item.append(desc,link);list.append(item);
  }
  set("#ferien-movable",Number.isInteger(entry.movable)?t("Die Übersicht nennt ")+entry.movable+(entry.movable===1?t(" beweglichen Ferientag."):t(" bewegliche Ferientage."))+t(" Die konkreten Termine legt die Schule vor Ort fest."):"");
  const link=el("a",t("Offizielle KMK-Übersicht (PDF) ↗"));
  link.href=dataset.source;link.target="_blank";link.rel="noopener noreferrer";
  src.append(link,document.createTextNode(t(" · Stand: ")+dataset.version));
 }
 ferienRegion.replaceChildren(...Object.entries(regions).map(([z,n])=>new Option(n,z)));
 ferienRegion.value=typeof saved.ferienRegion==="string"&&Object.hasOwn(regions,saved.ferienRegion)?saved.ferienRegion:typeof saved.region==="string"&&Object.hasOwn(regions,saved.region)?saved.region:"NW";
 ferienRegion.addEventListener("change",()=>{saved.ferienRegion=ferienRegion.value;save();renderFerien();});
 ferienSelect.addEventListener("change",()=>{ferienRequestedYear=null;ferienYear=Number(ferienSelect.value);saved.ferienYear=ferienYear;save();renderFerien();});
 if(Number.isInteger(saved.ferienYear))ferienYear=saved.ferienYear;
 $("#show-holidays").addEventListener("click",()=>{
  if(!schoolHolidaysAvailable)return;
  const y=shown.getFullYear(),m=shown.getMonth();
  // Im August laufen mancherorts noch Sommerferien des vorigen Schuljahres.
  const day=activeDay;
  const summerEarlier=m===7&&schoolArchive?.[y-1]?.states[$("#region").value]?.events.some(([from,to,group])=>group==="Sommer"&&day>=from&&day<to);
  ferienRequestedYear=m>=7&&!summerEarlier?y:y-1;
  ferienYear=ferienRequestedYear;ferienRegion.value=$("#region").value;
  saved.ferienYear=ferienYear;saved.ferienRegion=ferienRegion.value;save();
  location.hash="#ferien";
 });
 $("#region").replaceChildren(...Object.entries(regions).map(([z,n])=>new Option(n,z)));
 $("#region").value=Object.hasOwn(regions,saved.region)?saved.region:"NW";
 $("#holidays").checked=saved.holidays!==false;$("#school").checked=saved.school!==false;
 const moonToggle=$("#show-moon"),sunToggle=$("#show-sun"),skyPlace=$("#sky-place");
 moonToggle.checked=saved.showMoon===true;sunToggle.checked=saved.showSun===true;
 skyPlace.replaceChildren(...Object.entries(sky.places).sort((a,b)=>a[1][0].localeCompare(b[1][0],locale)).map(([id,[name]])=>new Option(t(name),id)));
 skyPlace.value=typeof saved.skyPlace==="string"&&Object.hasOwn(sky.places,saved.skyPlace)?saved.skyPlace:sky.regional[$("#region").value];
 let skyLoading=false,skyFailed=false;
 const moonCache=new Map();
 function setupSky(){
  $("#sky-place-label").hidden=!sunToggle.checked;
  $("#moon-legend").hidden=!moonToggle.checked;
  const enabled=moonToggle.checked||sunToggle.checked;
  if(enabled&&!globalThis.Astronomy&&!skyLoading&&!skyFailed){
   skyLoading=true;const script=document.createElement("script");script.src="vendor/astronomy.browser.min.js?v=865d3da";
   script.addEventListener("load",()=>{skyLoading=false;skyFailed=!globalThis.Astronomy;if(mode==="kalender")calendar();});
   script.addEventListener("error",()=>{skyLoading=false;skyFailed=true;if(mode==="kalender")calendar();});
   document.head.append(script);
  }
  const status=enabled&&skyFailed?t("Die astronomischen Daten konnten nicht geladen werden."):enabled&&skyLoading?t("Astronomische Angaben werden geladen …"):"";
  set("#sky-status",status);$("#sky-status").hidden=!status;
 }
 for(const [input,field] of [[moonToggle,"showMoon"],[sunToggle,"showSun"],[skyPlace,"skyPlace"]]){
  input.addEventListener("change",()=>{saved[field]=input===skyPlace?input.value:input.checked;save();calendar();});
 }
 function monthMoons(y,m,dayOffset){
  if(!moonToggle.checked||!globalThis.Astronomy)return new Map();
  const from=key(localDay(y,m,1-dayOffset)),to=key(localDay(y,m,42-dayOffset));
  if(!moonCache.has(from)){
   if(moonCache.size>=24)moonCache.delete(moonCache.keys().next().value);
   moonCache.set(from,sky.quarters(globalThis.Astronomy,from,to));
  }
  return moonCache.get(from);
 }
 function dayEvents(k,region,map,periods){
  const h=$("#holidays").checked&&map[k];
  const f=[...new Set(periods.filter(([a,b])=>k>=a&&k<b).map(r=>t(r[2])))];
  return {h,f};
 }
 function calendar(){
  setupSky();
  const y=shown.getFullYear(),m=shown.getMonth(),region=$("#region").value;
  const grid=$("#days"),forms=new Intl.DateTimeFormat(locale,{month:"long",year:"numeric"}),days=new Intl.DateTimeFormat(locale,{dateStyle:"full"});
  set("#month",forms.format(shown));grid.replaceChildren();
  const map={...holidays(y-1,region),...holidays(y,region),...holidays(y+1,region)};
  const dayOffset=(shown.getDay()+6)%7,now=key(new Date()),moons=monthMoons(y,m,dayOffset);
  const periods=schoolHolidaysAvailable&&$("#school").checked&&schoolArchive?[y-1,y].flatMap(year=>schoolArchive[year]?.states[region]?.events??[]):[];
  for(const n of [t("Mo"),t("Di"),t("Mi"),t("Do"),t("Fr"),t("Sa"),t("So")])grid.append(el("span",n,"weekday"));
  for(let i=0;i<42;i++){
   const d=localDay(y,m,1-dayOffset+i),k=key(d),events=dayEvents(k,region,map,periods),mark=moons.get(k),b=el("button","","day");
   b.type="button";b.dataset.day=k;b.setAttribute("aria-label",days.format(d)+[events.h,...events.f,mark?.name].filter(Boolean).map(s=>", "+s).join(""));
   b.setAttribute("aria-pressed",k===activeDay);if(k===now)b.setAttribute("aria-current","date");if(d.getMonth()!==m)b.classList.add("outside");
   const marks=el("span","","marks");marks.setAttribute("aria-hidden","true");if(events.h)marks.append(el("span","●","h"));if(events.f.length)marks.append(el("span","●","f"));
   if(mark){const icon=el("span",mark.icon,"moon-mark");icon.title=mark.name;marks.append(icon);}
   b.append(el("span",String(d.getDate()),"num"),marks);
   b.addEventListener("click",()=>{activeDay=k;if(d.getMonth()!==m){shown=localDay(d.getFullYear(),d.getMonth(),1);calendar();grid.querySelector('[data-day="'+k+'"]')?.focus();}else{all(".day").forEach(a=>a.setAttribute("aria-pressed",a===b));detail();}});
   grid.append(b);
  }
  function detail(){
   const [yy,mm,dd]=activeDay.split("-").map(Number),events=dayEvents(activeDay,region,map,periods),out=$("#day-detail");
   out.replaceChildren(el("strong",days.format(localDay(yy,mm-1,dd))));
   const lines=[events.h,...events.f].filter(Boolean);
   if(lines.length){const l=el("ul");lines.forEach(s=>l.append(el("li",s)));out.append(l);}else out.append(el("p",t("Keine eingeblendeten Termine für diesen Tag."),"hint"));
   const engine=globalThis.Astronomy;
   if(engine&&(moonToggle.checked||sunToggle.checked)){
    const info=el("dl","","sky-details");
    const add=(name,value)=>info.append(el("dt",name),el("dd",value));
    if(!sky.supported(activeDay))add(t("Astronomie"),t("Verfügbar für 1900 bis 2100."));
    else {
     if(moonToggle.checked)add(t("Mondphase"),sky.moon(engine,activeDay,moons.get(activeDay)));
     if(sunToggle.checked){
      const sun=sky.sun(engine,activeDay,skyPlace.value);
      if(sun){add(t("Sonnenaufgang · ")+t(sun.name),sun.rise?sun.rise+t(" Uhr"):t("Nicht verfügbar"));
       add(t("Sonnenuntergang · ")+t(sun.name),sun.set?sun.set+t(" Uhr"):t("Nicht verfügbar"));}
     }
    }
    out.append(info);
   }
  }
  detail();
  const years=schoolYears();
  const yr=m>=8?y:y-1;
  set("#school-state",!schoolHolidaysAvailable||!$("#school").checked||!schoolArchive&&!schoolFailed?"":schoolFailed?t("Die Ferienübersicht konnte nicht geladen werden."):!schoolArchive[yr]?t("Für diesen Monat liegt kein vollständiges Schuljahr vor. Bitte prüfe das KMK-Archiv."):t("Schulferien: KMK-Daten von ")+years[0]+"/"+(years[0]+1)+t(" bis ")+years.at(-1)+"/"+(years.at(-1)+1)+".");
  if(y<2026||y>2035)set("#school-state",$("#school-state").textContent+t(" Feiertage werden nur für 2026 bis 2035 angezeigt."));
 }
 for(const [id,n] of [["#prev",-1],["#next",1]])$(id).addEventListener("click",()=>{shown=localDay(shown.getFullYear(),shown.getMonth()+n,1);activeDay=key(shown);calendar();});
 $("#today").addEventListener("click",()=>{const d=new Date();activeDay=key(d);shown=localDay(d.getFullYear(),d.getMonth(),1);calendar();});
 for(const id of ["region","holidays","school"])$("#"+id).addEventListener("change",()=>{if(id==="school"&&!schoolHolidaysAvailable)return;saved[id]=id==="region"?$("#"+id).value:$("#"+id).checked;save();if(id==="region"&&!saved.skyPlace)skyPlace.value=sky.regional[$("#region").value];calendar();});
 let importedView=null,importError="",lastImportedURL="";
 function showShareNote(){
  const message=importError?importError
   :importedView===mode?(mode==="stoppuhr"?t("Geteilter Stand: Die Stoppuhr ist pausiert. Dein eigener gespeicherter Verlauf bleibt unverändert.")
   :mode==="wecker"||mode==="timer"?t("Geteilter Stand: Es wurde kein Signal gestartet.")
   :mode==="weltuhr"?t("Geteilter Stand: dieselben Städte, mit der aktuellen Uhrzeit."):mode==="ferien"?t("Geteilte Ferienübersicht."):t("Geteilter Kalenderstand.")):"";
  set("#shared-note",message);$("#shared-note").hidden=!message;
 }
 function applySharedSignal(kind,volume,repeat){
  signals[kind].volume=volume;signals[kind].repeat=repeat;
  const input=$("#"+kind+"-volume");input.value=volume;input.setAttribute("aria-valuetext",volume+" %");
  set("#"+kind+"-volume-value",volume+" %");$("#"+kind+"-repeat").value=repeat?"repeat":"once";
 }
 function renderSharedAlarms(){
  $("#shared-alarms").hidden=!sharedAlarms.length;
  $("#shared-alarm-list").replaceChildren(...sharedAlarms.map(([time,seconds])=>el("li",alarmDate.format(time)+", "+alarmClock.format(time)+t(" Uhr · Beim Teilen noch ")+span(seconds*1000))));
 }
 function importShare(){
  const [view,query]=location.hash.slice(1).split("?");
  importError="";
  if(query===undefined||lastImportedURL===location.href||(!schoolHolidaysAvailable&&view==="ferien"))return;
  const values=readShare(location.href,view);
  if(!values){importError=t("Dieser geteilte Stand konnte nicht gelesen werden.");return;}
  if((view==="stoppuhr"&&sw!==null)||(view==="timer"&&(timerEnd!==null||signals.timer.sound))){
   importError=t("Deine laufende Messung bleibt unverändert. Öffne den geteilten Link in einem neuen Tab.");
   return;
  }
  lastImportedURL=location.href;importedView=view;
  if(view==="weltuhr"){selected=values;renderCities();}
  if(view==="stoppuhr"){
   sw=null;swAccum=values[0]*10;lapTimes=values[1];stopHistory=values[2];usingSharedHistory=true;labelInput.value=values[3]??"";updateLabelSummary();
   renderLaps();renderStopHistory();stop();
  }
  if(view==="timer"){
   fillDuration(values[0]);syncPreset();timerEnd=null;remaining=values[1];stopSignal("timer");
   applySharedSignal("timer",values[2],values[3]);set("#timer-state",remaining===null?"":t("Geteilter Timerstand, pausiert."));timer();
  }
  if(view==="wecker"){
   alarmFields[0].value=pad(values[0]);alarmFields[1].value=pad(values[1]);
   applySharedSignal("alarm",values[2],values[3]);sharedAlarms=values[4];renderSharedAlarms();
  }
  if(view==="ferien"){ferienRequestedYear=values[0];ferienYear=values[0];ferienRegion.value=values[1];}
  if(view==="kalender"){
   shown=localDay(values[0],values[1],1);activeDay=values[2];$("#region").value=values[3];
   $("#holidays").checked=values[4];if(schoolHolidaysAvailable)$("#school").checked=values[5];
   moonToggle.checked=values[6]===true;sunToggle.checked=values[7]===true;
   skyPlace.value=values[8]??sky.regional[values[3]];
  }
 }
 function shareValues(){
  if(mode==="weltuhr")return selected;
  if(mode==="stoppuhr"){
   const name=stopLabel(labelInput.value);
   const v=[ticks(elapsed()),lapTimes.slice(),stopHistory.map(run=>run.slice())];
   if(name)v.push(name);
   return v;
  }
  if(mode==="timer"){
   if(!durationFields.every(f=>f.validity.valid))return null;
   const rest=timerEnd===null?remaining:timerEnd-Date.now();
   return [inputMS()/1000,rest===null?null:Math.ceil(Math.max(0,rest)),signals.timer.volume,signals.timer.repeat];
  }
  if(mode==="wecker"){
   if(!alarmFields.every(f=>f.validity.valid))return null;
   const now=Date.now();
   const active=[...alarms.keys()].sort((a,b)=>a-b).map(t=>[t,Math.ceil(Math.max(0,t-now)/1000)]);
   return [...alarmFields.map(f=>Number(f.value)),signals.alarm.volume,signals.alarm.repeat,[...sharedAlarms,...active]];
  }
  if(mode==="ferien")return schoolYears().length?[ferienYear,ferienRegion.value]:null;
  return [shown.getFullYear(),shown.getMonth(),activeDay,$("#region").value,$("#holidays").checked,schoolHolidaysAvailable&&$("#school").checked,moonToggle.checked,sunToggle.checked,skyPlace.value];
 }
 const shareDialog=$("#share-dialog"),shareLink=$("#share-link");
 const shareLabels=$("#share-labels");
 let openShareURL=null,shareTitle="",shareView="",shareSnapshot=null,hasShareLabels=false;
 function refreshShareDialog(){
  const includeNames=hasShareLabels&&shareLabels.checked;
  let values=shareSnapshot;
  if(shareView==="stoppuhr"&&values&&!includeNames)values=[values[0],values[1],values[2].map(run=>run.slice(0,3))];
  openShareURL=values===null?null:makeShareURL(shareBase,shareView,values);
  set("#share-description",openShareURL
   ?(includeNames?t("Der Link enthält Zeiten und Beschriftungen. Wer ihn hat, kann sie lesen.")
    :hasShareLabels?t("Der Link enthält den aktuellen Stand ohne Beschriftungen."):t("Der Link enthält den aktuellen Stand. Wer den Link hat, kann die enthaltenen Werte sehen."))
   :values===null?(shareView==="ferien"?t("Es sind noch keine Ferientermine geladen."):t("Bitte vervollständige zuerst die Zeiteingabe."))
   :t("Der vollständige Stand passt nicht in einen Link mit höchstens ")+shareLimit+t(" Zeichen. Es wurde kein gekürzter Link erstellt."));
  set("#share-status","");shareLink.value=openShareURL??"";
  $("#share-options").hidden=!openShareURL;
  $("#share-native").hidden=!openShareURL||typeof navigator.share!=="function";
 }
 $("#share-page").addEventListener("click",e=>{
  shareView=mode;shareSnapshot=shareValues();
  hasShareLabels=shareView==="stoppuhr"&&Boolean(shareSnapshot[3]||shareSnapshot[2].some(run=>run[3]));
  shareLabels.checked=false;$("#share-label-option").hidden=!hasShareLabels;
  shareTitle=views[mode]+" · Zeit4M3";set("#share-title",en?"Share "+views[mode].toLowerCase():views[mode]+" teilen");
  refreshShareDialog();openSiteDialog(shareDialog,e.currentTarget);
 });
 shareLabels.addEventListener("change",refreshShareDialog);
 $("#share-copy").addEventListener("click",async()=>{
  if(!openShareURL)return;
  try{await navigator.clipboard.writeText(openShareURL);set("#share-status",t("Link kopiert."));}
  catch{shareLink.focus();shareLink.select();set("#share-status",t("Der Link ist markiert und kann manuell kopiert werden."));}
 });
 $("#share-native").addEventListener("click",async()=>{
  if(!openShareURL)return;
  try{await navigator.share({title:shareTitle,url:openShareURL});}
  catch(e){if(e.name!=="AbortError")set("#share-status",t("Teilen war hier nicht möglich. Du kannst den Link kopieren."));}
 });
 if(schoolHolidaysAvailable)appData("offline-feriendaten","ferien-archiv.json?v=1").then(r=>{
  schoolArchive=r;
  ferienSelect.replaceChildren(...schoolYears().reverse().map(y=>new Option(y+"/"+(y+1),String(y))));
  ferienSelect.disabled=false;
  if(mode==="kalender")calendar();if(mode==="ferien")renderFerien();
 }).catch(()=>{schoolFailed=true;if(mode==="kalender")calendar();if(mode==="ferien")renderFerien();});
 const languageMenu=$("#lang-menu"),languageTrigger=$("#lang-trigger"),languageKey="zeit4m3:language-switch:v1";
 languageTrigger.setAttribute("aria-label",en?"Language":"Sprache");
 languageTrigger.querySelector("span").textContent=en?"🇬🇧":"🇩🇪";
 languageTrigger.querySelector("strong").textContent=en?"EN":"DE";
 function languageTarget(code){
  const url=lang.url(location.href,code);
  url.hash=calendarRouteForLocale(url.hash,code==="de");
  return url.href;
 }
 function languageLinks(){
  for(const code of ["de","en"]){
   const link=$("#lang-"+code);
   link.href=languageTarget(code);
   if(code===(en?"en":"de"))link.setAttribute("aria-current","true");else link.removeAttribute("aria-current");
  }
 }
 languageLinks();
 window.addEventListener("hashchange",languageLinks);
 document.addEventListener("click",event=>{if(!languageMenu.contains(event.target))languageMenu.open=false;});
 languageMenu.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&languageMenu.open){languageMenu.open=false;languageTrigger.focus();}
 });
 for(const code of ["de","en"])$("#lang-"+code).addEventListener("click",event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
  event.preventDefault();
  if(code===(en?"en":"de")){languageMenu.open=false;languageTrigger.focus();return;}
  if(Object.values(signals).some(s=>s.sound)){
   const active=signals.timer.sound?"timer":"alarm";
   languageMenu.open=false;
   // Do not reload and accidentally silence an alarm that is already ringing.
   $("#dismiss-"+active).focus();
   return;
  }
  const target=languageTarget(code);
  const snapshot={target,deadline:Date.now()+15000,timerEnd,remaining,sw:null===sw?null:Date.now(),stopElapsed:elapsed(),
   lapTimes,stopHistory,usingSharedHistory,stopLabel:stopLabel(labelInput.value),selected,shown:[shown.getFullYear(),shown.getMonth()],activeDay,
   sharedAlarms,importedView,ferienRequestedYear,ferienYear,ferienRegion:ferienRegion.value,
   timerFields:durationFields.map(f=>f.value),alarmFields:alarmFields.map(f=>f.value),
   region:$("#region").value,holidays:$("#holidays").checked,school:$("#school").checked,
   moon:moonToggle.checked,sun:sunToggle.checked,place:skyPlace.value};
  try{sessionStorage.setItem(languageKey,JSON.stringify(snapshot));}
  catch{
   if(timerEnd!==null||sw!==null||alarms.size){
    const text=pick("Sprache erst nach der laufenden Messung oder dem Wecker wechseln. Dieser Browser kann den Stand nicht speichern.","Switch languages after the current timer, stopwatch or alarm. This browser could not save its state.");
    const notice=el("p",text,"notice");notice.setAttribute("role","status");
    $("#signals").append(notice);notice.classList.add("signal-alert");
    return;
   }
  }
  location.assign(target);
 });
 function restoreLanguageView(){
  let data;
  try{data=JSON.parse(sessionStorage.getItem(languageKey));sessionStorage.removeItem(languageKey);}catch{return false;}
  if(!data||data.target!==location.href||data.deadline<Date.now())return false;
  timerEnd=data.timerEnd;remaining=data.remaining;
  // A monotonic reference belongs to the old document. Resume from its captured elapsed time.
  sw=data.sw===null?null:performance.now();
  swAccum=data.stopElapsed+(data.sw===null?0:Math.max(0,Date.now()-data.sw));
  lapTimes=data.lapTimes;stopHistory=data.stopHistory;usingSharedHistory=data.usingSharedHistory;
  labelInput.value=data.stopLabel;updateLabelSummary();renderLaps();
  durationFields.forEach((f,i)=>{f.value=data.timerFields[i];});syncPreset();
  alarmFields.forEach((f,i)=>{f.value=data.alarmFields[i];});
  selected=data.selected;shown=localDay(...data.shown,1);activeDay=data.activeDay;
  $("#region").value=data.region;$("#holidays").checked=data.holidays;$("#school").checked=data.school;
  moonToggle.checked=data.moon;sunToggle.checked=data.sun;skyPlace.value=data.place;
  ferienYear=data.ferienYear;ferienRequestedYear=data.ferienRequestedYear;ferienRegion.value=data.ferienRegion;
  sharedAlarms=data.sharedAlarms;renderSharedAlarms();importedView=data.importedView;lastImportedURL=location.href;
  if(timerEnd!==null){
   needsAlarmAudio=true;
   $("#alarm-audio-text").textContent=pick("Der Timer läuft weiter. Tippe, um den Ton zu aktivieren.","Your timer is still running. Tap to enable sound.");
   $("#alarm-audio-enable").textContent=pick("Ton aktivieren","Enable sound");
   syncAlarmUnlock();
  }
  return true;
 }
 const restoredLocale=restoreLanguageView();
 renderCities();renderStopHistory();restoreAlarms();if(!restoredLocale)importShare();route();stop();timer();
 openLinkedHelp();
}
