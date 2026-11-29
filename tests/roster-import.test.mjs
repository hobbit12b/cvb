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
 assert.throws(()=>readRosterRows([['Naam','Picto']]),/Naam leerling/);
});
test('unknown is received once, never correct or counted as a wrong answer in history',()=>{
 const s=createState(demoRoster());act(s,'start',{session:'test'});act(s,'claim',{id:'1'},'a');act(s,'claim',{id:'2'},'b');act(s,'round',{type:'choice',count:3});
 act(s,'answer',{round:1,value:'unknown'},'a');act(s,'answer',{round:1,value:1},'a');act(s,'key',{key:1});
 assert.equal(s.answers['1'].value,'unknown');assert.equal(summary(s).received.length,1);assert.equal(summary(s).good.length,0);assert.deepEqual(summary(s).waiting.map(p=>p.id),['2']);assert.equal(pupilView(s,'a').sent,true);
 act(s,'key',{key:2});assert.equal(summary(s).good.length,0);act(s,'round',{type:'blocks',count:20});assert.deepEqual(s.history[0].wrongIds,[]);assert.throws(()=>act(s,'answer',{round:2,value:'unknown'},'a'),/Ongeldig/);
});
