// probe t1 t2 …  |  voll start ende schritt fps sub ordner
const { chromium } = require('playwright');const fs=require('fs');const V=__dirname,[m,...a]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('FEHLER',e.message));await p.goto('file://'+V+'/film.html');await p.evaluate(()=>bereit());
if(m==='probe'){console.log(JSON.stringify(await p.evaluate(()=>info)));fs.rmSync(V+'/p',{recursive:true,force:true});fs.mkdirSync(V+'/p');let i=0;for(const t of a){await p.evaluate(t=>seek(t),+t);await p.screenshot({path:`${V}/p/${String(i++).padStart(3,'0')}.jpg`,type:'jpeg',quality:85})}}
else{const[s,e,st,fps,sub]=a.slice(0,5).map(Number),d=`${V}/${a[5]}`;fs.mkdirSync(d,{recursive:true});for(let n=s;n<e;n+=st){for(let j=0;j<sub;j++){const t=(n+(sub>1?((j-(sub-1)/2)/sub)*.6:0))/fps;await p.evaluate(t=>new Promise(r=>{seek(Math.max(0,t));requestAnimationFrame(()=>r())}),t);await p.screenshot({path:`${d}/${String(n*sub+j).padStart(5,'0')}.jpg`,type:'jpeg',quality:93})}}}
await b.close()})();
