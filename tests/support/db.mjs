import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash,randomBytes} from 'node:crypto';
import worker from '../../worker/index.js';
import {demoRoster} from '../../public/core.js';
export const epoch='test-lifecycle-epoch-v1';
export const digest=s=>createHash('sha256').update(s).digest('hex');
export function database(){
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
 for(const name of ['0000_sessions','0001_live_drafts','0002_accounts','0003_privacy_lifecycle'])db.exec(readFileSync(new URL('../../drizzle/'+name+'.sql',import.meta.url),'utf8'));
 const prepare=sql=>{let values=[];return {
  bind(...args){values=args;return this;},
  first(){return db.prepare(sql).get(...values)||null;},
  all(){return {results:db.prepare(sql).all(...values)};},
  run(){return {meta:{changes:Number(db.prepare(sql).run(...values).changes)}};}
 };};
 return {prepare,batch(statements){db.exec('BEGIN');try{const results=statements.map(s=>s.run());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}},close:()=>db.close()};
}
export async function seedAccount(DB,id='test-'+randomBytes(8).toString('hex'),roster=demoRoster()){
 const token=digest(id);await DB.prepare('INSERT OR IGNORE INTO accounts(id,email,password_hash,salt,recovery_hash,roster,created) VALUES(?,?,?,?,?,?,?)').bind(id,id+'@example.invalid','fixture-only','fixture-only','fixture-only',JSON.stringify(roster),Date.now()).run();
 await DB.prepare('INSERT OR IGNORE INTO account_sessions(token_hash,account_id,version,expires) VALUES(?,?,1,?)').bind(digest(token),id,Date.now()+43200000).run();return '__Host-cvb='+token;
}
export async function harness(roster=demoRoster()){
 const DB=database(),env={DB,LIFECYCLE_EPOCH:epoch},pending=[],ctx={waitUntil(p){pending.push(p);}},cookie=await seedAccount(DB,undefined,roster);await worker.scheduled({},env,ctx);
 let session='';const call=async(role,action,payload={},options={})=>{const headers={Origin:'https://cvb.example','Content-Type':'application/json','X-Session':options.session??session,'X-Device':options.device||'test-ipad-00000000000000000000',...(role==='teacher'?{Cookie:cookie}:{}),...options.headers};const res=await worker.fetch(new Request('https://cvb.example/api/'+role+(options.query||''),{method:action?'POST':'GET',headers,...(action?{body:JSON.stringify({action,payload})}:{})}),env,ctx);const data=await res.json();if(role==='teacher'&&!action&&data.session)session=data.session;return {status:res.status,data};};
 return {DB,env,ctx,cookie,call,get session(){return session;},async close(){await Promise.all(pending);DB.close();}};
}
// Adapt the old functional fixtures to real cvb cookies and session-random pupil IDs.
// Security tests use worker directly and do not pass through this adapter.
export const regressionWorker={async fetch(request,env,ctx){
 env.LIFECYCLE_EPOCH=epoch;await worker.scheduled({},env,ctx);
 const headers=new Headers(request.headers),owner=headers.get('oai-authenticated-user-id');let body=request.method==='POST'?await request.json():null;
 if(owner){headers.set('Cookie',await seedAccount(env.DB,owner));headers.delete('oai-authenticated-user-id');}
 let row;
 if(headers.get('Cookie')){const token=headers.get('Cookie').split('=')[1];const a=await env.DB.prepare('SELECT account_id FROM account_sessions WHERE token_hash=?').bind(digest(token)).first();if(a)row=await env.DB.prepare('SELECT * FROM sessions WHERE owner=?').bind(digest('cvb-account:'+a.account_id)).first();}
 else row=await env.DB.prepare('SELECT * FROM sessions WHERE id=?').bind(headers.get('X-Session')||'').first();
 if(row&&new URL(request.url).pathname==='/api/teacher')headers.set('X-Session',row.id);
 const roster=row?JSON.parse(row.state).roster:[];
 if(body?.payload?.id&&/^\d+$/.test(body.payload.id))body.payload.id=roster[Number(body.payload.id)-1]?.id||body.payload.id;
 if(body?.action==='round'&&body.payload.type==='photo')body.payload.cameraEnabled=true;
 const response=await worker.fetch(new Request(request.url,{method:request.method,headers,...(body?{body:JSON.stringify(body)}:{})}),env,ctx);
 const data=await response.json();const activeRoster=data.session&&data.roster?data.roster:roster;
 let text=JSON.stringify(data);activeRoster.forEach((p,i)=>{text=text.split('"'+p.id+'"').join('"'+String(i+1)+'"');});
 return new Response(text,{status:response.status,headers:response.headers});
}};
