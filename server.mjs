import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {createState,act,pupilView} from './public/core.js';
const root=path.dirname(fileURLToPath(import.meta.url));
const nonce=()=>randomBytes(24).toString('hex');
const imageOK=x=>typeof x==='string'&&x.length<1500000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x);
export async function makeServer({dataDir=path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'.local','share'),'cvb'),port=3210,lessonLifetimeMs=7200000}={}){
 await mkdir(dataDir,{recursive:true});
 // Preserve a previously configured class and icon library after the product rename.
 if(process.env.LOCALAPPDATA&&dataDir===path.join(process.env.LOCALAPPDATA,'cvb')){
  for(const name of ['klas.json','iconen.json']){
   try{await readFile(path.join(dataDir,name));}catch(e){if(e.code!=='ENOENT')throw e;try{const legacy=await readFile(path.join(process.env.LOCALAPPDATA,'KringCheck',name));await writeFile(path.join(dataDir,name),legacy,{flag:'wx'});}catch(old){if(!['ENOENT','EEXIST'].includes(old.code))throw old;}}
  }
 }
 let roster=[];try{roster=JSON.parse(await readFile(path.join(dataDir,'klas.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const state=createState(roster),secret=nonce();let authCookie=nonce(),revision=0;
 const expire=()=>{if(state.session&&Date.now()>=state.expiresAt){act(state,'end');state.expiresAt=null;revision++;}};
 const expiryTimer=setInterval(expire,Math.min(1000,lessonLifetimeMs));expiryTimer.unref();
 const addresses=Object.values(os.networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal).map(a=>a.address);
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  expire();
  const url=new URL(req.url,'http://localhost');
  const loopback=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  const teacher=loopback&&req.headers.cookie?.split('; ').includes('kringteacher='+authCookie);
  const json=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value));};
  try{
   if(url.pathname==='/login'){
    if(!loopback||url.searchParams.get('key')!==secret)return json(403,{error:'Alleen de leerkracht op deze laptop kan inloggen.'});
    res.writeHead(302,{'Set-Cookie':`kringteacher=${authCookie}; HttpOnly; SameSite=Strict; Path=/`,'Location':'/app.html?role=teacher'});return res.end();
   }
   if(url.pathname.startsWith('/api/')){
    const role=url.pathname.split('/')[2];
    if(role==='teacher'&&!teacher)return json(403,{error:'Leerkrachttoegang vereist op de laptop.'});
    if(!['teacher','pupil'].includes(role))return json(404,{error:'Niet gevonden.'});
    if(role==='pupil'&&(!state.session||req.headers['x-session']!==state.session))return json(410,{error:'Deze les is beëindigd. Scan de nieuwe QR-code.'});
    const token=String(req.headers['x-device']||'');
    if(role==='pupil'&&!/^[a-zA-Z0-9-]{20,100}$/.test(token))return json(400,{error:'Ongeldige iPad-koppeling.'});
    if(req.method==='GET'&&url.pathname==='/api/teacher/icons'){
     let icons=[];try{icons=JSON.parse(await readFile(path.join(dataDir,'iconen.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
     return json(200,{icons});
    }
    if(req.method==='GET'){
     const tag='"'+revision+'"';res.setHeader('ETag',tag);
     if(req.headers['if-none-match']===tag){res.writeHead(304);return res.end();}
     return json(200,role==='teacher'?{...state,addresses,port:server.address().port}:pupilView(state,token));
    }
    if(req.method!=='POST')return json(405,{error:'Ongeldige methode.'});
    if(req.headers.origin!==`http://${req.headers.host}`)return json(403,{error:'Andere oorsprong geweigerd.'});
    if(req.headers['content-type']!=='application/json')return json(415,{error:'JSON vereist.'});
    let chunks=[],length=0;for await(const chunk of req){length+=chunk.length;if(length>7000000)return json(413,{error:'Bestand te groot.'});chunks.push(chunk);}
    const {action,payload={}}=JSON.parse(Buffer.concat(chunks).toString());
    const allowed=role==='teacher'?['start','end','round','key','grade','release','roster','extend','camera']:['claim','answer','draft'];
    if(!allowed.includes(action))return json(403,{error:'Niet toegestaan.'});
    if(action==='roster'){
     if(state.session)throw Error('Beëindig eerst de les om de klaslijst te wijzigen.');
     if(!Array.isArray(payload.roster)||payload.roster.length>50)throw Error('Maximaal 50 leerlingen.');
     const ids=new Set();const clean=payload.roster.map(p=>{if(typeof p.id!=='string'||ids.has(p.id)||!p.id.match(/^[\w-]{1,80}$/)||typeof p.name!=='string'||!p.name.trim()||p.name.length>40)throw Error('Ongeldige leerling.');ids.add(p.id);if(p.image&&!imageOK(p.image))throw Error('Gebruik een PNG-, JPG- of WebP-plaatje.');return {id:p.id,name:p.name.trim(),icon:typeof p.icon==='string'?p.icon.slice(0,8):'🌻',...(p.image?{image:p.image}:{})};});
     await writeFile(path.join(dataDir,'klas.json'),JSON.stringify(clean));state.roster=clean;
    }else{
     if(action==='round'&&payload.images?.some(x=>x&&!imageOK(x)))throw Error('Ongeldig antwoordplaatje.');
     if(action==='extend'){if(!state.session||![30,60].includes(payload.minutes))return json(400,{error:'Kies een actieve les en 30 of 60 minuten.'});state.expiresAt+=payload.minutes*60000;revision++;return json(200,{ok:true});}
     if(action==='start'){if(state.session)throw Error('Er is al een les actief.');payload.session=nonce();state.expiresAt=Date.now()+lessonLifetimeMs;}
     act(state,action,payload,token);
    }
    revision++;return json(200,{ok:true});
   }
   const name=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
   const filename=path.resolve(root,'public',name);
   if(!filename.startsWith(path.join(root,'public')+path.sep))return json(403,{error:'Niet toegestaan.'});
   const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.zip':'application/zip','.txt':'text/plain'};
   const contents=await readFile(filename);res.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream'});res.end(contents);
  }catch(e){json(e.code==='ENOENT'?404:400,{error:e.code==='ENOENT'?'Niet gevonden.':e.message});}
 });
 server.on('close',()=>{clearInterval(expiryTimer);act(state,'end');});
 return {server,state,secret,dataDir,listen:()=>new Promise(resolve=>server.listen(port,'0.0.0.0',resolve))};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const app=await makeServer({port:Number(process.env.PORT||3210)});await app.listen();
 const login=`http://localhost:${app.server.address().port}/login?key=${app.secret}`;
 console.log(`cvb is gestart.\nKlaslijst: ${app.dataDir}\nOpen op deze laptop:\n${login}\nSluiten: Ctrl+C. Antwoorden worden niet opgeslagen.`);
 if(process.argv.includes('--open')){const {spawn}=await import('node:child_process');spawn('rundll32.exe',['url.dll,FileProtocolHandler',login],{windowsHide:true,stdio:'ignore'});}
}
