import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const photoCode=app.slice(app.indexOf('function setupPhoto('),app.indexOf('function setupDrawing('));
function harness(getUserMedia){
 const elements=Object.fromEntries(['camera','photo-status','photo-preview','camera-live','camera-start','shutter','retake','submit','photo-error'].map(id=>[id,{hidden:false,disabled:false,readyState:3,videoWidth:1280,videoHeight:720,play:async()=>{}}]));
 const drafts=[],answers=[],events=new Map();const context=vm.createContext({state:{round:{id:1},sent:false},demo:false,drawCleanup:()=>{},navigator:{mediaDevices:{getUserMedia}},document:{getElementById:id=>elements[id],createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},drawImage(){}}),toDataURL:()=> 'data:image/jpeg;base64,AAAA'}),addEventListener:(k,f)=>events.set(k,f),removeEventListener:k=>events.delete(k)},window:{addEventListener:(k,f)=>events.set(k,f),removeEventListener:k=>events.delete(k)},queueDraft:(value,round)=>drafts.push({value,round}),submit:(value,round)=>answers.push({value,round}),toast:()=>{}});
 vm.runInContext(photoCode+'; setupPhoto(1);',context);return {elements,drafts,answers,events,context};
}
test('camera closes on capture and only confirm submits the captured image',async()=>{
 let stops=0;const h=harness(async()=>({getTracks:()=>[{stop(){stops++;}}]}));
 await h.elements['camera-start'].onclick();assert.equal(h.elements.shutter.hidden,false);
 h.elements.shutter.onclick();assert.equal(stops,1);assert.equal(h.drafts.length,1);assert.equal(h.answers.length,0);assert.equal(h.elements.submit.hidden,false);assert.equal(h.elements.retake.hidden,false);
 h.elements.submit.onclick();assert.deepEqual(h.answers,h.drafts);h.context.drawCleanup();assert.equal(h.events.size,0);
});
test('late camera permission cannot reopen camera after a new round or removal',async()=>{
 let resolve,stops=0;const h=harness(()=>new Promise(r=>{resolve=r;}));const opening=h.elements['camera-start'].onclick();h.context.drawCleanup();resolve({getTracks:()=>[{stop(){stops++;}}]});await opening;
 assert.equal(stops,1);assert.equal(h.elements['camera-live'].srcObject,null);assert.equal(h.drafts.length,0);assert.equal(h.answers.length,0);
});
