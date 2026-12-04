export class InputError extends Error {} 
export const names=['Ada','Bo','Cato','Daan','Evi','Finn','Guus','Hana','Iris','Jip','Kiki','Lars','Mila','Noor','Otis','Pim','Quinn','Roos','Sem','Tess','Yara','Zef'];
export const icons=['🌻','🐳','🍓','🐢','🦋','🍎','🚲','🌈','🐝','🚀','🐸','🍐','🌷','🦊','🐙','🐧','⭐','🐞','⛵','🍒','🦁','🌙'];
export const demoRoster=()=>names.map((name,i)=>({id:String(i+1),name,icon:icons[i]}));
export function createState(roster=[]){return {roster,session:null,round:null,claims:{},answers:{},drafts:{},history:[],presentation:null,sequence:0,cameraAllowed:false};}
export function act(s,action,p={},token=''){
 if(action==='start'){s.session=p.session;s.cameraAllowed=false;s.round=null;s.answers={};s.claims={};s.drafts={};s.history=[];s.presentation=null;return;}
 if(action==='end'){s.session=null;s.round=null;s.answers={};s.claims={};s.drafts={};s.history=[];s.presentation=null;return;}
 if(!s.session)throw new InputError('De les is beëindigd.');
 if(action==='camera'){s.cameraAllowed=p.enabled===true;if(s.round?.type==='photo')s.round.cameraEnabled=s.cameraAllowed;s.pupilRevision=(s.pupilRevision||0)+1;return;}
 if(action==='claim'){
  if(!s.roster.some(x=>x.id===p.id))throw new InputError('Onbekende leerling.');
  const previous=Object.entries(s.claims).find(([,v])=>v===token);
  if(previous&&previous[0]!==p.id)throw new InputError('Deze iPad is al gekoppeld.');
  if(s.claims[p.id]&&s.claims[p.id]!==token)throw new InputError('Deze naam is al gekozen. Vraag de leerkracht om hulp.');
  s.claims[p.id]=token;return;
 }
 if(action==='release'){if(s.presentation?.student===p.id)s.presentation=null;delete s.claims[p.id];delete s.answers[p.id];if(s.drafts)delete s.drafts[p.id];return;}
 if(action==='round'){
  if(!['blocks','choice','numbers','draw','photo'].includes(p.type))throw new InputError('Ongeldige antwoordvorm.');
  const isRange=p.type==='numbers'&&p.rangeMax!==undefined;if(isRange&&(![3,5,6,10,12,20].includes(p.rangeMax)||typeof p.includeZero!=='boolean'))throw new InputError('Kies een geldig getalbereik.');
  const count=isRange?p.rangeMax+(p.includeZero?1:0):Number(p.count);
  if(!Number.isInteger(count)||count<2||count>(p.type==='numbers'?(isRange?21:4):p.type==='choice'?4:40))throw new InputError('Kies een geldig aantal.');
  const numbers=p.type==='numbers'?(isRange?Array.from({length:count},(_,i)=>i+(p.includeZero?0:1)):(p.numbers||Array.from({length:count},(_,i)=>i+1))):[];if(p.type==='numbers'&&(!Array.isArray(numbers)||numbers.length!==count||numbers.some(n=>!Number.isInteger(n)||n<0||n>(isRange?20:10))||new Set(numbers).size!==count))throw new InputError('Kies verschillende cijfers/getallen van 0 t/m 10.');const maxPhotos=p.type==='photo'?Number(p.maxPhotos??1):1;if(!Number.isInteger(maxPhotos)||maxPhotos<1||maxPhotos>5)throw new InputError('Kies 1 tot 5 fotos.');if(s.round){const wrongIds=Object.keys(s.answers).filter(id=>['draw','photo'].includes(s.round.type)?s.answers[id].grade==='wrong':s.round.key!==null&&s.answers[id].value!=='unknown'&&s.answers[id].value!==s.round.key);(s.history??=[]).push({round:structuredClone(s.round),answers:structuredClone(s.answers),present:Object.keys(s.claims),wrongIds});}
  s.round={...(isRange?{rangeMax:p.rangeMax,includeZero:p.includeZero}:{}),cameraEnabled:p.type==='photo'&&(s.cameraAllowed||p.cameraEnabled===true),id:++s.sequence,type:p.type,count,numbers,maxPhotos,key:null,shuffle:isRange?false:!!p.shuffle,images:(p.images||[]).slice(0,4),prompt:String(p.prompt||'').slice(0,300)};s.answers={};s.drafts={};s.presentation=null;return;
 }
 if(!s.round)throw new InputError('Er is nog geen vraag.');
 if(action==='present'){
  if(p.id===null){s.presentation=null;return;}
  const source=p.round===s.round.id?s:(s.history||[]).find(h=>h.round.id===p.round);
  const person=s.roster.find(x=>x.id===p.id),answer=source?.answers?.[p.id]||source?.drafts?.[p.id];
  if(!person||!answer)throw new InputError('Er is nog geen beeld om te tonen.');
  let value=answer.value;if(p.photoIndex!==undefined&&p.photoIndex!==null){const photos=Array.isArray(value)?value:[value];if(source.round.type!=='photo'||!Number.isInteger(p.photoIndex)||p.photoIndex<0||p.photoIndex>=photos.length)throw new InputError('Kies een geldige foto.');value=photos[p.photoIndex];}
  s.presentation={count:source.round.count,cells:answer.cells?structuredClone(answer.cells):undefined,columns:answer.columns,photoIndex:p.photoIndex??null,student:p.id,name:person.name,type:source.round.type,numbers:source.round.numbers,value:structuredClone(value),images:source.round.images,round:source.round.id,version:(s.presentation?.version||0)+1};return;
 }
 if(action==='key'){if(p.key!==null&&(!Number.isInteger(p.key)||p.key<0||p.key> (['choice','numbers'].includes(s.round.type)?s.round.count-1:s.round.count)))throw new InputError('Ongeldig antwoord.');s.round.key=p.key;return;}
 if(action==='grade'){if(!['good','wrong','unclear','pending'].includes(p.grade)||!s.answers[p.id])throw new InputError('Ongeldige beoordeling.');s.answers[p.id].grade=p.grade;return;}
 if(action==='answer'||action==='draft'){
  const id=Object.keys(s.claims).find(id=>s.claims[id]===token);
  if(!id)throw new InputError('Kies opnieuw je naam.');
  if(p.round!==s.round.id)throw new InputError('De volgende vraag is al begonnen.');
  if(s.round.type==='photo'&&(!s.round.cameraEnabled||action==='draft'))throw new InputError('Foto alleen versturen na bevestiging en toestemming.');
  if(s.answers[id])return;
  if(action==='draft'&&!['draw'].includes(s.round.type))throw new InputError('Deze antwoordvorm heeft geen live voorbeeld.');
  if(s.round.type==='photo'&&Array.isArray(p.value)){if(!p.value.length||p.value.length>(s.round.maxPhotos||1)||JSON.stringify(p.value).length>600000||p.value.some(x=>typeof x!=='string'||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x)))throw new InputError('Ongeldige fotoserie.');}else if(['draw','photo'].includes(s.round.type)){if(typeof p.value!=='string'||p.value.length>600000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.value))throw new InputError('Ongeldige afbeelding.');}
  else if(!(['choice','numbers'].includes(s.round.type)&&p.value==='unknown')&&(!Number.isInteger(p.value)||p.value<0||p.value>(['choice','numbers'].includes(s.round.type)?s.round.count-1:s.round.count)))throw new InputError('Ongeldig antwoord.');
  if(action==='draft'){if(!Number.isSafeInteger(p.seq)||p.seq<1)throw new InputError('Ongeldig voorbeeld.');s.drafts??={};if(p.seq>(s.drafts[id]?.seq||0))s.drafts[id]={value:p.value,seq:p.seq};return;}
  let pattern={};if(s.round.type==='blocks'&&p.cells!==undefined){if(!Array.isArray(p.cells)||p.cells.length!==p.value||new Set(p.cells).size!==p.cells.length||p.cells.some(i=>!Number.isInteger(i)||i<0||i>=s.round.count)||!Number.isInteger(p.columns)||p.columns<1||p.columns>s.round.count)throw new InputError('Ongeldig blokjespatroon.');pattern={cells:[...p.cells].sort((a,b)=>a-b),columns:p.columns};}
  s.answers[id]={value:p.value,grade:'pending',...pattern};if(s.drafts)delete s.drafts[id];return;
 }
 throw new InputError('Onbekende actie.');
}
export function pupilView(s,token,board=false){const id=Object.keys(s.claims).find(id=>s.claims[id]===token);return {...(board?{presentation:s.presentation||null}:{}),session:s.session,roster:s.roster.map(p=>({...p,taken:!!s.claims[p.id]})),me:id||null,round:s.round?{id:s.round.id,type:s.round.type,count:s.round.count,...(s.round.rangeMax!==undefined?{rangeMax:s.round.rangeMax,includeZero:s.round.includeZero}:{}),numbers:s.round.numbers,maxPhotos:s.round.maxPhotos,cameraEnabled:!!s.round.cameraEnabled,shuffle:s.round.shuffle,images:s.round.images,prompt:s.round.prompt||''}:null,sent:!!s.answers[id]};}
export function summary(s){const present=s.roster.filter(p=>s.claims[p.id]);const received=s.roster.filter(p=>s.answers[p.id]);const good=received.filter(p=>['draw','photo'].includes(s.round?.type)?s.answers[p.id].grade==='good':s.round?.key!==null&&s.answers[p.id].value===s.round?.key);return {present,received,good,waiting:present.filter(p=>!s.answers[p.id]),absent:s.roster.filter(p=>!s.claims[p.id])};}
