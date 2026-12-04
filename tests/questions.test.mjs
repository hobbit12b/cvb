import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createState,act,pupilView,summary} from '../public/core.js';
import {writeQuestionFile,readQuestionFile} from '../public/questions.js';
const im='data:image/jpeg;base64,AAAA';
test('question file round trip retains all five answer forms and settings without class data',()=>{
 const questions=[{type:'choice',count:3,images:[im],shuffle:true},{type:'numbers',count:3,numbers:[0,5,9],shuffle:true},{type:'blocks',count:20},{type:'draw',count:20},{type:'photo',cameraEnabled:true,count:20,maxPhotos:5}].map(q=>({...q,prompt:'Testvraag',answers:{private:'do not export'}}));
 const text=writeQuestionFile(questions),loaded=readQuestionFile(text);
 assert.equal(loaded.length,5);assert.deepEqual(loaded[1].numbers,[0,5,9]);assert.equal(loaded[4].maxPhotos,5);assert.deepEqual(loaded[0].images,[im]);assert.equal(loaded[0].shuffle,true);assert.ok(!text.includes('do not export'));
 assert.throws(()=>readQuestionFile('{"format":"wrong"}'),/cvb/);
 assert.throws(()=>writeQuestionFile([{type:'photo',cameraEnabled:true,count:20,prompt:'x',maxPhotos:6}]),/1 tot 5/);
 assert.throws(()=>writeQuestionFile([{type:'numbers',count:3,prompt:'x',numbers:[1,1,3]}]),/verschillende/);
});
test('number option identity, correction, unknown and next round',()=>{
 const s=createState([{id:'a',name:'A'}]);act(s,'start',{session:'x'});act(s,'claim',{id:'a'},'dev');act(s,'round',{type:'numbers',count:3,numbers:[0,5,9],shuffle:true});
 assert.deepEqual(pupilView(s,'dev').round.numbers,[0,5,9]);act(s,'answer',{round:1,value:1},'dev');act(s,'key',{key:1});assert.equal(summary(s).good.length,1);act(s,'key',{key:2});assert.equal(summary(s).good.length,0);act(s,'present',{id:'a',round:1});assert.equal(s.presentation.numbers[s.presentation.value],5);
 act(s,'round',{...s.round});assert.equal(s.round.key,null);act(s,'answer',{round:2,value:'unknown'},'dev');assert.equal(summary(s).received.length,1);
});
test('photo series limit, drafts, one submission, presentation and history',()=>{
 const s=createState([{id:'a',name:'A'}]);act(s,'start',{session:'x'});act(s,'claim',{id:'a'},'dev');act(s,'round',{type:'photo',cameraEnabled:true,count:20,maxPhotos:5});const photos=Array(5).fill(im);
 assert.throws(()=>act(s,'draft',{round:1,value:photos,seq:1},'dev'),/Foto alleen/);assert.equal(summary(s).received.length,0);assert.equal(s.drafts.a,undefined);assert.equal(pupilView(s,'dev').drafts,undefined);
 assert.throws(()=>act(s,'answer',{round:1,value:[...photos,im]},'dev'),/fotoserie/);act(s,'answer',{round:1,value:photos},'dev');act(s,'answer',{round:1,value:[im]},'dev');assert.equal(s.answers.a.value.length,5);assert.equal(summary(s).received.length,1);act(s,'present',{id:'a',round:1});assert.deepEqual(s.presentation.value,photos);
 act(s,'round',{type:'photo',cameraEnabled:true,count:20,maxPhotos:1});assert.equal(s.history[0].answers.a.value.length,5);assert.throws(()=>act(s,'answer',{round:2,value:[im,im]},'dev'),/fotoserie/);act(s,'answer',{round:2,value:im},'dev');act(s,'end');assert.deepEqual(s.answers,{});assert.deepEqual(s.history,[]);
});
