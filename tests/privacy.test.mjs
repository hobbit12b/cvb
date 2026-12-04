import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {cleanupExpired,cleanupReady} from '../worker/lifecycle.js';
import {harness,database,epoch,seedAccount,digest} from './support/db.mjs';
import {remainingMs,expiryWarning,clearLessonStorage,endedMarkup} from '../public/privacy.js';
const image='data:image/png;base64,AAAA';
async function start(h){assert.equal((await h.call('teacher','start')).status,200);return (await h.call('teacher')).data;}
async function count(DB,table,session){return (await DB.prepare(`SELECT count(*) n FROM ${table} WHERE ${table==='sessions'?'id':'session'}=?`).bind(session).first()).n;}
test('expiry is fixed at two hours; only owner can extend; old QR immediately blocked',async()=>{
 const h=await harness();try{const s=await start(h),id=s.roster[0].id;assert.notEqual(id,'1');assert.ok(s.expiresAt-Date.now()<=7200000&&s.expiresAt-Date.now()>7190000);
 await h.call('pupil','claim',{id});await h.call('teacher','round',{type:'draw',count:20});await h.call('pupil','draft',{round:1,value:image,seq:1});
 assert.equal((await h.call('teacher')).data.expiresAt,s.expiresAt);
 assert.equal((await h.call('pupil','extend',{minutes:60})).status,403);
 assert.equal((await h.call('teacher','extend',{minutes:30})).status,200);assert.equal((await h.call('teacher')).data.expiresAt,s.expiresAt+1800000);
 await h.DB.prepare('UPDATE sessions SET expires=? WHERE id=?').bind(Date.now()-1,h.session).run();
 assert.equal((await h.call('pupil','answer',{round:1,value:image})).status,410);assert.equal((await h.call('pupil')).status,410);assert.equal((await h.call('teacher','extend',{minutes:30})).status,410);
 }finally{await h.close();}
});
test('scheduled deletion without requests, restart, retry and isolation verifies SQL contents',async()=>{
 const h=await harness();try{const s=await start(h);await h.call('pupil','claim',{id:s.roster[0].id});await h.call('teacher','round',{type:'draw',count:20});await h.call('pupil','draft',{round:1,value:image,seq:1});await h.call('teacher','present',{id:s.roster[0].id,round:1});
 const active='other-active-lesson';await h.DB.prepare('INSERT INTO sessions(id,owner,state,expires,lifecycle_epoch) VALUES(?,?,?,?,?)').bind(active,'other-owner','{}',Date.now()+7200000,epoch).run();
 await h.DB.prepare('UPDATE sessions SET expires=? WHERE id=?').bind(Date.now()-1,h.session).run();
 const realBatch=h.DB.batch;let calls=0;h.DB.batch=statements=>{if(calls++<2)throw Error('simulated unavailable');return realBatch(statements);};
 // Fresh handler instance, no fetch calls or browser; state is persisted in SQLite.
 const restarted=(await import('../worker/index.js?restart')).default;await restarted.scheduled({},h.env,h.ctx);assert.equal(calls,3);
 for(const table of ['sessions','answers','drafts'])assert.equal(await count(h.DB,table,h.session),0);
 assert.equal(await count(h.DB,'sessions',active),1);assert.equal((await h.DB.prepare('SELECT count(*) n FROM accounts').first()).n,1);
 assert.equal(JSON.parse((await h.DB.prepare('SELECT roster FROM accounts').first()).roster).length,22);await restarted.scheduled({},h.env,h.ctx);
 }finally{await h.close();}
});
test('no traffic can fake a scheduler heartbeat; failure is observable; restore epoch fails closed',async()=>{
 const h=await harness();try{await h.DB.prepare('DELETE FROM privacy_maintenance').run();await cleanupExpired(h.env);assert.equal(await cleanupReady(h.env),false);
 assert.equal((await h.call('teacher','start')).status,503);await worker.scheduled({},h.env,h.ctx);const s=await start(h);
 const realBatch=h.DB.batch;h.DB.batch=()=>{throw Error('down');};await assert.rejects(worker.scheduled({},h.env,h.ctx),/CLEANUP_FAILED/);h.DB.batch=realBatch;
 h.env.LIFECYCLE_EPOCH='test-new-restore-epoch';assert.equal((await h.call('pupil')).status,410);assert.equal(await count(h.DB,'sessions',s.session),1); // inaccessible, NOT claimed deleted
 }finally{await h.close();}
});
test('end removes answers, drafts, history/presentation copies and does not resurrect; class survives',async()=>{
 const h=await harness();try{const s=await start(h);const id=s.roster[0].id;await h.call('pupil','claim',{id});await h.call('teacher','round',{type:'draw',count:20});await h.call('pupil','answer',{round:1,value:image});await h.call('teacher','round',{type:'draw',count:20});await h.call('pupil','draft',{round:2,value:image,seq:1});await h.call('teacher','present',{id,round:2});
 assert.equal((await h.call('teacher','end')).data.deleted,true);assert.equal((await h.call('teacher','end')).data.deleted,true);
 for(const table of ['sessions','answers','drafts'])assert.equal(await count(h.DB,table,s.session),0);
 assert.equal((await h.call('pupil','draft',{round:2,value:image,seq:2})).status,410);assert.equal((await h.call('teacher')).data.roster.length,22);
 const again=await start(h);assert.notEqual(again.roster[0].id,id);assert.equal((await h.call('teacher','end',{}, {session:s.session})).data.deleted,true);assert.equal((await h.call('teacher')).data.session,again.session);
 }finally{await h.close();}
});
test('expiry at commit and a concurrent delete cannot recreate a session or its answers',async()=>{
 const h=await harness();try{const s=await start(h);await h.call('pupil','claim',{id:s.roster[0].id});await h.call('teacher','round',{type:'blocks',count:20});
 const original=h.DB.batch;let intercept=true;h.DB.batch=statements=>{if(intercept&&statements.length>1){intercept=false;h.DB.prepare('UPDATE sessions SET expires=? WHERE id=?').bind(Date.now()-1,s.session).run();}return original(statements);};
 assert.equal((await h.call('pupil','answer',{round:1,value:6})).status,410);assert.equal(await count(h.DB,'answers',s.session),0);
 }finally{await h.close();}
});
test('camera off by default, forged drafts denied, disabling blocks capture uploads',async()=>{
 const h=await harness();try{const s=await start(h);await h.call('pupil','claim',{id:s.roster[0].id});await h.call('teacher','round',{type:'photo',count:20,maxPhotos:5});assert.equal((await h.call('pupil')).data.round.cameraEnabled,false);
 assert.equal((await h.call('pupil','answer',{round:1,value:image})).status,400);await h.call('teacher','camera',{enabled:true});assert.equal((await h.call('pupil','draft',{round:1,value:image,seq:1})).status,400);assert.equal(await count(h.DB,'drafts',h.session),0);
 await h.call('teacher','camera',{enabled:false});assert.equal((await h.call('pupil','answer',{round:1,value:image})).status,400);await h.call('teacher','camera',{enabled:true});assert.equal((await h.call('pupil','answer',{round:1,value:[image]})).status,200);
 await h.call('teacher','end');assert.equal(await count(h.DB,'answers',s.session),0);
 }finally{await h.close();}
});
test('50 pupils and 30 simultaneous submissions preserve identities; cross-account and spoofed headers rejected',async()=>{
 const roster=Array.from({length:50},(_,i)=>({id:String(i),name:'Fictief '+i,icon:'?'})),h=await harness(roster);try{const s=await start(h);
 for(let i=0;i<50;i++)assert.equal((await h.call('pupil','claim',{id:s.roster[i].id},{device:'device-'+String(i).padStart(24,'0')})).status,200);
 await h.call('teacher','round',{type:'blocks',count:20});const began=performance.now();
 const results=await Promise.all(s.roster.slice(0,30).map((p,i)=>h.call('pupil','answer',{round:1,value:i<20?6:5},{device:'device-'+String(i).padStart(24,'0')})));
 assert.ok(results.every(r=>r.status===200),JSON.stringify(results.filter(r=>r.status!==200)));const duration=performance.now()-began;console.log('SIMULATION 30 simultaneous answers, local in-memory SQLite, ms:',Math.round(duration));
 const data=(await h.call('teacher')).data;assert.equal(Object.keys(data.answers).length,30);assert.equal(Object.keys(data.claims).length,50);
 for(let i=0;i<30;i++)assert.equal(data.answers[s.roster[i].id].value,i<20?6:5);
 const other=await seedAccount(h.DB,'other-teacher');assert.equal((await h.call('teacher','end',{}, {headers:{Cookie:other}})).status,200);assert.equal(await count(h.DB,'sessions',s.session),1);
 assert.equal((await h.call('teacher',null,{}, {headers:{Cookie:'','oai-authenticated-user-id':'other-teacher'}})).status,401);
 const pupil=(await h.call('pupil')).data;for(const key of ['answers','drafts','history','claims','presentation'])assert.equal(pupil[key],undefined);
 }finally{await h.close();}
});
test('client warning boundary, scoped storage erasure and non-interactive end illustration',()=>{
 assert.equal(remainingMs(9000,10000),0);assert.equal(expiryWarning(300001),false);assert.equal(expiryWarning(300000),true);assert.equal(expiryWarning(0),false);
 const values=new Map([['kring-device-one','a'],['kring-device-two','b'],['cvb-questions','keep']]);clearLessonStorage({removeItem:k=>values.delete(k)},'one');assert.equal(values.has('kring-device-one'),false);assert.equal(values.get('kring-device-two'),'b');assert.equal(values.get('cvb-questions'),'keep');assert.doesNotMatch(endedMarkup,/<button/);assert.match(endedMarkup,/De les is afgelopen!/);
});

test('account deletion requires password and deletes only its owned active data',async()=>{
 const h=await harness();try{
 const call=async(path,payload,cookie='')=>{const r=await worker.fetch(new Request('https://cvb.example/api/account/'+path,{method:'POST',headers:{Origin:'https://cvb.example','Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(payload)}),h.env,h.ctx);return {status:r.status,data:await r.json(),cookie:(r.headers.get('Set-Cookie')||'').split(';')[0]};};
 const password='Fictieve verwijdertest 123!';const a=await call('register',{email:'delete@example.invalid',password});assert.equal(a.status,201);
 await h.call('teacher','roster',{roster:[{id:'one',name:'Fictief',icon:'?'}]},{headers:{Cookie:a.cookie}});await h.call('teacher','start',{}, {headers:{Cookie:a.cookie}});
 const s=(await h.call('teacher',null,{}, {headers:{Cookie:a.cookie}})).data;
 await h.call('pupil','claim',{id:s.roster[0].id},{session:s.session});await h.call('teacher','round',{type:'draw',count:20},{session:s.session,headers:{Cookie:a.cookie}});await h.call('pupil','answer',{round:1,value:image},{session:s.session});
 assert.equal((await call('delete',{password:'verkeerd wachtwoord'},a.cookie)).status,401);assert.equal(await count(h.DB,'sessions',s.session),1);
 assert.equal((await call('delete',{password},a.cookie)).data.deleted,true);for(const table of ['sessions','answers','drafts'])assert.equal(await count(h.DB,table,s.session),0);
 assert.equal((await h.DB.prepare('SELECT count(*) n FROM accounts WHERE id=?').bind(a.data.id).first()).n,0);assert.equal((await h.DB.prepare('SELECT count(*) n FROM account_sessions WHERE account_id=?').bind(a.data.id).first()).n,0);assert.equal((await h.DB.prepare('SELECT count(*) n FROM accounts').first()).n,1);
 }finally{await h.close();}
});
test('30 simultaneous drawings and photos; two lessons end concurrently without cross-deletion',async()=>{
 const h=await harness();try{const roster=Array.from({length:50},(_,i)=>({id:String(i),name:'Test '+i,icon:'?'}));await h.call('teacher','roster',{roster});const s=await start(h);
 for(let i=0;i<30;i++)await h.call('pupil','claim',{id:s.roster[i].id},{device:'visual-'+String(i).padStart(24,'0')});
 const png='data:image/png;base64,'+'A'.repeat(100000);const results={};
 for(const type of ['numbers','draw','photo']){
  await h.call('teacher','round',{type,count:type==='numbers'?3:20,numbers:[0,5,10],cameraEnabled:true});const round=(await h.call('teacher')).data.round.id;
  const began=performance.now();const submitted=await Promise.all(Array.from({length:30},(_,i)=>h.call('pupil','answer',{round,value:type==='numbers'?i%3:png},{device:'visual-'+String(i).padStart(24,'0')})));assert.ok(submitted.every(r=>r.status===200));results[type]=Math.round(performance.now()-began);assert.equal(Object.keys((await h.call('teacher')).data.answers).length,30);
 }
 console.log('SIMULATION 30 numeric/drawing/photo submissions, 100KB fixtures, SQLite, ms:',JSON.stringify(results));
 const other=await seedAccount(h.DB,'simultaneous-teacher');await h.call('teacher','start',{}, {headers:{Cookie:other}});const second=(await h.call('teacher',null,{}, {headers:{Cookie:other}})).data.session;
 const ended=await Promise.all([h.call('teacher','end',{}, {session:s.session}),h.call('teacher','end',{}, {session:second,headers:{Cookie:other}})]);assert.ok(ended.every(r=>r.data.deleted));assert.equal((await h.DB.prepare('SELECT count(*) n FROM sessions').first()).n,0);assert.equal((await h.DB.prepare('SELECT count(*) n FROM answers').first()).n,0);
 }finally{await h.close();}
});

test('page teardown clears queues, aborts requests and preserves other lessons and saved questions',async()=>{
 const {readFileSync}=await import('node:fs');const vm=await import('node:vm');const code=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');const extracted=code.slice(code.indexOf('function clearActiveLesson('),code.indexOf('function armExpiry('));
 const storage=new Map([['kring-device-session-one','dev'],['kring-device-session-two','other'],['cvb-questions','saved']]);let aborted=0,stopped=0,closed=0;
 const context=vm.createContext({requestGeneration:0,requests:new Set([{abort(){aborted++;}}]),expiryTimer:1,warningTimer:2,expiryDeadline:50,warningFor:4,pending:{value:image},draftQueue:{value:image},drawCleanup:()=>stopped++,last:'private',responseTag:'tag',viewRound:1,filter:null,role:'pupil',session:'session-one',localStorage:{removeItem:k=>storage.delete(k)},sessionStorage:{removeItem(){}},clearLessonStorage,document:{querySelectorAll:()=>[],body:{classList:{remove(){},add(){}}}},state:{session:'session-one'},lessonEnded:false,pollTimer:5,clearTimeout(){},clearInterval(){},app:{innerHTML:'private'},endedMarkup,window:{close(){closed++;}},demo:false});
 vm.runInContext(extracted,context);context.finishPupil();assert.equal(context.pending,null);assert.equal(context.draftQueue,null);assert.equal(context.last,'');assert.equal(context.state.session,null);assert.equal(aborted,1);assert.equal(stopped,1);assert.equal(closed,1);assert.equal(storage.has('kring-device-session-one'),false);assert.equal(storage.get('kring-device-session-two'),'other');assert.equal(storage.get('cvb-questions'),'saved');assert.match(context.app.innerHTML,/De les is afgelopen!/);
});
