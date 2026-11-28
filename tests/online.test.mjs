import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../worker/index.js';
import {demoRoster} from '../public/core.js';
function database(){const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');db.exec(readFileSync(new URL('../drizzle/0000_sessions.sql',import.meta.url),'utf8'));const prepare=sql=>{let values=[];return {bind(...args){values=args;return this;},async first(){return db.prepare(sql).get(...values)||null;},async all(){return {results:db.prepare(sql).all(...values)};},async run(){const r=db.prepare(sql).run(...values);return {meta:{changes:Number(r.changes)}};}};return {prepare,async batch(statements){db.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}},close:()=>db.close()};}
test('online browserklas: eigenaar, 22 leerlingen, foto, rondes en wissen',async()=>{
 const DB=database(),cleanup=[];let session='';const ctx={waitUntil(p){cleanup.push(p);}},env={DB};
 const call=async(role,action,payload={},device='ipad-00000000000000000000',owner='teacher-one',sessionOverride=session)=>{const headers={'Content-Type':'application/json','X-Device':device,'X-Session':sessionOverride,Origin:'https://cvb.example'};if(owner)headers['oai-authenticated-user-id']=owner;const response=await worker.fetch(new Request('https://cvb.example/api/'+role,{method:action?'POST':'GET',headers,...(action?{body:JSON.stringify({action,payload})}:{})}),env,ctx);return {status:response.status,data:await response.json()};};
 assert.equal((await call('teacher',null,{},'',null)).status,401);
 assert.equal((await call('teacher','start',{roster:demoRoster()})).status,200);session=(await call('teacher')).data.session;assert.ok(session);
 assert.equal((await call('teacher',null,{},'','teacher-two')).data.session,null);
 for(let i=1;i<=22;i++)assert.equal((await call('pupil','claim',{id:String(i)},'ipad-'+String(i).padStart(24,'0'),null)).status,200);
 const duplicate=await call('pupil','claim',{id:'1'},'another-ipad-00000000000000',null);assert.equal(duplicate.status,400);
 await call('teacher','round',{type:'blocks',count:20});await call('teacher','key',{key:6});
 for(let i=1;i<=20;i++)await call('pupil','answer',{round:1,value:i<=15?6:5},'ipad-'+String(i).padStart(24,'0'),null);
 let s=(await call('teacher')).data;assert.equal(Object.keys(s.answers).length,20);assert.equal(Object.values(s.answers).filter(a=>a.value===s.round.key).length,15);assert.equal(s.answers['21'],undefined);
 const student=(await call('pupil',null,{},'ipad-'+String(1).padStart(24,'0'),null)).data;assert.equal(student.sent,true);assert.equal(student.round.key,undefined);assert.equal(student.answers,undefined);
 await call('teacher','key',{key:5});s=(await call('teacher')).data;assert.deepEqual(Object.keys(s.answers).filter(id=>s.answers[id].value===s.round.key),['16','17','18','19','20']);
 await call('teacher','round',{type:'photo',count:20});s=(await call('teacher')).data;assert.equal(s.round.key,null);assert.equal(Object.keys(s.answers).length,0);
 assert.equal((await call('pupil','answer',{round:1,value:6},'ipad-'+String(1).padStart(24,'0'),null)).status,400);
 const photo='data:image/jpeg;base64,/9j/4AAQSkZJRg==';await call('pupil','answer',{round:2,value:photo},'ipad-'+String(1).padStart(24,'0'),null);s=(await call('teacher')).data;assert.equal(s.answers['1'].value,photo);assert.equal(s.answers['1'].grade,'pending');
 await call('teacher','grade',{id:'1',grade:'good'});assert.equal((await call('teacher')).data.answers['1'].grade,'good');
 await call('teacher','end');assert.equal((await call('pupil',null,{},'ipad-'+String(1).padStart(24,'0'),null)).status,410);assert.equal((await DB.prepare('SELECT count(*) AS n FROM answers').first()).n,0);
 await Promise.all(cleanup);DB.close();
});
