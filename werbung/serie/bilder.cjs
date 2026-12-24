// node bilder.cjs probe N t1 t2 …  |  node bilder.cjs voll N start schritt ordner (60 Bilder/s)
const { chromium } = require('playwright');const fs=require('fs'),http=require('http'),path=require('path');const V=__dirname,[m,n,...a]=process.argv.slice(2);
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(V,path.normalize(decodeURIComponent(q.url.split('?')[0])));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('.html')?'text/html':'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');await new Promise(r=>s.once('listening',r));
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>{console.log('FEHLER',e.message);process.exitCode=1});await p.goto(`http://127.0.0.1:${s.address().port}/serie.html?n=${n}`);await p.evaluate(()=>bereit());const D=await p.evaluate(()=>info.D);
const bild=async(t,f)=>{await p.evaluate(t=>new Promise(r=>{seek(t);requestAnimationFrame(()=>r())}),t);await p.screenshot({path:f,type:'jpeg',quality:93})};
if(m==='probe'){fs.mkdirSync(V+'/p',{recursive:true});for(const t of a.length?a:[...Array(12)].map((_,i)=>(i+.0)*D/12))await bild(+t,`${V}/p/${n}_${(+t).toFixed(2).padStart(5,'0')}.jpg`)}
else{fs.mkdirSync(a[2],{recursive:true});for(let i=+a[0];i<D*60;i+=+a[1])await bild(i/60,`${a[2]}/${String(i).padStart(5,'0')}.jpg`)}
await b.close();s.close()})();
