"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {holidays,regions,nextAlarm,span,key}=require("./app.js");
const school=require("./ferien.json");
test("Stoppuhr zählt Hundertstel, Timer rundet Restzeit nach oben",()=>{
 assert.equal(span(61059,true),"00:01:01,05");
 assert.equal(span(61059),"00:01:02");
 assert.equal(span(-1),"00:00:00");
});
test("Weckzeit wechselt nötigenfalls auf morgen",()=>{
 const now=new Date(2026,11,2,15,12);
 assert.equal(key(nextAlarm(+now,7,30)),"2026-12-03");
 assert.equal(key(nextAlarm(+now,16,30)),"2026-12-02");
 assert.equal(nextAlarm(+now,16,30).getMinutes(),30);
});
test("Bundesweite, bewegliche und regionale Feiertage",()=>{
 assert.equal(holidays(2026,"NW")["2026-04-03"],"Karfreitag");
 assert.equal(holidays(2026,"NW")["2026-06-04"],"Fronleichnam");
 assert.equal(holidays(2026,"NI")["2026-06-04"],undefined);
 assert.equal(holidays(2026,"NI")["2026-10-31"],"Reformationstag");
 assert.equal(holidays(2026,"SN")["2026-11-18"],"Buß- und Bettag");
 assert.equal(holidays(2028,"SN")["2028-11-22"],"Buß- und Bettag");
 assert.equal(holidays(2027,"BB")["2027-03-28"],"Ostersonntag");
 assert.deepEqual(holidays(2036,"NW"),{});
});
test("KMK-Datensatz deckt alle Bundesländer ab und verwendet exklusives Intervallende",()=>{
 assert.deepEqual(Object.keys(school.states).sort(),Object.keys(regions).sort());
 for(const rows of Object.values(school.states)){
  assert.ok(rows.length>=4);
  for(const [a,b,n] of rows){assert.match(a,/^\d{4}-\d{2}-\d{2}$/);assert.match(b,/^\d{4}-\d{2}-\d{2}$/);assert.ok(a<b&&n);}
 }
 assert.ok(school.states.NW.some(([a,b])=>a==="2026-12-23"&&b==="2027-01-07"));
});

test("Zeiteingabe kann unabhängig je Einheit auf- und abwärts umlaufen", () => {
 const {stepTime}=require("./app.js");
 assert.equal(stepTime("59",59,1),0);
 assert.equal(stepTime("00",59,-1),59);
 assert.equal(stepTime("23",23,3),2);
 assert.equal(stepTime("01",23,-3),22);
 assert.equal(stepTime("",59,1),1);
});

test("Schnelles Wischen läuft in beide Richtungen begrenzt nach", () => {
 const {timeFlingSteps}=require("./app.js");
 assert.equal(timeFlingSteps(.25),0);
 assert.equal(timeFlingSteps(-.25),0);
 assert.equal(timeFlingSteps(Infinity),0);
 assert.equal(timeFlingSteps(1),7);
 assert.equal(timeFlingSteps(-1),-7);
 assert.equal(timeFlingSteps(6),11);
});

test("Geteilte Ansicht bleibt ein vollständiger, begrenzter URL-Stand", () => {
 const {makeShareURL,readShare}=require("./app.js");
 const href="https://example.test/zeit4m3/?ref=tracking#stoppuhr";
 const data=[1234,[300,650],[[1760000000000,9876,[200,800]]]];
 const link=makeShareURL(href,"stoppuhr",data);
 assert.ok(link.startsWith("https://example.test/zeit4m3/#stoppuhr?s="));
 assert.deepEqual(readShare(link,"stoppuhr"),data);
 assert.equal(readShare(link,"kalender"),null);
 assert.equal(readShare(link+"!", "stoppuhr"),null);
 assert.equal(makeShareURL(href,"stoppuhr",[12,[9,8],[]]),null);
 assert.equal(makeShareURL(href,"stoppuhr",[1000,Array(1000).fill(1000),[]]),null);
 for(const [view,values] of [
  ["weltuhr",["Europe/Paris","UTC"]],
  ["timer",[900,321234,72,true]],
  ["wecker",[12,42,100,false,[[1760000000000,60]]]],
  ["kalender",[2026,11,"2026-12-03","NI",true,false]]
 ])assert.deepEqual(readShare(makeShareURL(href,view,values),view),values);
});

test("Mondquartiere und Sonnenzeiten stimmen mit amtlichen Referenztagen überein",()=>{
 const sky=require("./calendar-sky.js"), engine=require("./vendor/astronomy.browser.min.js");
 // USNO: Vollmond am 24.12.2026 01:28 UTC, Modellabweichung hier unter einer Minute.
 const events=sky.quarters(engine,"2026-12-01","2026-12-31");
 assert.equal(events.get("2026-12-24").name,"Vollmond");
 assert.match(events.get("2026-12-24").time,/^02:2[89]$/);
 // USNO, Berlin (52.52 N, 13.405 E), 21.12.2026, MEZ.
 assert.deepEqual(sky.sun(engine,"2026-12-21","berlin"),{name:"Berlin",rise:"08:15",set:"15:54"});
 assert.notEqual(sky.sun(engine,"2026-12-21","bremen").rise,"08:15");
 assert.equal(sky.sun(engine,"1899-12-21","berlin"),null);
});

test("KMK-Archiv deckt sieben Schuljahre und alle Länder ab; 2026/27 stimmt mit iCal überein",()=>{
 const data=require("./ferien-archiv.json"),legacy=require("./ferien.json");
 const {regions}=require("./app.js");
 assert.deepEqual(Object.keys(data),["2021","2022","2023","2024","2025","2026","2027"]);
 for(const row of Object.values(data)){
  assert.match(row.source,/^https:\/\/www\.kmk\.org\/.*\.pdf$/);
  assert.deepEqual(Object.keys(row.states).sort(),Object.keys(regions).sort());
  for(const entry of Object.values(row.states)){
   assert.ok(entry.events.length>=4);
   for(const [a,b,name] of entry.events)assert.ok(a<b&&name);
  }
 }
 for(const [region,entries] of Object.entries(legacy.states)){
  const intervals=(a)=>a.map(r=>r.slice(0,2).join(":")).sort();
  assert.deepEqual(intervals(data["2026"].states[region].events),intervals(entries));
 }
 const {makeShareURL,readShare}=require("./app.js");
 const href="https://example.test/zeit4m3/";
 for(const [view,data] of [["ferien",[2022,"NI"]],["kalender",[2026,11,"2026-12-24","NW",true,true,true,true,"bremen"]]]){
  assert.deepEqual(readShare(makeShareURL(href,view,data),view),data);
 }
});

test("Karte enthält geografische IANA-Zonen; geteilte Weltuhr akzeptiert sie",()=>{
 const data=require("./world-time-zones.json"),{validZone,utcOffset,makeShareURL,readShare}=require("./app.js");
 const zones=new Map(data.zones);
 assert.equal(data.release,"2026f");
 assert.equal(zones.size,data.zones.length);
 assert.ok(zones.size>400);
 for(const id of ["America/Los_Angeles","Asia/Kathmandu","Pacific/Auckland","Africa/Nairobi","Europe/Berlin"]){
  assert.ok(validZone(id)&&zones.get(id).startsWith("M"));
 }
 assert.equal(validZone("Asia/Fantasia"),false);
 assert.equal(utcOffset("GMT+5:45"),345);
 assert.equal(utcOffset("GMT-3:30"),-210);
 const ids=["Asia/Kathmandu","Africa/Nairobi"];
 assert.deepEqual(readShare(makeShareURL("https://example.test/zeit/","weltuhr",ids),"weltuhr"),ids);
});

test("Weckzeiten werden beim Neuladen nicht neu berechnet und verstrichene Zeiten entfernt",()=>{
 const {pendingAlarmTimes}=require("./app.js");
 assert.deepEqual(pendingAlarmTimes([200,90,600,200,"700",100],100),[200,600]);
 assert.deepEqual(pendingAlarmTimes(null,100),[]);
});

test("Geteilte Stoppuhr-Beschriftungen unterstützen UTF-8 und alte Links bleiben lesbar", () => {
 const {makeShareURL,readShare}=require("./app.js");
 const href="https://example.test/zeit4m3/";
 const named=[123,[100],[[1760000000000,200,[75],"Jörg 🏃"]],"Lauf – Zoë"];
 assert.deepEqual(readShare(makeShareURL(href,"stoppuhr",named),"stoppuhr"),named);
 const old=[250,[100],[[1760000000000,400,[100]]]];
 const legacy=href+"#stoppuhr?s="+Buffer.from(JSON.stringify([1,old]),"ascii").toString("base64url");
 assert.deepEqual(readShare(legacy,"stoppuhr"),old);
 assert.equal(makeShareURL(href,"stoppuhr",[0,[],[],"X".repeat(101)]),null);
});

test("UTC-Legende zeigt auch halbe und Viertelstunden eindeutig",()=>{
 const {utcLabel}=require("./app.js");
 assert.equal(utcLabel(0),"UTC±00:00");
 assert.equal(utcLabel(345),"UTC+05:45");
 assert.equal(utcLabel(-210),"UTC−03:30");
});

test("Offline-Datei enthält Anwendung und Daten ohne externe Skripte oder Stile",()=>{
 const html=require("./scripts/build-offline.js").buildOffline();
 assert.match(html,/<html lang="de" data-offline/);
 assert.match(html,/<nav id="utility-bar"/);
 assert.doesNotMatch(html,/<script[^>]+src=|<link rel="stylesheet"/);
 for(const [id,file] of [["offline-feriendaten","ferien-archiv.json"],["offline-map-data","world-time-zones.json"]]){
  const json=html.match(new RegExp('<script type="application/json" id="'+id+'">([\\s\\S]+?)<\\/script>'));
  assert.ok(json);
  assert.deepEqual(JSON.parse(json[1]),require("./"+file));
 }
 assert.ok(html.includes('Astronomy Engine')||html.includes('Astronomy library'));
});

test("Jede Ansicht hat ein verständliches Hilfethema",()=>{
 const topics=require("./docs/help/topics.json");
 assert.deepEqual(Object.keys(topics),["weltuhr","stoppuhr","timer","wecker","kalender","ferien"]);
 for(const topic of Object.values(topics)){
  assert.ok(topic.title&&topic.intro&&topic.note);
  assert.ok(topic.steps.length>=3&&topic.steps.every(step=>typeof step==="string"&&step.length>20));
 }
});

test("Die Timer-Hilfe enthält dasselbe lokale Bild online und in der Offline-Datei",()=>{
 const topics=require("./docs/help/topics.json");
 const html=require("./scripts/build-offline.js").buildOffline();
 const json=html.match(/<script type="application\/json" id="offline-help-data">([\s\S]+?)<\/script>/);
 assert.ok(json);
 const offlineTopics=JSON.parse(json[1]);
 assert.ok(topics.timer.images.length>0);
 assert.match(html,/<button id="help-close"[^>]+aria-label="Schließen"[^>]*>×<\/button><\/form><\/div><div class="dialog-body help-body"/);
 assert.match(html,/<p id="help-intro"><\/p><div id="help-images"><\/div><ol id="help-steps">/);
 for(const [key,topic] of Object.entries(offlineTopics)){
  for(const image of topic.images||[]){
   assert.ok(image.alt&&image.caption&&image.width>0&&image.height>0);
   const asset=require("node:fs").readFileSync(require("node:path").join(__dirname,"docs/help/images",image.file));
   assert.equal(image.src,"data:image/webp;base64,"+asset.toString("base64"),key);
   delete image.src;
  }
 }
 assert.deepEqual(offlineTopics,topics);
});

test("Sprachwahl und Teilen bewahren Ansicht und Zustand",()=>{
 const language=require("./i18n.js");
 const {makeShareURL,readShare}=require("./app.js");
 const href="https://example.test/zeit4m3/?hilfe=1#timer";
 assert.equal(language.url(href,"en").href,"https://example.test/zeit4m3/?hilfe=1&lang=en#timer");
 const values=[180,120000,75,false];
 const shared=makeShareURL(language.url(href,"en"),"timer",values);
 assert.equal(new URL(shared).search,"?lang=en");
 assert.deepEqual(readShare(shared,"timer"),values);
 assert.deepEqual(readShare(language.url(shared,"de").href,"timer"),values);
 assert.equal(new URL(language.url(shared,"de")).search,"");
});
test("Englische Hilfe deckt alle englischen Ansichten ab und ist offline eingebettet",()=>{
 const de=require("./docs/help/topics.json"),en=require("./docs/help/topics.en.json");
 assert.deepEqual(Object.keys(en),Object.keys(de).filter(id=>id!=="ferien"));
 assert.match(en.kalender.intro,/German public holidays/);
 assert.doesNotMatch(en.kalender.intro,/school holidays/i);
 for(const [id,topic] of Object.entries(en)){
  assert.ok(topic.title&&topic.intro&&topic.steps.length>=3&&topic.note,id);
 }
 const html=require("./scripts/build-offline.js").buildOffline();
 assert.match(html,/id="offline-help-data-en"/);
 assert.match(html,/id="lang-en"[^>]+lang="en"/);
 assert.doesNotMatch(html,/<script[^>]+src=|<link rel="stylesheet"/);
});


test("Alle Zeit4M3-Pop-ups verwenden denselben zugänglichen Dialogkopf und getrennten Scrollkörper",()=>{
 const html=require("node:fs").readFileSync(require("node:path").join(__dirname,"index.html"),"utf8");
 const modals=[...html.matchAll(/<dialog\b[^>]*id="([^"]+)"[^>]*>[\s\S]*?<\/dialog>/g)];
 assert.deepEqual(modals.map(m=>m[1]),["help-dialog","theme-dialog","share-dialog","stop-clear-dialog","offline-dialog"]);
 for(const [markup,id] of modals){
  assert.match(markup,/<div class="dialog-head(?: help-head)?"><h2 id="[^"]+">[^<]+<\/h2><form method="dialog"><button[^>]+class="dialog-close(?: help-close)?"[^>]+aria-label="Schließen"[^>]+autofocus>×<\/button><\/form><\/div><div class="dialog-body(?: help-body)?"[^>]+tabindex="0">/,id);
  assert.equal((markup.match(/\bautofocus\b/g)||[]).length,1,id);
 }
});


test("Englische Ferien-Direktlinks öffnen stattdessen den Kalender; deutsche Links bleiben vollständig",()=>{
 const {calendarRouteForLocale,makeShareURL}=require("./app.js");
 const href=makeShareURL("https://example.test/zeit4m3/","ferien",[2026,"NW"]);
 const hash=new URL(href).hash;
 assert.match(hash,/#ferien\?s=/);
 assert.equal(calendarRouteForLocale(hash,false),"#kalender");
 assert.equal(calendarRouteForLocale("#ferien",false),"#kalender");
 assert.equal(calendarRouteForLocale(hash,true),hash);
 assert.equal(calendarRouteForLocale("#timer?s=abc",false),"#timer?s=abc");
 const html=require("./scripts/build-offline.js").buildOffline();
 const get=id=>JSON.parse(html.match(new RegExp('<script type="application/json" id="'+id+'">(.*?)<\\/script>',"s"))[1]);
 assert.equal(get("offline-help-data-en").ferien,undefined);
 assert.ok(get("offline-help-data").ferien);
 assert.ok(get("offline-feriendaten")["2026"].states.NW.events.length);
});
