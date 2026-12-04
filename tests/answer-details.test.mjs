import {test} from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './support/db.mjs';
import {blockPattern} from '../public/answer-view.js';
import {readFileSync} from 'node:fs';
const imageA='data:image/png;base64,AAAA',imageB='data:image/png;base64,BBBB';
async function start(h){await h.call('teacher','start');return (await h.call('teacher')).data;}
test('blocks retain actual cells and row layout through SQL, grades, history and board',async()=>{
 const h=await harness();try{const s=await start(h),id=s.roster[0].id;
 await h.call('pupil','claim',{id});await h.call('teacher','round',{type:'blocks',count:20});
 assert.equal((await h.call('pupil','answer',{round:1,value:3,cells:[12,0,7],columns:5})).status,200);
 await h.call('pupil','answer',{round:1,value:1,cells:[1],columns:5});
 await h.call('teacher','key',{key:3});
 let t=(await h.call('teacher')).data;assert.equal(t.answers[id].value,3);assert.deepEqual(t.answers[id].cells,[0,7,12]);assert.equal(t.answers[id].columns,5);
 await h.call('teacher','round',{type:'choice',count:3});await h.call('teacher','present',{id,round:1});
 let board=(await h.call('board')).data;assert.deepEqual(board.presentation.cells,[0,7,12]);assert.equal(board.presentation.count,20);assert.equal(board.presentation.columns,5);
 assert.equal((await h.call('pupil')).data.presentation,undefined);
 await h.call('teacher','end');assert.equal((await h.call('board')).status,410);
 }finally{await h.close();}
});
test('blocks reject forged positions and accept intentional empty field',async()=>{
 const h=await harness();try{const s=await start(h);await h.call('pupil','claim',{id:s.roster[0].id});await h.call('teacher','round',{type:'blocks',count:20});
 for(const p of [{value:2,cells:[0,0],columns:5},{value:1,cells:[20],columns:5},{value:2,cells:[1],columns:5},{value:1,cells:[1],columns:0},{value:1,cells:[1.5],columns:5}])assert.equal((await h.call('pupil','answer',{round:1,...p})).status,400);
 assert.equal((await h.call('pupil','answer',{round:1,value:0,cells:[],columns:5})).status,200);
 const a=(await h.call('teacher')).data.answers[s.roster[0].id];assert.equal(a.value,0);assert.deepEqual(a.cells,[]);
 const html=blockPattern(a,20);assert.equal((html.match(/<i /g)||[]).length,20);assert.equal((html.match(/class="filled"/g)||[]).length,0);assert.match(html,/0 blokjes/);
 assert.match(blockPattern({value:6},20),/niet beschikbaar/);
 }finally{await h.close();}
});
test('teacher presents full photo series or one photo, including previous rounds; pupil cannot select',async()=>{
 const h=await harness();try{const s=await start(h),id=s.roster[0].id;await h.call('pupil','claim',{id});await h.call('teacher','round',{type:'photo',count:20,maxPhotos:5,cameraEnabled:true});await h.call('pupil','answer',{round:1,value:[imageA,imageB]});
 assert.equal((await h.call('pupil','present',{id,round:1,photoIndex:0})).status,403);
 await h.call('teacher','present',{id,round:1});assert.deepEqual((await h.call('board')).data.presentation.value,[imageA,imageB]);
 await h.call('teacher','present',{id,round:1,photoIndex:1});assert.equal((await h.call('board')).data.presentation.value,imageB);
 for(const photoIndex of [-1,2,1.5,'1'])assert.equal((await h.call('teacher','present',{id,round:1,photoIndex})).status,400);
 await h.call('teacher','round',{type:'blocks',count:20});await h.call('teacher','present',{id,round:1,photoIndex:0});assert.equal((await h.call('board')).data.presentation.value,imageA);
 await h.call('teacher','present',{id,round:1,photoIndex:null});assert.deepEqual((await h.call('board')).data.presentation.value,[imageA,imageB]);
 await h.call('teacher','present',{id:null});assert.equal((await h.call('board')).data.presentation,null);
 }finally{await h.close();}
});
test('ended pages never restart polling and restore end screen on browser back',()=>{
 const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(source,/await refresh\(\);if\(!lessonEnded\)pollTimer=setInterval/);
 assert.match(source,/if\(lessonEnded\)\{app.innerHTML=endedMarkup;return;\}/);
 const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
 assert.match(css,/prefers-reduced-motion:reduce/);
});
