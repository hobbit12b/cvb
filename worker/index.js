import {getAccount,accountApi} from './auth.js';
import {createState,act,pupilView} from '../public/core.js';
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const imageValid=x=>typeof x==='string'&&x.length<1500000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x);
function cleanRoster(roster){if(!Array.isArray(roster)||!roster.length||roster.length>50)throw Error('Voeg 1 tot 50 leerlingen toe.');const ids=new Set();return roster.map(p=>{if(typeof p.id!=='string'||!p.id.match(/^[\w-]{1,80}$/)||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>40)throw Error('Controleer de leerlingnamen.');ids.add(p.id);if(p.image&&!imageValid(p.image))throw Error('Ongeldig klasicoon.');return {id:p.id,name:p.name.trim(),icon:String(p.icon||'🌻').slice(0,8),...(p.image?{image:p.image}:{})};});}
async function fetchApi(request,env,ctx){const url=new URL(request.url),role=url.pathname.split('/')[2],teacher=role==='teacher',now=Date.now();
 const reply=(status,data,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
 if(!['teacher','pupil','board'].includes(role))return reply(404,{error:'Niet gevonden.'});
 if(role==='board'&&request.method!=='GET')return reply(403,{error:'Alleen de leerkracht bedient het digibord.'});
 const account=teacher?await getAccount(request,env):null;const identity=account?'cvb-account:'+account.id:request.headers.get('oai-authenticated-user-id');
 if(teacher&&!identity)return reply(401,{error:'Meld je aan als leerkracht.'});
 const owner=teacher?await hash(identity):null,session=request.headers.get('X-Session'),device=request.headers.get('X-Device')||'';
 if(!teacher&&!/^[a-zA-Z0-9-]{20,100}$/.test(device))return reply(400,{error:'Ongeldige apparaatcode.'});
 if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return reply(403,{error:'Andere oorsprong geweigerd.'});
 if(!['GET','POST'].includes(request.method))return reply(405,{error:'Niet toegestaan.'});
 // Expired lessons are inaccessible immediately; this cleanup also removes their rows.
 ctx.waitUntil(env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now).run());
 let body={};if(request.method==='POST'){
  if(request.headers.get('Content-Type')!=='application/json')return reply(415,{error:'JSON vereist.'});
  if(Number(request.headers.get('Content-Length')||0)>7000000)return reply(413,{error:'Bestand te groot.'});
  const raw=await request.text();if(raw.length>7000000)return reply(413,{error:'Bestand te groot.'});body=JSON.parse(raw);
 }
 const {action,payload={}}=body;
 const allowed=teacher?['start','end','round','key','grade','release','present','roster']:['claim','answer','draft'];
 if(action&&!allowed.includes(action))return reply(403,{error:'Niet toegestaan.'});
 if(action==='roster'){if(!account)return reply(401,{error:'Log in met je cvb-account.'});const roster=Array.isArray(payload.roster)&&!payload.roster.length?[]:cleanRoster(payload.roster);const data=JSON.stringify(roster);if(data.length>1700000)return reply(400,{error:'De klasiconen zijn samen te groot.'});await env.DB.prepare('UPDATE accounts SET roster=? WHERE id=?').bind(data,account.id).run();return reply(200,{ok:true});}if(action==='start'){
  const roster=cleanRoster(account?JSON.parse((await env.DB.prepare('SELECT roster FROM accounts WHERE id=?').bind(account.id).first()).roster):payload.roster),s=createState(roster),id=random();act(s,'start',{session:id});
  if(JSON.stringify(s).length>1700000)return reply(400,{error:'Klasiconen samen te groot. Kies kleinere plaatjes.'});
  const existing=await env.DB.prepare('SELECT id FROM sessions WHERE owner=? AND expires>?').bind(owner,now).first();if(existing)return reply(409,{error:'Er is al een les actief. Beëindig die eerst.'});
  await env.DB.prepare('INSERT INTO sessions(id,owner,state,expires) VALUES(?,?,?,?)').bind(id,owner,JSON.stringify(s),now+12*60*60*1000).run();return reply(200,{ok:true});
 }
 for(let attempt=0;attempt<10;attempt++){
  const row=await env.DB.prepare(teacher?'SELECT * FROM sessions WHERE owner=? AND expires>?':'SELECT * FROM sessions WHERE id=? AND expires>?').bind(teacher?owner:session,now).first();
  if(!row)return teacher?reply(200,createState(account?JSON.parse((await env.DB.prepare('SELECT roster FROM accounts WHERE id=?').bind(account.id).first()).roster):[])):reply(410,{error:'Deze les is beëindigd of verlopen. Scan de nieuwe QR-code.'});
  const s=JSON.parse(row.state);s.answers={};s.drafts={};s.history??=[];
  const requestedRound=teacher&&request.method==='GET'?Number(url.searchParams.get('round')||0):0;
  const historical=requestedRound&&requestedRound!==s.round?.id?s.history.find(h=>h.round.id===requestedRound):null;
  if(requestedRound&&!historical&&requestedRound!==s.round?.id)return reply(404,{error:'Deze vraag staat niet meer in de les.'});
  const readRound=historical?.round.id||s.round?.id||0;
  const tag='"'+row.id+'-'+(teacher?row.revision:s.pupilRevision||0)+'-'+readRound+'"';
  if(request.method==='GET'&&request.headers.get('If-None-Match')===tag)return new Response(null,{status:304,headers:{ETag:tag,'Cache-Control':'no-store'}});
  if(teacher||action==='answer'||action==='draft'){
   const answers=await env.DB.prepare('SELECT student,value,grade FROM answers WHERE session=? AND round=?').bind(row.id,readRound).all();for(const a of answers.results)s.answers[a.student]={value:JSON.parse(a.value),grade:a.grade};
   if(!historical){const drafts=await env.DB.prepare('SELECT student,value,seq FROM drafts WHERE session=? AND round=?').bind(row.id,readRound).all();for(const d of drafts.results)s.drafts[d.student]={value:d.value.startsWith('[')?JSON.parse(d.value):d.value,seq:d.seq};}
  }else{
   const me=Object.keys(s.claims).find(id=>s.claims[id]===device);if(me&&s.round){const a=await env.DB.prepare('SELECT student FROM answers WHERE session=? AND round=? AND student=?').bind(row.id,s.round.id,me).first();if(a)s.answers[me]={value:null};}
  }
  if(request.method==='GET'){
   if(historical){s.liveRound=s.round;s.round=historical.round;s.claims=Object.fromEntries(historical.present.map(id=>[id,true]));s.isHistory=true;}
   return reply(200,teacher?s:pupilView(s,device,role==='board'),{ETag:tag});
  }
  if(action==='end'){await env.DB.prepare('DELETE FROM sessions WHERE id=? AND owner=?').bind(row.id,owner).run();return reply(200,{ok:true});}
  if(action==='round'&&payload.images?.some(x=>x&&!imageValid(x)))throw Error('Ongeldig antwoordplaatje.');
  if(action==='present'&&payload.id!==null&&payload.round!==s.round?.id){
   const h=s.history.find(h=>h.round.id===payload.round);
   if(h){h.answers={};const old=await env.DB.prepare('SELECT student,value,grade FROM answers WHERE session=? AND round=?').bind(row.id,payload.round).all();for(const a of old.results)h.answers[a.student]={value:JSON.parse(a.value),grade:a.grade};}
  }
  act(s,action,payload,device);
  const answers=s.answers,drafts=s.drafts;delete s.answers;delete s.drafts;
  for(const h of s.history)delete h.answers;
  if(action!=='draft')s.pupilRevision=(s.pupilRevision||0)+1;
  const mutation=random();
  const sql=[env.DB.prepare('UPDATE sessions SET state=?,revision=revision+1,mutation=? WHERE id=? AND revision=?').bind(JSON.stringify(s),mutation,row.id,row.revision)];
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
   sql.push(env.DB.prepare('INSERT OR IGNORE INTO answers(session,round,student,value,grade) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?)').bind(row.id,s.round.id,id,JSON.stringify(a.value),a.grade,row.id,mutation));
   sql.push(env.DB.prepare('DELETE FROM drafts WHERE session=? AND round=? AND student=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?)').bind(row.id,s.round.id,id,row.id,mutation));
  }
  if(action==='grade')sql.push(env.DB.prepare('UPDATE answers SET grade=? WHERE session=? AND round=? AND student=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND mutation=?)').bind(payload.grade,row.id,s.round.id,payload.id,row.id,mutation));
  const outcome=await env.DB.batch(sql);if(outcome[0].meta.changes===1)return reply(200,{ok:true});
 }
 return reply(503,{error:'Even druk. Het antwoord wordt opnieuw geprobeerd.'});
}
export default {async fetch(request,env,ctx){try{
 const url=new URL(request.url);if(url.pathname.startsWith('/api/account/'))return await accountApi(request,env,ctx);if(url.pathname.startsWith('/api/'))return await fetchApi(request,env,ctx);
 const name=url.pathname==='/'?'index.html':url.pathname.slice(1),asset=ASSETS[name];
 if(!asset)return new Response('Niet gevonden',{status:404});
 return new Response(asset.base64?Uint8Array.from(atob(asset.content),c=>c.charCodeAt(0)):asset.content,{headers:{'Content-Type':asset.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; media-src 'self' blob:; base-uri 'self'; form-action 'self'"}});
 }catch(e){return new Response(JSON.stringify({error:e.message||'Er ging iets mis.'}),{status:400,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}}};
