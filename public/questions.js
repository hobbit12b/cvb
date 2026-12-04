import {act,createState} from './core.js';
export function validateQuestion(value){
 if(!value||typeof value!=='object')throw Error('Ongeldige vraag.');
 if(typeof value.prompt!=='string'||value.prompt.length>300)throw Error('Gebruik een vraagtekst van maximaal 300 tekens.');
 if(!Array.isArray(value.images||[])||(value.images||[]).length>4||(value.images||[]).some(x=>typeof x!=='string'||x.length>1500000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x)))throw Error('Ongeldige antwoordplaatjes.');
 const s=createState();act(s,'start',{session:'validate'});act(s,'round',value);
 const {type,count,numbers,maxPhotos,shuffle,images,prompt}=s.round;
 return {type,count,numbers,maxPhotos,shuffle,images,prompt,...(s.round.rangeMax!==undefined?{rangeMax:s.round.rangeMax,includeZero:s.round.includeZero}:{})};
}
export function readQuestionFile(text){
 if(text.length>8000000)throw Error('Het vragenbestand is te groot (maximaal 8 MB).');
 let data;try{data=JSON.parse(text);}catch{throw Error('Dit is geen geldig cvb-vragenbestand.');}
 if(data?.format!=='cvb-vragen'||data.version!==1||!Array.isArray(data.questions)||!data.questions.length||data.questions.length>100)throw Error('Kies een cvb-vragenbestand met 1 tot 100 vragen.');
 return data.questions.map(validateQuestion);
}
export function writeQuestionFile(questions){
 if(!questions.length||questions.length>100)throw Error('Kies 1 tot 100 vragen.');
 const text=JSON.stringify({format:'cvb-vragen',version:1,questions:questions.map(validateQuestion)},null,2);
 if(text.length>8000000)throw Error('Bewaar kleinere sets vragen (maximaal 8 MB).');
 return text;
}
