"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const escapeRaw=(src,tag)=>src.replace(new RegExp("</"+tag,"gi"),m=>"<\\/"+m.slice(2));
function replaceOnce(html,pattern,replacement){
 const matches=html.match(pattern);
 if(!matches)throw Error("Fehlender Baustein: "+pattern);
 return html.replace(pattern,()=>replacement);
}
function buildOffline(){
 let html=read("index.html").replace('<html lang="de">','<html lang="de" data-offline>');
 html=replaceOnce(html,/<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">/,"<style>\n"+escapeRaw(read("style.css"),"style")+"\n</style>");
 html=replaceOnce(html,/<script defer src="calendar-sky\.js(?:\?[^"]*)?"><\/script>/,"");
 html=replaceOnce(html,/<script defer src="app\.js(?:\?[^"]*)?"><\/script>/,"");
 const data=(id,file)=>'<script type="application/json" id="'+id+'">'+read(file).replace(/</g,"\\u003c")+"</script>";
 const code=file=>"<script>\n"+escapeRaw(read(file),"script")+"\n</script>";
 const bundle=[data("offline-feriendaten","ferien-archiv.json"),data("offline-map-data","world-time-zones.json"),data("offline-help-data","help.json"),code("vendor/astronomy.browser.min.js"),code("calendar-sky.js"),code("app.js")].join("\n");
 return replaceOnce(html,/<\/body>/,bundle+"\n</body>");
}
if(require.main===module){
 const target=process.argv[2]||"public/Zeit4M3-offline.html";
 fs.mkdirSync(path.dirname(target),{recursive:true});
 fs.writeFileSync(target,buildOffline());
}
module.exports={buildOffline};
