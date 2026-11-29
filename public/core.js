export const names=['Ada','Bo','Cato','Daan','Evi','Finn','Guus','Hana','Iris','Jip','Kiki','Lars','Mila','Noor','Otis','Pim','Quinn','Roos','Sem','Tess','Yara','Zef'];
export const icons=['🌻','🐳','🍓','🐢','🦋','🍎','🚲','🌈','🐝','🚀','🐸','🍐','🌷','🦊','🐙','🐧','⭐','🐞','⛵','🍒','🦁','🌙'];
export const demoRoster=()=>names.map((name,i)=>({id:String(i+1),name,icon:icons[i]}));
export function createState(roster=[]){return {roster,session:null,round:null,claims:{},answers:{},drafts:{},history:[],presentation:null,sequence:0};}
export function act(s,action,p={},token=''){
 if(action==='start'){s.session=p.session;s.round=null;s.answers={};s.claims={};s.drafts={};s.history=[];s.presentation=null;return;}
 if(action==='end'){s.session=null;s.round=null;s.answers={};s.claims={};s.drafts={};s.history=[];s.presentation=null;return;}
 if(!s.session)throw Error('De les is beëindigd.');
 if(action==='claim'){
  if(!s.roster.some(x=>x.id===p.id))throw Error('Onbekende leerling.');
  const previous=Object.entries(s.claims).find(([,v])=>v===token);
  if(previous&&previous[0]!==p.id)throw Error('Deze iPad is al gekoppeld.');
  if(s.claims[p.id]&&s.claims[p.id]!==token)throw Error('Deze naam is al gekozen. Vraag de leerkracht om hulp.');
  s.claims[p.id]=token;return;
 }
 if(action==='release'){if(s.presentation?.student===p.id)s.presentation=null;delete s.claims[p.id];delete s.answers[p.id];if(s.drafts)delete s.drafts[p.id];return;}
 if(action==='round'){
  if(!['blocks','choice','draw','photo'].includes(p.type))throw Error('Ongeldige antwoordvorm.');
  const count=Number(p.count);
  if(!Number.isInteger(count)||count<2||count>(p.type==='choice'?4:40))throw Error('Kies een geldig aantal.');
  if(s.round){const wrongIds=Object.keys(s.answers).filter(id=>['draw','photo'].includes(s.round.type)?s.answers[id].grade==='wrong':s.round.key!==null&&s.answers[id].value!=='unknown'&&s.answers[id].value!==s.round.key);(s.history??=[]).push({round:structuredClone(s.round),answers:structuredClone(s.answers),present:Object.keys(s.claims),wrongIds});}
  s.round={id:++s.sequence,type:p.type,count,key:null,shuffle:!!p.shuffle,images:(p.images||[]).slice(0,4),prompt:String(p.prompt||'').slice(0,300)};s.answers={};s.drafts={};s.presentation=null;return;
 }
 if(!s.round)throw Error('Er is nog geen vraag.');
 if(action==='present'){
  if(p.id===null){s.presentation=null;return;}
  const source=p.round===s.round.id?s:(s.history||[]).find(h=>h.round.id===p.round);
  const person=s.roster.find(x=>x.id===p.id),answer=source?.answers?.[p.id]||source?.drafts?.[p.id];
  if(!person||!answer)throw Error('Er is nog geen beeld om te tonen.');
  s.presentation={student:p.id,name:person.name,type:source.round.type,value:answer.value,images:source.round.images,round:source.round.id,version:(s.presentation?.version||0)+1};return;
 }
 if(action==='key'){if(p.key!==null&&(!Number.isInteger(p.key)||p.key<0||p.key> (s.round.type==='choice'?s.round.count-1:s.round.count)))throw Error('Ongeldig antwoord.');s.round.key=p.key;return;}
 if(action==='grade'){if(!['good','wrong','unclear','pending'].includes(p.grade)||!s.answers[p.id])throw Error('Ongeldige beoordeling.');s.answers[p.id].grade=p.grade;return;}
 if(action==='answer'||action==='draft'){
  const id=Object.keys(s.claims).find(id=>s.claims[id]===token);
  if(!id)throw Error('Kies opnieuw je naam.');
  if(p.round!==s.round.id)throw Error('De volgende vraag is al begonnen.');
  if(s.answers[id])return;
  if(action==='draft'&&!['draw','photo'].includes(s.round.type))throw Error('Deze antwoordvorm heeft geen live voorbeeld.');
  if(['draw','photo'].includes(s.round.type)){if(typeof p.value!=='string'||p.value.length>1500000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.value))throw Error('Ongeldige afbeelding.');}
  else if(!(s.round.type==='choice'&&p.value==='unknown')&&(!Number.isInteger(p.value)||p.value<0||p.value>(s.round.type==='choice'?s.round.count-1:s.round.count)))throw Error('Ongeldig antwoord.');
  if(action==='draft'){if(!Number.isSafeInteger(p.seq)||p.seq<1)throw Error('Ongeldig voorbeeld.');s.drafts??={};if(p.seq>(s.drafts[id]?.seq||0))s.drafts[id]={value:p.value,seq:p.seq};return;}
  s.answers[id]={value:p.value,grade:'pending'};if(s.drafts)delete s.drafts[id];return;
 }
 throw Error('Onbekende actie.');
}
export function pupilView(s,token,board=false){const id=Object.keys(s.claims).find(id=>s.claims[id]===token);return {...(board?{presentation:s.presentation||null}:{}),session:s.session,roster:s.roster.map(p=>({...p,taken:!!s.claims[p.id]})),me:id||null,round:s.round?{id:s.round.id,type:s.round.type,count:s.round.count,shuffle:s.round.shuffle,images:s.round.images,prompt:s.round.prompt||''}:null,sent:!!s.answers[id]};}
export function summary(s){const present=s.roster.filter(p=>s.claims[p.id]);const received=s.roster.filter(p=>s.answers[p.id]);const good=received.filter(p=>['draw','photo'].includes(s.round?.type)?s.answers[p.id].grade==='good':s.round?.key!==null&&s.answers[p.id].value===s.round?.key);return {present,received,good,waiting:present.filter(p=>!s.answers[p.id]),absent:s.roster.filter(p=>!s.claims[p.id])};}
