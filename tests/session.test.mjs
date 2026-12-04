import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {makeServer} from '../server.mjs';
import {createState,act,pupilView,demoRoster,summary} from '../public/core.js';
const setup=()=>{const s=createState(demoRoster());act(s,'start',{session:'test'});return s;};
test('22 leerlingen: 15 goed, 5 fout, 2 wachten; namen en herberekening',()=>{
 const s=setup();for(const p of s.roster)act(s,'claim',{id:p.id},'device-'+p.id);
 act(s,'round',{type:'blocks',count:20});act(s,'key',{key:6});
 for(let i=1;i<=20;i++)act(s,'answer',{round:s.round.id,value:i<=15?6:5},'device-'+i);
 let m=summary(s);assert.equal(m.present.length,22);assert.equal(m.received.length,20);assert.equal(m.good.length,15);assert.deepEqual(m.waiting.map(p=>p.name),['Yara','Zef']);assert.deepEqual(m.good.map(p=>p.name),demoRoster().slice(0,15).map(p=>p.name));
 act(s,'key',{key:5});m=summary(s);assert.equal(m.good.length,5);assert.deepEqual(m.good.map(p=>p.name),['Pim','Quinn','Roos','Sem','Tess']);
});
test('naamclaim, dubbel antwoord, herladen, oude ronde en nieuwe sleutel',()=>{
 const s=setup();act(s,'claim',{id:'1'},'a');assert.throws(()=>act(s,'claim',{id:'1'},'b'),/al gekozen/);act(s,'claim',{id:'2'},'b');act(s,'round',{type:'choice',count:3,shuffle:true});
 act(s,'answer',{round:1,value:2},'a');act(s,'answer',{round:1,value:1},'a');assert.equal(s.answers['1'].value,2);assert.equal(pupilView(s,'a').sent,true);assert.equal(pupilView(s,'a').me,'1');assert.equal(pupilView(s,'a').round.key,undefined);
 act(s,'key',{key:2});act(s,'round',{...s.round});assert.equal(s.round.key,null);assert.equal(pupilView(s,'a').me,'1');assert.equal(pupilView(s,'a').sent,false);assert.throws(()=>act(s,'answer',{round:1,value:2},'a'),/volgende vraag/);assert.equal(Object.keys(s.answers).length,0);
 act(s,'release',{id:'1'});act(s,'claim',{id:'1'},'c');assert.equal(pupilView(s,'a').me,null);
});
test('nul is een ingezonden antwoord; tekeningen hebben afzonderlijke beoordelingen',()=>{
 const s=setup();act(s,'claim',{id:'1'},'a');act(s,'round',{type:'blocks',count:20});act(s,'answer',{round:1,value:0},'a');assert.equal(summary(s).received.length,1);act(s,'key',{key:0});assert.equal(summary(s).good.length,1);
 act(s,'round',{type:'draw',count:20});const png='data:image/png;base64,aGVsbG8=';act(s,'answer',{round:2,value:png},'a');assert.equal(s.answers['1'].value,png);assert.equal(s.answers['1'].grade,'pending');act(s,'grade',{id:'1',grade:'unclear'});assert.equal(s.answers['1'].grade,'unclear');assert.equal(summary(s).good.length,0);act(s,'grade',{id:'1',grade:'good'});assert.equal(summary(s).good.length,1);
 act(s,'end');assert.deepEqual(s.answers,{});assert.deepEqual(s.claims,{});assert.equal(s.round,null);
});
test('echte HTTP-server: twee iPads, autorisatie, gelijktijdige claim, privacy en wissen',async t=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'kring-test-'));const a=await makeServer({dataDir:dir,port:0});await a.listen();t.after(async()=>{await new Promise(resolve=>a.server.close(resolve));await rm(dir,{recursive:true,force:true});});
 const base=`http://127.0.0.1:${a.server.address().port}`;
 const login=await fetch(base+'/login?key='+a.secret,{redirect:'manual'});const cookie=login.headers.get('set-cookie').split(';')[0];
 const req=async(role,action,payload={},device='device-12345678901234567890',cookieValue=cookie)=>{const response=await fetch(base+'/api/'+role,{method:action?'POST':'GET',headers:{Origin:base,'Content-Type':'application/json','Cookie':cookieValue,'X-Session':a.state.session||'ended','X-Device':device},...(action?{body:JSON.stringify({action,payload})}:{})});return {status:response.status,body:await response.json()};};
 assert.equal((await req('teacher',null,{},'', '')).status,403);
 assert.equal((await fetch(base+'/api/teacher/icons')).status,403);
 const first=await fetch(base+'/api/teacher',{headers:{Cookie:cookie}});const tag=first.headers.get('ETag');assert.ok(tag);await first.json();const unchanged=await fetch(base+'/api/teacher',{headers:{Cookie:cookie,'If-None-Match':tag}});assert.equal(unchanged.status,304);
 await req('teacher','roster',{roster:demoRoster()});await req('teacher','start');const p1='ipad-111111111111111111111111',p2='ipad-222222222222222222222222';
 const claims=await Promise.all([req('pupil','claim',{id:'1'},p1),req('pupil','claim',{id:'1'},p2)]);assert.deepEqual(claims.map(x=>x.status).sort(),[200,400]);const winner=claims[0].status===200?p1:p2,other=winner===p1?p2:p1;
 await req('pupil','claim',{id:'2'},other);await req('teacher','round',{type:'blocks',count:20});await req('teacher','key',{key:6});
 await Promise.all([req('pupil','answer',{round:1,value:6},winner),req('pupil','answer',{round:1,value:5},other)]);
 const tv=(await req('teacher')).body;assert.equal(tv.answers['1'].value,6);assert.equal(tv.answers['2'].value,5);
 const pv=(await req('pupil',null,{},winner)).body;assert.equal(pv.answers,undefined);assert.equal(pv.claims,undefined);assert.equal(pv.round.key,undefined);assert.equal(pv.sent,true);
 assert.equal((await req('pupil','key',{key:5},winner)).status,403);
 await req('teacher','round',{type:'blocks',count:20});assert.equal((await req('pupil','answer',{round:1,value:6},winner)).status,400);assert.equal((await req('pupil',null,{},winner)).body.me,'1');
 await req('pupil','answer',{round:2,value:0},winner);await req('teacher','end');assert.deepEqual(a.state.answers,{});assert.equal((await req('pupil',null,{},winner)).status,410);
 await req('teacher','start');await req('pupil','claim',{id:'1'},winner);await req('teacher','round',{type:'photo',cameraEnabled:true,count:20});const photo='data:image/jpeg;base64,/9j/4AAQSkZJRg==';await req('pupil','answer',{round:a.state.round.id,value:photo},winner);assert.equal((await req('teacher')).body.answers['1'].value,photo);await req('teacher','end');assert.deepEqual(a.state.answers,{});
 const disk=JSON.parse(await readFile(path.join(dir,'klas.json'),'utf8'));assert.equal(disk.length,22);assert.equal(JSON.stringify(disk).includes('answers'),false);
 const page=await fetch(base+'/app.html');assert.equal(page.status,200);assert.ok((await page.text()).includes('vendor/qrcode.js'));
 const js=await (await fetch(base+'/app.js')).text();assert.equal(/fetch\(['"`]https?:/.test(js),false);
});
test('foto wordt exact bij leerling opgeslagen, handmatig beoordeeld en gewist',()=>{
 const s=setup();act(s,'claim',{id:'1'},'camera-a');act(s,'claim',{id:'2'},'camera-b');act(s,'round',{type:'photo',cameraEnabled:true,count:20});
 const photo='data:image/jpeg;base64,/9j/4AAQSkZJRg==';act(s,'answer',{round:s.round.id,value:photo},'camera-a');assert.equal(s.answers['1'].value,photo);assert.equal(s.answers['1'].grade,'pending');assert.equal(s.answers['2'],undefined);assert.equal(pupilView(s,'camera-b').answers,undefined);
 act(s,'grade',{id:'1',grade:'good'});assert.equal(summary(s).good.length,1);assert.equal(summary(s).waiting.length,1);
 act(s,'release',{id:'1'});assert.equal(s.answers['1'],undefined);
 act(s,'claim',{id:'1'},'camera-b-new');act(s,'answer',{round:s.round.id,value:photo},'camera-b-new');act(s,'end');assert.deepEqual(s.answers,{});
});
test('publieke pagina’s hebben lokale scripts en styles; offline QR-generator is gebundeld',async()=>{
 const {runInNewContext}=await import('node:vm');const sandbox={};runInNewContext(await readFile(new URL('../public/vendor/qrcode.js',import.meta.url),'utf8'),sandbox);const qr=sandbox.qrcode(0,'M');qr.addData('http://192.168.1.10:3210/app.html?role=pupil&session=test');qr.make();assert.ok(qr.getModuleCount()>20);assert.match(qr.createSvgTag(),/<svg/);
 for(const file of ['index.html','app.html','handleiding.html']){const html=await readFile(new URL('../public/'+file,import.meta.url),'utf8');assert.doesNotMatch(html,/<script[^>]+src=["']https?:/);assert.doesNotMatch(html,/<link[^>]+href=["']https?:/);assert.doesNotMatch(html,/(?:src|href)=["']\/(?!\/)/);}
 const js=await readFile(new URL('../public/app.js',import.meta.url),'utf8');assert.doesNotMatch(js,/fetch\(['"`]https?:/);assert.match(js,/capture="environment"/);
});

test('legacy local server expires without requests, clears memory and keeps roster file',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'cvb-expiry-'));const app=await makeServer({dataDir:dir,port:0,lessonLifetimeMs:80});await app.listen();
 try{app.state.roster=demoRoster();act(app.state,'start',{session:'local-test'});app.state.expiresAt=Date.now()+80;act(app.state,'claim',{id:'1'},'dev');act(app.state,'round',{type:'draw',count:20});act(app.state,'draft',{round:1,value:'data:image/png;base64,AAAA',seq:1},'dev');await new Promise(r=>setTimeout(r,200));assert.equal(app.state.session,null);assert.deepEqual(app.state.drafts,{});assert.equal(app.state.roster.length,22);}finally{await new Promise(r=>app.server.close(r));await rm(dir,{recursive:true,force:true});}
});