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
