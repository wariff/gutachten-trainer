// node rendern.cjs NAME               baut fertig/NAME.mp4 aus Bildern und fertig/NAME.wav
// node rendern.cjs NAME probe s s …   Einzelbilder nach fertig/probe/
const {chromium}=require('playwright'),fs=require('fs'),{spawn,execFileSync:ex}=require('child_process');
(async()=>{const n=process.argv[2],P=JSON.parse(fs.readFileSync(__dirname+'/plan.json'))[n],F=30,o=__dirname+'/fertig/';
const D=+(+ex('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',__dirname+`/stimme/${n}.mp3`])+P.pausen.reduce((s,a)=>s+a[1],0)+P.ende).toFixed(2);
const b=await chromium.launch({args:['--allow-file-access-from-files']}),s=await b.newPage({viewport:{width:1080,height:1920}});s.on('pageerror',e=>{console.error(e);process.exit(1)});await s.goto('file://'+__dirname+'/film.html#'+n);await s.evaluate(([p,d])=>start(p,d),[P,D]);
const bild=async t=>Buffer.from((await s.evaluate(t=>bild(t),t)).split(',')[1],'base64');
if(process.argv[3]=='probe'){fs.mkdirSync(o+'probe',{recursive:true});const z=process.argv.length>4?process.argv.slice(4).map(Number):Array.from({length:16},(_,i)=>D*(i+.5)/16);for(let i=0;i<z.length;i++)fs.writeFileSync(o+`probe/${n}_${String(i).padStart(2,0)}.jpg`,await bild(z[i]));console.log(n,D,z.map(x=>x.toFixed(1)).join(' '))}
else{const f=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r',F,'-i','-','-i',o+n+'.wav','-af','loudnorm=I=-14:TP=-2:LRA=11,aresample=48000,alimiter=limit=0.82:level=false','-ar','48000','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','18','-preset','veryfast','-threads','1','-c:a','aac','-b:a','224k','-shortest','-movflags','+faststart',o+n+'.mp4'],{stdio:['pipe','inherit','inherit']});
for(let k=0;k<D*F;k++)if(!f.stdin.write(await bild(k/F)))await new Promise(r=>f.stdin.once('drain',r));f.stdin.end();const r=await new Promise(r=>f.on('close',r));console.log(n,D,'s, Fehlercode',r)}
await b.close()})();
