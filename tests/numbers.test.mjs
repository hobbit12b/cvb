import {test} from 'node:test';
import assert from 'node:assert/strict';
import {numberRanges,numberLayout,numberGrid,bindNumberSelection} from '../public/numbers.js';
import {validateQuestion,writeQuestionFile,readQuestionFile} from '../public/questions.js';
import {harness} from './support/db.mjs';
function controls(count){const buttons=Array.from({length:count},(_,i)=>({dataset:{numberChoice:String(i)},classList:{toggle(){}},setAttribute(){}}));buttons.push({dataset:{numberChoice:'unknown'},classList:{toggle(){}},setAttribute(){}});const confirm={disabled:true};return {buttons,confirm,root:{querySelectorAll:()=>buttons,querySelector:()=>confirm}};}
for(const rangeMax of numberRanges)for(const includeZero of [false,true])test('numbers '+(includeZero?'0':'1')+'–'+rangeMax+': fixed grid, selection, storage, server and all answers',async()=>{
 const q=validateQuestion({type:'numbers',rangeMax,includeZero,prompt:'Fictieve telvraag',count:3}),expected=Array.from({length:rangeMax+(includeZero?1:0)},(_,i)=>i+(includeZero?0:1));
 assert.deepEqual(q.numbers,expected);assert.equal(new Set(q.numbers).size,expected.length);
 assert.deepEqual(readQuestionFile(writeQuestionFile([q]))[0],q);
 const layout=numberLayout(q);assert.equal(layout.rows,rangeMax===20?2:1);assert.equal(layout.columns,rangeMax===20?(includeZero?11:10):expected.length);
 if(rangeMax===20){for(let n=1;n<=10;n++){const upper=layout.items.find(x=>x.value===n),lower=layout.items.find(x=>x.value===n+10);assert.equal(upper.column,lower.column);assert.equal(upper.row,1);assert.equal(lower.row,2);}if(includeZero)assert.equal(layout.items.some(x=>x.row===2&&x.column===1),false);}
 else assert.ok(layout.items.every(x=>x.row===1));
 assert.equal((numberGrid(q).match(/data-number-choice=/g)||[]).length,expected.length);
 const c=controls(expected.length),sent=[];bindNumberSelection(c.root,{...q,id:1},(value,round)=>sent.push({value,round}));
 for(let i=0;i<expected.length;i++){c.buttons[i].onclick();assert.equal(c.confirm.disabled,false);assert.equal(sent.length,0);}
 c.buttons[0].onclick();c.confirm.onclick();c.confirm.onclick();assert.deepEqual(sent,[{value:0,round:1}]);
 const next=controls(expected.length);bindNumberSelection(next.root,{...q,id:2},()=>assert.fail('stale selection'));next.confirm.onclick();assert.equal(next.confirm.disabled,true);
 const h=await harness();try{await h.call('teacher','start');const state=(await h.call('teacher')).data;await h.call('teacher','round',q);
 const pupilRound=(await h.call('pupil')).data.round;assert.deepEqual(pupilRound.numbers,expected);assert.equal(pupilRound.rangeMax,rangeMax);
 for(let i=0;i<expected.length;i++){const device='number-device-fixture-'+i;await h.call('pupil','claim',{id:state.roster[i].id},{device});assert.equal((await h.call('pupil','answer',{round:1,value:i},{device})).status,200);}
 const t=(await h.call('teacher')).data;for(let i=0;i<expected.length;i++){const answer=t.answers[state.roster[i].id];assert.equal(t.round.numbers[answer.value],expected[i]);}
 await h.call('teacher','round',q);assert.equal((await h.call('pupil','answer',{round:2,value:expected.length},{device:'number-device-fixture-0'})).status,400);
 await h.call('teacher','key',{key:0});await h.call('pupil','answer',{round:2,value:0},{device:'number-device-fixture-0'});const zero=(await h.call('teacher')).data;assert.equal(zero.answers[state.roster[0].id].value,0);assert.equal(zero.round.key,0);
 }finally{await h.close();}
});
test('legacy numeric questions preserve their original options; invalid ranges rejected',()=>{
 const legacy={type:'numbers',count:3,numbers:[0,5,10],prompt:'Oude vraag',shuffle:true};const restored=readQuestionFile(writeQuestionFile([legacy]))[0];assert.deepEqual(restored.numbers,[0,5,10]);assert.equal(restored.rangeMax,undefined);
 assert.throws(()=>validateQuestion({...legacy,rangeMax:19,includeZero:true}),/getalbereik/);
 assert.throws(()=>validateQuestion({...legacy,rangeMax:20,includeZero:'yes'}),/getalbereik/);
 assert.throws(()=>validateQuestion({type:'choice',count:21,prompt:''}),/aantal/);
});
test('legacy shuffled numbers keep stable option identifiers and range layouts never shuffle',()=>{
 const old={id:9,numbers:[0,5,10],shuffle:true};const layout=numberLayout(old,'fictieve-ipad-1');assert.deepEqual(layout.items.map(x=>x.value).sort((a,b)=>a-b),[0,5,10]);for(const item of layout.items)assert.equal(old.numbers[item.index],item.value);assert.deepEqual(layout,numberLayout(old,'fictieve-ipad-1'));
 const range={id:9,rangeMax:20,includeZero:true,numbers:Array.from({length:21},(_,i)=>i),shuffle:true};assert.deepEqual(numberLayout(range,'ipad-a'),numberLayout(range,'ipad-b'));
});
