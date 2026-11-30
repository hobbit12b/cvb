import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {readRosterRows,selectRosterGroup} from '../public/roster-import.js';
import {act,createState,demoRoster,summary,pupilView} from '../public/core.js';
const rows=[['Naam leerling','Pictonummer','Picto','Groep 1','Groep 2','Groep 1-2'],['Voorbeeld A',34,'beer','x','','x'],['Voorbeeld B',18,'raket','','x','x']];
test('Excel import uses named columns, icon numbers and selected group',async()=>{
 const context=vm.createContext({});vm.runInContext(await readFile(new URL('../public/vendor/xlsx.mini.min.js',import.meta.url),'utf8'),context);
 const x=context.XLSX,book=x.utils.book_new();x.utils.book_append_sheet(book,x.utils.aoa_to_sheet(rows),'Blad1');
 const reopened=x.read(x.write(book,{type:'base64',bookType:'xlsx'}),{type:'base64'});
 const actual=JSON.parse(JSON.stringify(x.utils.sheet_to_json(reopened.Sheets.Blad1,{header:1,defval:''})));
 const parsed=readRosterRows(actual);assert.equal(parsed.pupils.length,2);
 assert.deepEqual(selectRosterGroup(parsed,'Groep 1').map(p=>[p.name,p.number]),[['Voorbeeld A',34]]);
 assert.equal(selectRosterGroup(parsed,'Groep 1-2').length,2);
 assert.throws(()=>readRosterRows([rows[0],['Naam',43]]),/Rij 2/);
 assert.throws(()=>readRosterRows([['Naam','Picto']]),/geen leerlingen/);
});
test('school layout: 23 pupils, independent group crosses and one missing icon',async()=>{
 const rows=JSON.parse(await readFile(new URL('./fixtures/roster-anonymous.json',import.meta.url),'utf8'));
 const parsed=readRosterRows(rows);
 assert.equal(parsed.pupils.length,23);
 assert.equal(selectRosterGroup(parsed,'Groep 1').length,12);
 assert.equal(selectRosterGroup(parsed,'Groep 2').length,11);
 assert.equal(selectRosterGroup(parsed,'Groep 1-2').length,23);
 assert.equal(parsed.pupils.filter(p=>p.number===null).length,1);
 assert.equal(parsed.pupils[8].number,null);
 assert.equal(parsed.pupils[0].number,34);
 const varied=readRosterRows([['Naam','Icoon','','1','2','1-2'],['A','','','×','','X'],['B',2,'','','✕',''],['C',3,'','','','☒']]);
 assert.deepEqual(selectRosterGroup(varied,'Groep 1').map(p=>p.name),['A']);
 assert.deepEqual(selectRosterGroup(varied,'Groep 2').map(p=>p.name),['B']);
 assert.deepEqual(selectRosterGroup(varied,'Groep 1-2').map(p=>p.name),['A','C']);
 assert.equal(readRosterRows([['Zonder kop',4,'','x','','x']]).pupils.length,1);
});
test('unknown is received once, never correct or counted as a wrong answer in history',()=>{
 const s=createState(demoRoster());act(s,'start',{session:'test'});act(s,'claim',{id:'1'},'a');act(s,'claim',{id:'2'},'b');act(s,'round',{type:'choice',count:3});
 act(s,'answer',{round:1,value:'unknown'},'a');act(s,'answer',{round:1,value:1},'a');act(s,'key',{key:1});
 assert.equal(s.answers['1'].value,'unknown');assert.equal(summary(s).received.length,1);assert.equal(summary(s).good.length,0);assert.deepEqual(summary(s).waiting.map(p=>p.id),['2']);assert.equal(pupilView(s,'a').sent,true);
 act(s,'key',{key:2});assert.equal(summary(s).good.length,0);act(s,'round',{type:'blocks',count:20});assert.deepEqual(s.history[0].wrongIds,[]);assert.throws(()=>act(s,'answer',{round:2,value:'unknown'},'a'),/Ongeldig/);
});

test('indelingen follow workbook headers and independent crosses',()=>{
 const parsed=readRosterRows([['Naam','Pictonummer','','Rekenen','Taal','','Extra instructie'],['A',1,'','x','','','x'],['B',2,'','','x','','x']]);
 assert.deepEqual(parsed.groups,['Rekenen','Taal','Extra instructie']);
 assert.deepEqual(selectRosterGroup(parsed,'Rekenen').map(p=>p.name),['A']);
 assert.deepEqual(selectRosterGroup(parsed,'Extra instructie').map(p=>p.name),['A','B']);
 assert.throws(()=>readRosterRows([['Naam','Picto','','Groep 1','1'],['A',1]]),/eigen kolomnaam/);
});

test('import waits for explicit grouping, previews names and resets on worksheet change',async()=>{
 const source=await readFile(new URL('../public/app.js',import.meta.url),'utf8');
 const functionText=source.slice(source.indexOf('async function importRosterFile'),source.indexOf("import {readRosterRows"));
 const nodes=Object.fromEntries(['#import-sheet','#import-preview','#import-group','#import-pupils','#use-roster'].map(k=>[k,{value:'',innerHTML:'',disabled:false}]));
 nodes['#import-sheet'].value='0';nodes['#import-preview'].querySelector=s=>nodes[s];
 Object.defineProperty(nodes['#import-preview'],'innerHTML',{set(){nodes['#import-group'].value='';}});
 let removed=false,rendered=false;const dialog={querySelector:s=>nodes[s],remove(){removed=true;}},parentNodes={'#import-summary':{},'#importroster':{value:'file'}};
 const context=vm.createContext({window:{XLSX:{read:()=>({SheetNames:['Blad1','Blad2'],Sheets:{Blad1:rows,Blad2:rows}}),utils:{sheet_to_json:x=>x}}},modal:()=>dialog,readRosterRows,selectRosterGroup,esc:String,avatar:()=>'',sampleIcons:[{id:'34',image:'a'},{id:'18',image:'b'}],uid:()=>String(Math.random()),toast:message=>{throw Error(message);},draftRoster:null});
 vm.runInContext(functionText,context);
 await context.importRosterFile({name:'test.xlsx',size:10,arrayBuffer:async()=>new ArrayBuffer(0)},{querySelector:s=>parentNodes[s]},()=>{rendered=true;});
 assert.equal(nodes['#use-roster'].disabled,true);
 nodes['#import-group'].value='Groep 2';nodes['#import-group'].onchange();assert.equal(nodes['#use-roster'].disabled,false);assert.match(nodes['#import-pupils'].innerHTML,/Voorbeeld B/);assert.doesNotMatch(nodes['#import-pupils'].innerHTML,/Voorbeeld A/);
 nodes['#import-sheet'].value='1';nodes['#import-sheet'].onchange();assert.equal(nodes['#use-roster'].disabled,true);
 nodes['#import-group'].value='Groep 1-2';nodes['#import-group'].onchange();nodes['#use-roster'].onclick();assert.equal(context.draftRoster.length,2);assert.equal(removed,true);assert.equal(rendered,true);
});
