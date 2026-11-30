import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../worker/index.js';
import {demoRoster} from '../public/core.js';
function database(){
 const db=new DatabaseSync(':memory:');
 db.exec('PRAGMA foreign_keys=ON');
 db.exec(readFileSync(new URL('../drizzle/0000_sessions.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../drizzle/0001_live_drafts.sql',import.meta.url),'utf8'));
 db.exec(readFileSync(new URL('../drizzle/0002_accounts.sql',import.meta.url),'utf8'));const prepare=sql=>{
  let values=[];
  return {
   bind(...args){values=args;return this;},
   async first(){return db.prepare(sql).get(...values)||null;},
   async all(){return {results:db.prepare(sql).all(...values)};},
   async run(){const r=db.prepare(sql).run(...values);return {meta:{changes:Number(r.changes)}};}
  };
 };
 return {
  prepare,
  async batch(statements){
   db.exec('BEGIN');
   try{const results=[];for(const statement of statements)results.push(await statement.run());db.exec('COMMIT');return results;}
   catch(e){db.exec('ROLLBACK');throw e;}
  },
  close:()=>db.close()
 };
}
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

test('live drafts remain provisional, preserve sequence and archive session rounds',async()=>{
 const DB=database(),cleanup=[],ctx={waitUntil(p){cleanup.push(p);}},env={DB};let session='';
 const device='ipad-live-00000000000000000000';
 const call=async(role,action,payload={},query='')=>{const headers={'Content-Type':'application/json','X-Device':device,'X-Session':session,Origin:'https://cvb.example'};if(role==='teacher')headers['oai-authenticated-user-id']='draft-teacher';const response=await worker.fetch(new Request('https://cvb.example/api/'+role+query,{method:action?'POST':'GET',headers,...(action?{body:JSON.stringify({action,payload})}:{})}),env,ctx);return {status:response.status,data:await response.json()};};
 await call('teacher','start',{roster:demoRoster()});session=(await call('teacher')).data.session;
 await call('pupil','claim',{id:'1'});await call('teacher','round',{type:'draw',count:20,prompt:'Schrijf een s'});
 const first='data:image/png;base64,AAAA',second='data:image/png;base64,BBBB';
 assert.equal((await call('pupil','draft',{round:1,value:first,seq:2})).status,200);
 await call('pupil','draft',{round:1,value:second,seq:1});
 let s=(await call('teacher')).data;assert.equal(s.drafts['1'].value,first);assert.equal(s.answers['1'],undefined);
 const pupil=(await call('pupil')).data;assert.equal(pupil.sent,false);assert.equal(pupil.drafts,undefined);assert.equal(pupil.history,undefined);assert.equal(pupil.round.prompt,'Schrijf een s');
 await call('pupil','answer',{round:1,value:second});await call('pupil','draft',{round:1,value:first,seq:3});
 s=(await call('teacher')).data;assert.equal(s.answers['1'].value,second);assert.equal(s.drafts['1'],undefined);
 await call('teacher','grade',{id:'1',grade:'wrong'});await call('teacher','round',{type:'photo',count:20});
 s=(await call('teacher')).data;assert.deepEqual(s.history[0].wrongIds,['1']);assert.equal(s.history[0].answers,undefined);assert.equal(s.round.key,null);
 s=(await call('teacher',null,{},'?round=1')).data;assert.equal(s.isHistory,true);assert.equal(s.round.id,1);assert.equal(s.liveRound.id,2);assert.equal(s.answers['1'].value,second);assert.equal(s.answers['1'].grade,'wrong');
 assert.equal((await call('pupil','draft',{round:1,value:first,seq:4})).status,400);
 await call('pupil','draft',{round:2,value:first,seq:5});s=(await call('teacher')).data;assert.equal(s.drafts['1'].value,first);assert.equal(Object.keys(s.answers).length,0);
 await call('teacher','release',{id:'1'});assert.equal((await call('teacher',null,{},'?round=1')).data.answers['1'].value,second);
 await call('teacher','end');for(const table of ['sessions','answers','drafts'])assert.equal((await DB.prepare('SELECT count(*) AS n FROM '+table).first()).n,0);
 await Promise.all(cleanup);DB.close();
});

test('teacher sends only selected work to the board, stops sharing and can select history',async()=>{
 const DB=database(),cleanup=[],ctx={waitUntil(p){cleanup.push(p);}},env={DB};let session='';
 const call=async(role,action,payload={})=>{const headers={'Content-Type':'application/json','X-Device':'board-test-000000000000000000','X-Session':session,Origin:'https://cvb.example'};if(role==='teacher')headers['oai-authenticated-user-id']='board-teacher';const response=await worker.fetch(new Request('https://cvb.example/api/'+role,{method:action?'POST':'GET',headers,...(action?{body:JSON.stringify({action,payload})}:{})}),env,ctx);return {status:response.status,data:await response.json()};};
 await call('teacher','start',{roster:demoRoster()});session=(await call('teacher')).data.session;
 await call('pupil','claim',{id:'1'});await call('teacher','round',{type:'draw',count:20});
 const first='data:image/png;base64,AAAA',second='data:image/png;base64,BBBB';
 await call('pupil','draft',{round:1,value:first,seq:1});
 assert.equal((await call('pupil','present',{id:'1',round:1})).status,403);
 assert.equal((await call('board','present',{id:'1',round:1})).status,403);
 assert.equal((await call('teacher','present',{id:'1',round:1})).status,200);
 let b=(await call('board')).data;assert.equal(b.presentation.value,first);assert.equal(b.presentation.name,'Ada');assert.equal(b.presentation.grade,undefined);assert.equal(b.answers,undefined);assert.equal(b.round.key,undefined);
 assert.equal((await call('pupil')).data.presentation,undefined);
 await call('pupil','draft',{round:1,value:second,seq:2});assert.equal((await call('board')).data.presentation.value,first);
 await call('teacher','present',{id:null});assert.equal((await call('board')).data.presentation,null);
 await call('pupil','answer',{round:1,value:second});await call('teacher','present',{id:'1',round:1});await call('teacher','round',{type:'blocks',count:20});assert.equal((await call('board')).data.presentation,null);
 await call('teacher','present',{id:'1',round:1});b=(await call('board')).data;assert.equal(b.presentation.value,second);assert.equal(b.round.id,2);assert.equal(b.presentation.round,1);
 await call('teacher','end');assert.equal((await call('board')).status,410);
 await Promise.all(cleanup);DB.close();
});
test('online photo arrays survive draft storage, final answer and historical board display',async()=>{
 const DB=database(),cleanup=[],ctx={waitUntil(p){cleanup.push(p);}},env={DB};let session='';
 const call=async(role,action,payload={},query='')=>{const headers={'Content-Type':'application/json','X-Device':'series-test-00000000000000000','X-Session':session,Origin:'https://cvb.example'};if(role==='teacher')headers['oai-authenticated-user-id']='series-teacher';const response=await worker.fetch(new Request('https://cvb.example/api/'+role+query,{method:action?'POST':'GET',headers,...(action?{body:JSON.stringify({action,payload})}:{})}),env,ctx);return {status:response.status,data:await response.json()};};
 await call('teacher','start',{roster:demoRoster()});session=(await call('teacher')).data.session;await call('pupil','claim',{id:'1'});await call('teacher','round',{type:'photo',count:20,maxPhotos:5});
 const photos=Array(5).fill('data:image/jpeg;base64,AAAA');assert.equal((await call('pupil','draft',{round:1,value:photos,seq:1})).status,200);assert.deepEqual((await call('teacher')).data.drafts['1'].value,photos);assert.equal((await call('pupil')).data.drafts,undefined);
 await call('teacher','present',{id:'1',round:1});assert.deepEqual((await call('board')).data.presentation.value,photos);
 assert.equal((await call('pupil','answer',{round:1,value:photos})).status,200);assert.deepEqual((await call('teacher')).data.answers['1'].value,photos);
 await call('teacher','round',{type:'numbers',count:3,numbers:[0,5,10]});assert.deepEqual((await call('teacher',null,{},'?round=1')).data.answers['1'].value,photos);await call('teacher','present',{id:'1',round:1});assert.deepEqual((await call('board')).data.presentation.value,photos);
 await call('teacher','end');assert.equal((await DB.prepare('SELECT count(*) AS n FROM drafts').first()).n,0);await Promise.all(cleanup);DB.close();
});

test('account isolation, persistent roster, recovery, logout and CSRF',async()=>{
 const DB=database(),cleanup=[],ctx={waitUntil(p){cleanup.push(p);}},env={DB};
 const call=async(path,payload,cookie='',origin='https://cvb.example')=>{const r=await worker.fetch(new Request('https://cvb.example/api/'+path,{method:payload?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},...(payload?{body:JSON.stringify(payload)}:{})}),env,ctx);return {status:r.status,data:await r.json(),cookie:(r.headers.get('Set-Cookie')||'').split(';')[0],fullCookie:r.headers.get('Set-Cookie')};};
 const password='Fictieve testzin 123!',email='teacher-a@example.test';
 assert.equal((await call('account/register',{email,password},'','https://evil.example')).status,403);
 const a=await call('account/register',{email,password});assert.equal(a.status,201);assert.match(a.fullCookie,/Secure; HttpOnly; SameSite=Strict/);assert.equal(a.data.recovery.length,64);
 const b=await call('account/register',{email:'teacher-b@example.test',password});assert.equal(b.status,201);assert.notEqual(a.data.id,b.data.id);
 const stored=await DB.prepare('SELECT password_hash,salt,recovery_hash FROM accounts WHERE id=?').bind(a.data.id).first();assert.notEqual(stored.password_hash,password);assert.notEqual(stored.recovery_hash,a.data.recovery);
 const {scryptSync}=await import('node:crypto');assert.equal(stored.password_hash,scryptSync(password,stored.salt,32,{N:16384,r:8,p:5}).toString('hex'));
 assert.equal((await call('teacher',{action:'roster',payload:{roster:demoRoster()}},a.cookie)).status,200);
 assert.equal((await call('teacher',null,a.cookie)).data.roster.length,22);assert.equal((await call('teacher',null,b.cookie)).data.roster.length,0);
 assert.equal((await call('teacher',{action:'start',payload:{}},a.cookie)).status,200);assert.ok((await call('teacher',null,a.cookie)).data.session);assert.equal((await call('teacher',null,b.cookie)).data.session,null);
 assert.equal((await call('teacher')).status,401);
 assert.equal((await call('account/login',{email,password:'Wrong password 123'})).status,401);
 const login=await call('account/login',{email:email.toUpperCase(),password});assert.equal(login.status,200);assert.equal((await call('teacher',null,login.cookie)).data.roster.length,22);
 assert.equal((await call('account/recover',{email,password:'New test phrase 123!',recovery:'wrong'})).status,401);
 const recovered=await call('account/recover',{email,password:'New test phrase 123!',recovery:a.data.recovery});assert.equal(recovered.status,200);assert.notEqual(recovered.data.recovery,a.data.recovery);
 assert.equal((await call('account/me',null,a.cookie)).status,401);assert.equal((await call('account/me',null,login.cookie)).status,401);
 assert.equal((await call('account/recover',{email,password,recovery:a.data.recovery})).status,401);
 assert.equal((await call('account/password',{password,currentPassword:'wrong'},recovered.cookie)).status,401);
 const changed=await call('account/password',{password,currentPassword:'New test phrase 123!'},recovered.cookie);assert.equal(changed.status,200);assert.equal((await call('account/me',null,recovered.cookie)).status,401);
 assert.equal((await call('account/logout',{},changed.cookie)).status,200);assert.equal((await call('teacher',null,changed.cookie)).status,401);
 for(let i=0;i<13;i++)await call('account/login',{email:'limit@example.test',password:'short'});
 assert.equal((await call('account/login',{email:'limit@example.test',password:'short'})).status,429);
 await Promise.all(cleanup);DB.close();
});
