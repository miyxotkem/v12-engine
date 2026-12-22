// End-to-end check with real mouse input. Needs Chrome and playwright-core.
// usage: node tools/test.mjs [parts|controls] [comma-separated part ids]
import {chromium} from 'playwright-core';
import http from 'http';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const root=process.env.APP||path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),mode=process.argv[2]||'parts',scripts=JSON.parse(fs.readFileSync(path.join(root,'tools/scripts.json'),'utf8'));
const text=id=>typeof scripts[id]==='string'?scripts[id]:scripts[id].text;
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!fs.existsSync(f)){console.log('404',q.url);r.writeHead(404);return r.end()}
  const d=fs.readFileSync(f),t={'.html':'text/html','.mp3':'audio/mpeg'}[path.extname(f)]||'application/octet-stream',m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||''),a=m?+m[1]:0,b=m&&m[2]?+m[2]:d.length-1;
  r.writeHead(m?206:200,{'content-type':t,'accept-ranges':'bytes','content-length':b-a+1,...(m&&{'content-range':`bytes ${a}-${b}/${d.length}`})});r.end(d.subarray(a,b+1))}).listen(0);
const br=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--mute-audio']});
const pg=await br.newPage({viewport:{width:1600,height:900}});let bad=0;
const T0=Date.now(),ok=(c,m)=>{console.log(((Date.now()-T0)/1000).toFixed(0).padStart(3)+'s',c?'  ok  ':'  FAIL',m);if(!c)bad++};
pg.on('pageerror',e=>ok(false,'page error '+e.message));pg.on('crash',()=>{ok(false,'page crashed');process.exit(1)});
// web fonts may fail to load on a bad connection: the page falls back to the system font
pg.on('requestfailed',q=>/fonts\.g/.test(q.url())?console.log('  note font not loaded'):q.failure()?.errorText!=='net::ERR_ABORTED'&&ok(false,'request '+q.url()+' '+q.failure()?.errorText));pg.on('console',m=>m.type()==='error'&&!/fonts\.g/.test(m.location().url)&&ok(false,'console '+m.text()));
await pg.goto(`http://localhost:${srv.address().port}/`);await pg.waitForFunction(()=>window.__v12&&document.getElementById('load').classList.contains('gone'),null,{timeout:60000});
const ev=(f,a)=>pg.evaluate(f,a),wait=ms=>pg.waitForTimeout(ms);
const st=()=>ev(()=>{const v=__v12.voice,q=s=>document.querySelector(s);return{focus:__v12.S.focus,talk:__v12.S.talk,explode:__v12.S.explode,t:v.currentTime,paused:v.paused,ended:v.ended,muted:v.muted,src:v.src.split('/').pop(),title:q('#title').textContent,script:q('#script').textContent,now:q('#script .now')?.textContent,due:(w=>{if(!w)return[];const i=w.t.findLastIndex(k=>k[0]<=v.currentTime);return[i-1,i].map(k=>w.text.split(' ')[k])})(__v12.N[__v12.S.talk]),panel:!q('#panel').hidden,back:!q('#back').hidden,play:q('#play').textContent.trim(),mute:q('#mute').textContent.trim(),ring:q('#play').matches(':focus-visible'),dist:__v12.camera.position.distanceTo(__v12.controls.target),az:__v12.controls.getAzimuthalAngle(),bar:q('#bar i').style.transform}});
const click=async sel=>{const b=await pg.locator(sel).boundingBox();await pg.mouse.click(b.x+b.width/2,b.y+b.height/2)};
// how yellow (red minus blue) some points of the picture are, over one wave. flow: how much each point changes. pulse: how much they change
// together, 1 when the whole part blinks at once and near 0 when the light only moves along it. Measured again if the page lowered its own picture quality meanwhile, as it does on a slow computer
const quality=()=>ev(()=>__v12.renderer.getPixelRatio()+' '+__v12.ao.enabled);
const glow=async(pts,ms=1400)=>{let q,g;do{q=await quality();g=await ev(([pts,ms])=>new Promise(done=>{const gl=document.getElementById('gl'),k=gl.width/innerWidth,c=new OffscreenCanvas(pts.length,1).getContext('2d',{willReadFrequently:true}),rows=[],t0=performance.now();
  requestAnimationFrame(function f(){pts.forEach(([x,y],i)=>c.drawImage(gl,(x-2)*k,(y-2)*k,4*k,4*k,i,0,1,1));const d=c.getImageData(0,0,pts.length,1).data;rows.push(pts.map((_,i)=>d[i*4]-d[i*4+2]));
    if(performance.now()-t0<ms)return requestAnimationFrame(f);
    const range=a=>Math.max(...a)-Math.min(...a),avg=a=>a.reduce((x,y)=>x+y)/a.length,flow=avg(pts.map((_,i)=>range(rows.map(r=>r[i]))));done({flow,pulse:range(rows.map(avg))/flow})})}),[pts,ms])}while(q!==await quality());return g};
await pg.waitForFunction(()=>__v12.S.explode===1,null,{timeout:20000});ok(true,'opens assembled, then explodes by itself');await wait(900);
if(mode==='parts'){
  // one scan of the exploded view: for each part, the clickable point furthest inside its visible area
  await ev(()=>{__v12.controls.autoRotate=false});await wait(1500);
  const spots=await ev(()=>{const G=20,at={},out={};for(let y=20;y<880;y+=G)for(let x=260;x<1580;x+=G){const p=document.elementFromPoint(x,y)?.id==='gl'&&__v12.pick(x,y);if(p)at[x+','+y]=p.id}
    for(const k in at){const [x,y]=k.split(',').map(Number),id=at[k];let c=0;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)c+=at[(x+i*G)+','+(y+j*G)]===id;const o=out[id]??={n:0,s:-1,all:[]};o.n++;o.all.push([x,y]);if(c>o.s){o.s=c;o.best=[x,y]}}return out});await wait(800);
  const few=(a,n)=>a.filter((_,i)=>i%Math.ceil(a.length/n)===0),rest=id=>few(Object.keys(spots).filter(i=>i!==id).flatMap(i=>spots[i].all),40);let last;
  for(const id of (process.argv[3]||Object.keys(scripts).filter(i=>i!=='overview').join()).split(',')){
    const p=spots[id]||{};
    if(!p.best){ok(false,`${id}: not reachable in the exploded view`);continue}
    await pg.mouse.move(p.best[0]-2,p.best[1]);await pg.mouse.move(...p.best);await wait(500);last=few(p.all,30);const g=await glow(last),still=await glow(rest(id),400);
    ok(g.flow>25&&g.pulse<.93&&still.flow<4,`${id}: the glow flows along it (each point changes by ${g.flow.toFixed()}, all together ${(g.pulse*100).toFixed()}%), other parts stay as they are (${still.flow.toFixed(1)})`);
    const tip=await ev(()=>[document.querySelector('#tip').textContent,+getComputedStyle(document.querySelector('#tip')).opacity>.3]);
    await pg.mouse.click(...p.best);await wait(2600);const a=await st(),name=await ev(id=>__v12.byId[id].name,id);
    const why=Object.entries({part:a.focus===id,title:a.title===name,audio:a.src===id+'.mp3',script:a.script===text(id),playing:a.t>1&&!a.paused,['highlight, due '+a.due]:a.due.includes(a.now),label:tip[0]===name&&tip[1],ring:!a.ring}).filter(e=>!e[1]).map(e=>e[0]);
    ok(!why.length,`${id}: ${p.n} grid points, click opens "${a.title}", plays ${a.src} (${a.t.toFixed(1)}s, "${a.now}")${why.length?' WRONG: '+why:''}`);
    await click('#back');await wait(1900);const b=await st();ok(!b.focus&&!b.panel&&!b.back&&b.paused&&b.explode===1,`${id}: Back returns to the exploded engine`);
  }
  await pg.mouse.move(1500,860);await wait(900);const g=await glow(last);ok(g.flow<4,`the glow stops when the pointer leaves (${g.flow.toFixed(1)})`);
}else{
  await click('#p-crank');await wait(2500);let a=await st();ok(a.focus==='crank'&&a.t>1,'list button opens Crankshaft and plays');
  await click('#play');await wait(150);a=await st();await wait(700);let b=await st();ok(b.paused&&b.t===a.t&&b.play==='Play','Pause holds the voice, button now says Play');
  const d=await ev(async()=>{const g=()=>__v12.byId.crank.movers.length+__v12.parts.map(p=>p.root.children.map(c=>c.rotation.x)).join();const x=g();await new Promise(r=>setTimeout(r,1500));const y=g();await new Promise(r=>setTimeout(r,400));return [x===y,y===g()]});ok(d[1],'the part stops moving with the voice');
  await click('#play');await wait(800);a=await st();ok(!a.paused&&a.t>b.t&&a.play==='Pause','Play resumes from the same place');
  await click('#mute');await wait(100);a=await st();ok(a.muted&&a.mute==='Unmute'&&!a.paused,'Mute silences, highlighting continues');await click('#mute');await wait(100);ok(!(await st()).muted,'Unmute');
  await click('#replay');await wait(400);a=await st();ok(a.t<1.2&&!a.paused,`Replay restarts (${a.t.toFixed(2)}s)`);
  const az=a.az,D=a.dist;await wait(1200);await pg.mouse.move(500,450);await pg.mouse.down();await pg.mouse.move(760,430,{steps:12});await pg.mouse.up();await wait(400);a=await st();ok(Math.abs(a.az-az)>.2&&a.focus==='crank','drag rotates the part in focus');
  await pg.mouse.wheel(0,-600);await wait(700);b=await st();ok(b.dist<a.dist-.3,`wheel zooms (${a.dist.toFixed(1)} to ${b.dist.toFixed(1)})`);
  await ev(()=>{__v12.voice.currentTime=__v12.voice.duration-.6});await wait(1600);a=await st();ok(a.ended&&!a.now&&a.bar==='scaleX(1)'&&a.play==='Play','at the end every word is read and the bar is full');
  await click('#play');await wait(500);a=await st();ok(!a.paused&&a.t<1.5,'Play after the end starts again');
  await pg.keyboard.press('Escape');await wait(1700);a=await st();ok(!a.panel&&!a.focus,'Escape goes back');
  const s=await pg.locator('#explode').boundingBox(),y=s.y+s.height/2;const drag=async(f,t)=>{await pg.mouse.move(s.x+12+(s.width-24)*f,y);await pg.mouse.down();await pg.mouse.move(s.x+12+(s.width-24)*t,y,{steps:15});await pg.mouse.up();await wait(700);return(await st()).explode};
  let e=await drag(1,.5);ok(e>.4&&e<.6,`slider half way (${e})`);e=await drag(e,0);ok(e===0,'slider reassembles');
  const home=await ev(()=>Math.max(...__v12.parts.flatMap(p=>p.movers.map(m=>m.g.position.length()))));ok(home<.001,'every part is back in place');e=await drag(0,1);ok(e===1,'slider explodes');
  a=await st();await pg.mouse.move(800,300);await pg.mouse.down();await pg.mouse.move(1000,300,{steps:10});await pg.mouse.up();await wait(300);b=await st();ok(Math.abs(b.az-a.az)>.2&&!b.focus,'dragging the engine rotates it and does not open a part');
  await click('#introBtn');await wait(5600);a=await st();ok(a.talk==='overview'&&a.src==='overview.mp3'&&a.script===text('overview')&&a.explode===0,'Introduction plays and reassembles');
  await ev(()=>{__v12.voice.currentTime=__v12.N.overview.cue-1});await wait(300);a=await st();await wait(3000);b=await st();ok(a.explode===0&&b.explode>.2,'it explodes on the word "Let\'s"');
  await wait(3500);await click('#back');await wait(600);a=await st();ok(!a.panel&&!a.talk&&a.paused,'Back leaves the Introduction');
}
console.log(bad?`${bad} FAILED`:'all passed');await br.close();srv.close();process.exit(bad?1:0);
