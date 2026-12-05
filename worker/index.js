import {LESSON_MS,SQL_NOW,lifecycleEpoch,cleanupReady,cleanupExpired} from './lifecycle.js';
import {getAccount,accountApi} from './auth.js';
import {createState,act,pupilView,InputError} from '../public/core.js';
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const imageValid=x=>typeof x==='string'&&x.length<1500000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x);
function cleanRoster(roster){if(!Array.isArray(roster)||!roster.length||roster.length>50)throw new InputError('Voeg 1 tot 50 leerlingen toe.');const ids=new Set();return roster.map(p=>{if(typeof p.id!=='string'||!p.id.match(/^[\w-]{1,80}$/)||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>40)throw new InputError('Controleer de leerlingnamen.');ids.add(p.id);if(p.image&&!imageValid(p.image))throw new InputError('Ongeldig klasicoon.');return {id:p.id,name:p.name.trim(),icon:String(p.icon||'🌻').slice(0,8),...(p.image?{image:p.image}:{})};});}
function readStoredAnswer(a){const v=JSON.parse(a.value);return v&&typeof v==='object'&&!Array.isArray(v)&&Array.isArray(v.cells)?{value:v.count,cells:v.cells,columns:v.columns,grade:a.grade}:{value:v,grade:a.grade};}
async function fetchApi(request,env,ctx){const url=new URL(request.url),role=url.pathname.split('/')[2],teacher=role==='teacher',now=Date.now();
 const reply=(status,data,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
 if(!['teacher','pupil','board'].includes(role))return reply(404,{error:'Niet gevonden.'});
 if(role==='board'&&request.method!=='GET')return reply(403,{error:'Alleen de leerkracht bedient het digibord.'});
 const account=teacher?await getAccount(request,env):null;const identity=account?'cvb-account:'+account.id:null;
 if(teacher&&!identity)return reply(401,{error:'Meld je aan als leerkracht.'});
 const owner=teacher?await hash(identity):null,session=request.headers.get('X-Session'),device=request.headers.get('X-Device')||'';
 if(!teacher&&!/^[a-zA-Z0-9-]{20,100}$/.test(device))return reply(400,{error:'Ongeldige apparaatcode.'});
 if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return reply(403,{error:'Andere oorsprong geweigerd.'});
 if(!['GET','POST'].includes(request.method))return reply(405,{error:'Niet toegestaan.'});
 // Opportunistic cleanup supplements, never replaces, the scheduled handler.
 const epoch=lifecycleEpoch(env);if(!epoch)return reply(503,{error:'Lesopruiming is nog niet ingericht. De beheerder moet deze eerst controleren.'});
 ctx.waitUntil(cleanupExpired(env).catch(()=>{}));
 let body={};if(request.method==='POST'){
  if(request.headers.get('Content-Type')!=='application/json')return reply(415,{error:'JSON vereist.'});
  if(Number(request.headers.get('Content-Length')||0)>7000000)return reply(413,{error:'Bestand te groot.'});
  const raw=await request.text();if(raw.length>7000000)return reply(413,{error:'Bestand te groot.'});body=JSON.parse(raw);
 }
 const {action,payload={}}=body;
 const allowed=teacher?['start','end','round','key','grade','release','present','roster','extend','camera']:['claim','answer','draft'];
 if(action&&!allowed.includes(action))return reply(403,{error:'Niet toegestaan.'});
 if(action==='end'){
  if(!session)return reply(400,{error:'Kies de les die je wilt beëindigen.'});
  await env.DB.prepare('DELETE FROM sessions WHERE id=? AND owner=?').bind(session,owner).run();
  return reply(200,{ok:true,deleted:true});
 }
 if(action==='roster'){if(!account)return reply(401,{error:'Log in met je cvb-account.'});const roster=Array.isArray(payload.roster)&&!payload.roster.length?[]:cleanRoster(payload.roster);const data=JSON.stringify(roster);if(data.length>1700000)return reply(400,{error:'De klasiconen zijn samen te groot.'});await env.DB.prepare('UPDATE accounts SET roster=? WHERE id=?').bind(data,account.id).run();return reply(200,{ok:true});}if(action==='start'){
  if(!await cleanupReady(env))return reply(503,{error:'De zelfstandige lesopruiming is niet recent bevestigd. Starten is tijdelijk geblokkeerd.'});
  await cleanupExpired(env);
  const roster=cleanRoster(JSON.parse((await env.DB.prepare('SELECT roster FROM accounts WHERE id=?').bind(account.id).first()).roster)).map(p=>({...p,id:random()})),s=createState(roster),id=random();act(s,'start',{session:id});
  if(JSON.stringify(s).length>1700000)return reply(400,{error:'Klasiconen samen te groot. Kies kleinere plaatjes.'});
  const existing=await env.DB.prepare('SELECT id FROM sessions WHERE owner=? AND expires>?').bind(owner,now).first();if(existing)return reply(409,{error:'Er is al een les actief. Beëindig die eerst.'});
  const inserted=await env.DB.prepare('INSERT INTO sessions(id,owner,state,expires,lifecycle_epoch) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM accounts WHERE id=? AND version=?)').bind(id,owner,JSON.stringify(s),now+LESSON_MS,epoch,account.id,account.version).run();return inserted.meta.changes===1?reply(200,{ok:true}):reply(401,{error:'Log opnieuw in.'});
 }
 for(let attempt=0;attempt<10;attempt++){
  const row=await env.DB.prepare(teacher?'SELECT * FROM sessions WHERE owner=? AND expires>? AND coalesce(lifecycle_epoch,\'sites-interactive-v1\')=?':'SELECT * FROM sessions WHERE id=? AND expires>? AND coalesce(lifecycle_epoch,\'sites-interactive-v1\')=?').bind(teacher?owner:session,Date.now(),epoch).first();
  if(!row&&action==='end')return reply(200,{ok:true,deleted:true});
  if(!row&&action)return reply(410,{error:'De les is afgelopen.'});
  if(!row)return teacher?reply(200,createState(account?JSON.parse((await env.DB.prepare('SELECT roster FROM accounts WHERE id=?').bind(account.id).first()).roster):[])):reply(410,{error:'Deze les is beëindigd of verlopen. Scan de nieuwe QR-code.'});
  if(teacher&&action&&request.headers.get('X-Session')!==row.id)return reply(409,{error:'Deze les is niet meer actief. Vernieuw het overzicht.'});
  const s=JSON.parse(row.state);s.answers={};s.drafts={};s.history??=[];
  if(action==='extend'){if(![30,60].includes(payload.minutes))return reply(400,{error:'Kies 30 of 60 minuten.'});if(!await cleanupReady(env))return reply(503,{error:'Verlengen kan pas als de opruimtaak weer werkt.'});const result=await env.DB.prepare(`UPDATE sessions SET expires=expires+?,revision=revision+1 WHERE id=? AND owner=? AND expires>${SQL_NOW} AND coalesce(lifecycle_epoch,\'sites-interactive-v1\')=?`).bind(payload.minutes*60000,row.id,owner,epoch).run();return result.meta.changes===1?reply(200,{ok:true}):reply(410,{error:'De les is afgelopen.'});}
  const requestedRound=teacher&&request.method==='GET'?Number(url.searchParams.get('round')||0):0;
  const historical=requestedRound&&requestedRound!==s.round?.id?s.history.find(h=>h.round.id===requestedRound):null;
  if(requestedRound&&!historical&&requestedRound!==s.round?.id)return reply(404,{error:'Deze vraag staat niet meer in de les.'});
  const readRound=historical?.round.id||s.round?.id||0;
  const tag='"'+row.id+'-'+(teacher?row.revision:s.pupilRevision||0)+'-'+readRound+'"';
  if(request.method==='GET'&&request.headers.get('If-None-Match')===tag)return new Response(null,{status:304,headers:{ETag:tag,'Cache-Control':'no-store'}});
  if(teacher||action==='answer'||action==='draft'){
   const answers=await env.DB.prepare('SELECT student,value,grade FROM answers WHERE session=? AND round=?'+(teacher?'':' AND student=?')).bind(row.id,readRound,...(teacher?[]:[Object.keys(s.claims).find(id=>s.claims[id]===device)||''])).all();for(const a of answers.results)s.answers[a.student]=readStoredAnswer(a);
   if(!historical){const drafts=await env.DB.prepare('SELECT student,value,seq FROM drafts WHERE session=? AND round=?'+(teacher?'':' AND student=?')).bind(row.id,readRound,...(teacher?[]:[Object.keys(s.claims).find(id=>s.claims[id]===device)||''])).all();for(const d of drafts.results)s.drafts[d.student]={value:d.value.startsWith('[')?JSON.parse(d.value):d.value,seq:d.seq};}
  }else{
   const me=Object.keys(s.claims).find(id=>s.claims[id]===device);if(me&&s.round){const a=await env.DB.prepare('SELECT student FROM answers WHERE session=? AND round=? AND student=?').bind(row.id,s.round.id,me).first();if(a)s.answers[me]={value:null};}
  }
  if(request.method==='GET'){
   if(historical){s.liveRound=s.round;s.round=historical.round;s.claims=Object.fromEntries(historical.present.map(id=>[id,true]));s.isHistory=true;}
   const valid=await env.DB.prepare('SELECT expires FROM sessions WHERE id=? AND expires>? AND coalesce(lifecycle_epoch,\'sites-interactive-v1\')=?').bind(row.id,Date.now(),epoch).first();if(!valid)return reply(410,{error:'De les is afgelopen.'});return reply(200,{...(teacher?s:pupilView(s,device,role==='board')),expiresAt:valid.expires,serverNow:Date.now()},{ETag:tag,'X-Lesson-Expires':String(valid.expires)});
  }
  if(action==='end'){await env.DB.prepare('DELETE FROM sessions WHERE id=? AND owner=?').bind(row.id,owner).run();return reply(200,{ok:true,deleted:true});}
  if(action==='round'&&payload.images?.some(x=>x&&!imageValid(x)))throw new InputError('Ongeldig antwoordplaatje.');
  if(action==='round'&&s.sequence>=200)throw new InputError('Deze les bevat 200 vragen. Beëindig de les voordat je een nieuwe les start.');
  if(action==='answer'||action==='draft'){
   const size=JSON.stringify(payload.value??null).length;
   const used=await env.DB.prepare('SELECT (SELECT coalesce(sum(length(value)),0) FROM answers WHERE session=?)+(SELECT coalesce(sum(length(value)),0) FROM drafts WHERE session=?) bytes').bind(row.id,row.id).first();
   if(used.bytes+size>100000000)return reply(413,{error:'De tijdelijke lesopslag is vol. Vraag je leerkracht om de les af te ronden.'});
  }
  if(action==='present'&&payload.id!==null&&payload.round!==s.round?.id){
   const h=s.history.find(h=>h.round.id===payload.round);
   if(h){h.answers={};const old=await env.DB.prepare('SELECT student,value,grade FROM answers WHERE session=? AND round=?').bind(row.id,payload.round).all();for(const a of old.results)h.answers[a.student]=readStoredAnswer(a);}
  }
  act(s,action,payload,device);
  const answers=s.answers,drafts=s.drafts;delete s.answers;delete s.drafts;
  for(const h of s.history)delete h.answers;
  if(JSON.stringify(s).length>1700000)throw new InputError('De les bevat te veel grote vraagafbeeldingen. Gebruik kleinere afbeeldingen of begin een nieuwe les.');
  if(action!=='draft')s.pupilRevision=(s.pupilRevision||0)+1;
  const mutation=random();
  const sql=[env.DB.prepare(`UPDATE sessions SET state=?,revision=revision+1,mutation=? WHERE id=? AND revision=? AND expires>${SQL_NOW} AND coalesce(lifecycle_epoch,\'sites-interactive-v1\')=?`).bind(JSON.stringify(s),mutation,row.id,row.revision,epoch)];
  if(action==='answer'||action==='draft'){
   // Independent pupil writes must not contend on the entire class revision.
   // SQL rechecks round, device claim, camera permission and expiry at commit time.
   const id=Object.keys(s.claims).find(id=>s.claims[id]===device);
   sql[0]=env.DB.prepare(`UPDATE sessions SET revision=revision+1,mutation=?,state=CASE WHEN ?=1 THEN json_set(state,'$.pupilRevision',coalesce(json_extract(state,'$.pupilRevision'),0)+1) ELSE state END WHERE id=? AND coalesce(lifecycle_epoch,\'sites-interactive-v1\')=? AND expires>${SQL_NOW} AND json_extract(state,'$.round.id')=? AND json_extract(state,?)=? AND (json_extract(state,'$.round.type')!='photo' OR json_extract(state,'$.round.cameraEnabled')=1) AND (SELECT coalesce(sum(length(value)),0) FROM answers WHERE session=?)+(SELECT coalesce(sum(length(value)),0) FROM drafts WHERE session=?)+?<=100000000`).bind(mutation,action==='answer'?1:0,row.id,epoch,s.round.id,'$.claims."'+id+'"',device,row.id,row.id,JSON.stringify(payload.value).length);
  }
  if(action==='round')sql.push(env.DB.prepare('DELETE FROM drafts WHERE session=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?)').bind(row.id,row.id,mutation));
  if(action==='release'){
   sql.push(env.DB.prepare('DELETE FROM answers WHERE session=? AND round=? AND student=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?)').bind(row.id,s.round?.id||0,payload.id,row.id,mutation));
   sql.push(env.DB.prepare('DELETE FROM drafts WHERE session=? AND student=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?)').bind(row.id,payload.id,row.id,mutation));
  }
  if(action==='draft'){
   const id=Object.keys(s.claims).find(id=>s.claims[id]===device),d=drafts[id];
   if(d)sql.push(env.DB.prepare('INSERT INTO drafts(session,round,student,value,seq) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?) ON CONFLICT(session,round,student) DO UPDATE SET value=excluded.value,seq=excluded.seq WHERE excluded.seq>drafts.seq').bind(row.id,s.round.id,id,Array.isArray(d.value)?JSON.stringify(d.value):d.value,d.seq,row.id,mutation));
  }
  if(action==='answer'){
   const id=Object.keys(s.claims).find(id=>s.claims[id]===device),a=answers[id];
   sql.push(env.DB.prepare('INSERT OR IGNORE INTO answers(session,round,student,value,grade) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?)').bind(row.id,s.round.id,id,JSON.stringify(a.cells?{count:a.value,cells:a.cells,columns:a.columns}:a.value),a.grade,row.id,mutation));
   sql.push(env.DB.prepare('DELETE FROM drafts WHERE session=? AND round=? AND student=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?)').bind(row.id,s.round.id,id,row.id,mutation));
  }
  if(action==='grade')sql.push(env.DB.prepare('UPDATE answers SET grade=? WHERE session=? AND round=? AND student=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?)').bind(payload.grade,row.id,s.round.id,payload.id,row.id,mutation));
  const outcome=await env.DB.batch(sql);if(outcome[0].meta.changes===1)return reply(200,{ok:true});
 }
 return reply(503,{error:'Even druk. Het antwoord wordt opnieuw geprobeerd.'});
}
export default {async scheduled(controller,env,ctx){return await cleanupExpired(env,true);},async fetch(request,env,ctx){try{
 const url=new URL(request.url);if(url.pathname.startsWith('/api/account/'))return await accountApi(request,env,ctx);if(url.pathname.startsWith('/api/'))return await fetchApi(request,env,ctx);
 const name=url.pathname==='/'?'index.html':url.pathname.slice(1),asset=ASSETS[name];
 if(!asset)return new Response('Niet gevonden',{status:404});
 return new Response(asset.base64?Uint8Array.from(atob(asset.content),c=>c.charCodeAt(0)):asset.content,{headers:{'Content-Type':asset.type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(self), microphone=(), geolocation=()','Strict-Transport-Security':'max-age=31536000','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; media-src 'self' blob:; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; object-src 'none'"}});
 }catch(e){return new Response(JSON.stringify({error:e instanceof InputError?e.message:'De aanvraag kon niet worden verwerkt. Probeer opnieuw.'}),{status:e instanceof InputError?400:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}}};
