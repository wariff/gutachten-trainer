// node rendern.cjs NAME [probe s s ...]
const {chromium}=require('playwright'),fs=require('fs'),{execFileSync:ex}=require('child_process'),F=30,n=process.argv[2],o=__dirname+'/fertig/'+n+'/';
(async()=>{const b=await chromium.launch(),neu=async()=>{const s=await b.newPage({viewport:{width:1080,height:1920}});s.on('pageerror',e=>{console.error(e);process.exit(1)});await s.goto('file://'+__dirname+'/film.html?'+n);await s.waitForFunction('window.fertig');return s};
const s0=await neu(),D=await s0.evaluate('DAUER');await s0.close();
const pr=process.argv[3]=='probe',z=pr?process.argv.slice(4).map(Number):Array.from({length:Math.round(D*F)},(_,i)=>i/F),d=o+(pr?'probe/':'bilder/');fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});let i=0;
await Promise.all([0,1,2].map(async()=>{const s=await neu();while(i<z.length){const k=i++;await s.evaluate(t=>bild(t),z[k]);await s.screenshot({path:d+String(k).padStart(4,0)+'.jpg',type:'jpeg',quality:93})}}));await b.close();
if(pr)ex('ffmpeg',['-y','-loglevel','error','-i',d+'%04d.jpg','-vf','scale=400:-1,tile=5x'+Math.ceil(z.length/5),'-frames:v','1',o+'blatt.jpg']);
else ex('ffmpeg',['-y','-loglevel','error','-framerate',F,'-i',d+'%04d.jpg','-i',o+'ton.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','17','-preset','veryfast','-c:a','aac','-b:a','224k','-shortest','-movflags','+faststart',o+n+'.mp4'])})();
