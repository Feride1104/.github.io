const {chromium}=require('playwright');const {spawn}=require('child_process');
(async()=>{const [base,out,only]=process.argv.slice(2);const fps=30;
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+__dirname+'/overlay.html');await p.evaluate(()=>document.fonts.ready);
const D=await p.evaluate(()=>window.DURATION);
if(only){for(const s of only.split(',')){await p.evaluate(t=>window.render(t),+s);await p.screenshot({path:`ov_${s}.png`,omitBackground:true});}await b.close();return}
const ff=spawn('ffmpeg',['-y','-loglevel','error','-i',base,'-f','image2pipe','-framerate',String(fps),'-c:v','png','-i','-','-filter_complex','[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]','-map','[v]','-c:v','libx264','-crf','17','-preset','medium','-movflags','+faststart','-r','30',out],{stdio:['pipe','inherit','inherit']});
const N=Math.round(D*fps);
for(let i=0;i<N;i++){await p.evaluate(t=>window.render(t),i/fps);const buf=await p.screenshot({omitBackground:true});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done',N)})();
