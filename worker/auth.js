import scrypt from './vendor/scrypt.cjs';
const authHex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const authRandom=()=>authHex(crypto.getRandomValues(new Uint8Array(32)));
const authDigest=async text=>authHex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))));
const authPassword=async(password,salt)=>authHex(await scrypt.scrypt(new TextEncoder().encode(password.normalize('NFKC')),new TextEncoder().encode(salt),16384,8,5,32));
const authEqual=(a,b)=>{if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;};
const authCookie=(token,age=43200)=>`__Host-cvb=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
const authReply=(status,data,cookie)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(cookie?{'Set-Cookie':cookie}:{})}});
export async function getAccount(request,env){
 const token=(request.headers.get('Cookie')||'').match(/(?:^|;\s*)__Host-cvb=([a-f0-9]{64})(?:;|$)/)?.[1];
 if(!token)return null;
 return await env.DB.prepare('SELECT a.id,a.email,a.version FROM account_sessions s JOIN accounts a ON a.id=s.account_id AND a.version=s.version WHERE s.token_hash=? AND s.expires>?').bind(await authDigest(token),Date.now()).first();
}
async function authLimit(env,key,max){
 const now=Date.now(),bucket=Math.floor(now/900000),id=await authDigest(`${key}:${bucket}`);
 await env.DB.prepare('INSERT INTO auth_limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1').bind(id,(bucket+1)*900000).run();
 return (await env.DB.prepare('SELECT count FROM auth_limits WHERE key=?').bind(id).first()).count<=max;
}
async function authSession(env,account){const token=authRandom();await env.DB.prepare('INSERT INTO account_sessions(token_hash,account_id,version,expires) VALUES(?,?,?,?)').bind(await authDigest(token),account.id,account.version,Date.now()+43200000).run();return token;}
export async function accountApi(request,env,ctx){
 const path=new URL(request.url).pathname,now=Date.now();
 ctx.waitUntil(Promise.all([env.DB.prepare('DELETE FROM account_sessions WHERE expires<?').bind(now).run(),env.DB.prepare('DELETE FROM auth_limits WHERE expires<?').bind(now).run()]));
 const account=await getAccount(request,env);
 if(request.method==='GET'&&path==='/api/account/me'){
  if(!account)return authReply(401,{error:'Log in met je cvb-account.'});
  return authReply(200,{id:account.id,email:account.email,legacyLesson:false});
 }
 if(request.method!=='POST')return authReply(405,{error:'Niet toegestaan.'});
 if(request.headers.get('Origin')!==new URL(request.url).origin||request.headers.get('Content-Type')!=='application/json')return authReply(403,{error:'Open cvb opnieuw en probeer nogmaals.'});
 if(Number(request.headers.get('Content-Length')||0)>4096)return authReply(413,{error:'Invoer te groot.'});
 const raw=await request.text();if(raw.length>4096)return authReply(413,{error:'Invoer te groot.'});
 let p;try{p=JSON.parse(raw);}catch{return authReply(400,{error:'Ongeldige invoer.'});}
 if(path==='/api/account/migrate'){
  return authReply(410,{error:'Oude lessen worden uitsluitend volgens het goedgekeurde migratieplan overgezet.'});
 }
 if(path==='/api/account/delete'){
  if(!account)return authReply(401,{error:'Log opnieuw in.'});
  if(!await authLimit(env,'delete:'+account.id,5))return authReply(429,{error:'Te veel pogingen. Probeer over 15 minuten opnieuw.'});
  const user=await env.DB.prepare('SELECT password_hash,salt,version FROM accounts WHERE id=?').bind(account.id).first();
  const password=String(p.password||'');
  if(!user||password.length<12||password.length>128||!authEqual(await authPassword(password,user.salt),user.password_hash))return authReply(401,{error:'Het wachtwoord klopt niet.'});
  const result=await env.DB.batch([
   env.DB.prepare('DELETE FROM sessions WHERE owner=? AND EXISTS(SELECT 1 FROM accounts WHERE id=? AND version=?)').bind(await authDigest('cvb-account:'+account.id),account.id,user.version),
   env.DB.prepare('DELETE FROM accounts WHERE id=? AND version=?').bind(account.id,user.version)
  ]);
  return result[1].meta.changes===1?authReply(200,{deleted:true},authCookie('',0)):authReply(409,{error:'Je account is intussen gewijzigd. Log opnieuw in.'});
 }
 if(path==='/api/account/logout'){
  const token=(request.headers.get('Cookie')||'').match(/(?:^|;\s*)__Host-cvb=([a-f0-9]{64})/)?.[1];if(token)await env.DB.prepare('DELETE FROM account_sessions WHERE token_hash=?').bind(await authDigest(token)).run();return authReply(200,{ok:true},authCookie('',0));
 }
 if(!['/api/account/register','/api/account/login','/api/account/recover','/api/account/password'].includes(path))return authReply(404,{error:'Niet gevonden.'});
 const email=String(p.email||account?.email||'').trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return authReply(400,{error:'Vul een geldig e-mailadres in.'});
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 if(!await authLimit(env,'ip:'+ip,60)||!await authLimit(env,'email:'+email,12))return authReply(429,{error:'Te veel pogingen. Probeer over 15 minuten opnieuw.'});
 const password=String(p.password||'');
 if(password.length<12||password.length>128)return authReply(400,{error:'Gebruik een wachtwoord van 12 tot 128 tekens.'});
 const user=await env.DB.prepare('SELECT id,email,password_hash,salt,recovery_hash,version FROM accounts WHERE email=?').bind(email).first();
 if(path==='/api/account/register'){
  if(user)return authReply(400,{error:'Registreren lukt niet met dit adres. Probeer inloggen of wachtwoordherstel.'});
  const id=authRandom(),salt=authRandom(),recovery=authRandom(),derived=await authPassword(password,salt);
  try{await env.DB.prepare('INSERT INTO accounts(id,email,password_hash,salt,recovery_hash,created) VALUES(?,?,?,?,?,?)').bind(id,email,derived,salt,await authDigest(recovery),now).run();}catch{return authReply(400,{error:'Registreren lukt niet met dit adres. Probeer inloggen.'});}
  return authReply(201,{id,email,recovery},authCookie(await authSession(env,{id,version:1})));
 }
 if(path==='/api/account/login'){
  const derived=await authPassword(password,user?.salt||'cvb-dummy-password-salt');
  if(!user||!authEqual(derived,user.password_hash))return authReply(401,{error:'E-mailadres of wachtwoord klopt niet.'});
  return authReply(200,{id:user.id,email},authCookie(await authSession(env,user)));
 }
 if(path==='/api/account/password'){
  if(!account||user?.id!==account.id)return authReply(401,{error:'Log opnieuw in.'});
  const old=String(p.currentPassword||'');if(old.length>128||!authEqual(await authPassword(old,user.salt),user.password_hash))return authReply(401,{error:'Het huidige wachtwoord klopt niet.'});
 }else{
  const recovery=String(p.recovery||'').replace(/[\s-]/g,'').toLowerCase();
  if(!user||!authEqual(await authDigest(recovery),user.recovery_hash))return authReply(401,{error:'E-mailadres of herstelcode klopt niet.'});
 }
 const salt=authRandom(),recovery=authRandom(),derived=await authPassword(password,salt);
 const result=await env.DB.batch([
  env.DB.prepare('UPDATE accounts SET password_hash=?,salt=?,recovery_hash=?,version=version+1 WHERE id=? AND version=?').bind(derived,salt,await authDigest(recovery),user.id,user.version),
  env.DB.prepare('DELETE FROM account_sessions WHERE account_id=? AND version=?').bind(user.id,user.version)
 ]);
 if(result[0].meta.changes!==1)return authReply(409,{error:'Je account is intussen gewijzigd. Log opnieuw in.'});
 return authReply(200,{id:user.id,email,recovery},authCookie(await authSession(env,{...user,version:user.version+1})));
}
