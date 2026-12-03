"use strict";
const CalendarSky=(()=>{
 const language=typeof module!=="undefined"?require("./i18n.js"):ZeitLanguage;
 const {t}=language;
 const places={
  berlin:["Berlin",52.5200,13.4050],bremen:["Bremen",53.0793,8.8017],
  dresden:["Dresden",51.0504,13.7373],duesseldorf:["Düsseldorf",51.2277,6.7735],
  erfurt:["Erfurt",50.9848,11.0299],hamburg:["Hamburg",53.5511,9.9937],
  hannover:[t("Hannover"),52.3759,9.7320],kiel:["Kiel",54.3233,10.1228],
  magdeburg:["Magdeburg",52.1205,11.6276],mainz:["Mainz",49.9929,8.2473],
  muenchen:[t("München"),48.1374,11.5755],oldenburg:["Oldenburg",53.1435,8.2146],
  potsdam:["Potsdam",52.3906,13.0645],saarbruecken:["Saarbrücken",49.2402,6.9969],
  schwerin:["Schwerin",53.6355,11.4012],stuttgart:["Stuttgart",48.7758,9.1829],
  wiesbaden:["Wiesbaden",50.0826,8.24],dortmund:["Dortmund",51.5136,7.4653],
  frankfurt:["Frankfurt am Main",50.1109,8.6821],ganderkesee:["Ganderkesee",53.0333,8.5333],
  koeln:[t("Köln"),50.9375,6.9603],leipzig:["Leipzig",51.3397,12.3731]
 };
 const regional={BW:"stuttgart",BY:"muenchen",BE:"berlin",BB:"potsdam",HB:"bremen",HH:"hamburg",HE:"wiesbaden",MV:"schwerin",NI:"hannover",NW:"duesseldorf",RP:"mainz",SL:"saarbruecken",SN:"dresden",ST:"magdeburg",SH:"kiel",TH:"erfurt"};
 const label=[t("Neumond"),t("Zunehmender Halbmond"),t("Vollmond"),t("Abnehmender Halbmond")];
 const icons=["🌑","🌓","🌕","🌗"];
 const options={timeZone:"Europe/Berlin"};
 const dateFmt=new Intl.DateTimeFormat("en-CA",{...options,year:"numeric",month:"2-digit",day:"2-digit"});
 const timeFmt=new Intl.DateTimeFormat("de-DE",{...options,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 const offsetFmt=new Intl.DateTimeFormat("en-GB",{...options,timeZoneName:"longOffset"});
 function day(date){
  const pt=dateFmt.formatToParts(date),part=k=>pt.find(p=>p.type===k).value;
  return part("year")+"-"+part("month")+"-"+part("day");
 }
 function boundary(k){
  const utc=new Date(k+"T00:00:00Z");
  const v=offsetFmt.formatToParts(utc).find(p=>p.type==="timeZoneName").value;
  const m=/^GMT([+-])(\d\d):(\d\d)$/.exec(v);
  return new Date(+utc-(m?(m[1]==="-"?-1:1)*(Number(m[2])*60+Number(m[3]))*60000:0));
 }
 const shortTime=d=>timeFmt.format(new Date(Math.round(+d/60000)*60000));
 const supported=k=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&k>="1900-01-01"&&k<"2101-01-01";
 function quarters(engine,from,to){
  const out=new Map();
  if(!supported(from)||!supported(to))return out;
  let q=engine.SearchMoonQuarter(boundary(from));
  for(let i=0;i<8;i++){
   const k=day(q.time.date);if(k>to)break;
   out.set(k,{name:label[q.quarter],icon:icons[q.quarter],time:shortTime(q.time.date)});
   q=engine.NextMoonQuarter(q);
  }
  return out;
 }
 function moon(engine,k,marker){
  if(!supported(k))return null;
  if(marker)return marker.name+t(" um ")+marker.time+t(" Uhr");
  const angle=engine.MoonPhase(new Date(+boundary(k)+12*3600000));
  return angle<180?t("Zunehmender Mond"):t("Abnehmender Mond");
 }
 function sun(engine,k,place){
  if(!supported(k)||!Object.hasOwn(places,place))return null;
  const [name,lat,lon]=places[place],obs=new engine.Observer(lat,lon,0),start=boundary(k);
  const event=direction=>{
   const r=engine.SearchRiseSet("Sun",obs,direction,start,1.1);
   return r&&day(r.date)===k?shortTime(r.date):null;
  };
  return {name,rise:event(1),set:event(-1)};
 }
 return {places,regional,quarters,moon,sun,supported};
})();
if(typeof module!=="undefined")module.exports=CalendarSky;
