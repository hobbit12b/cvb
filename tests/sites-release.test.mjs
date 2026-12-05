import {test} from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './support/db.mjs';
import {cleanupExpired} from '../worker/lifecycle.js';

test('Sites interactive mode starts without scheduler, expires and deletes on traffic; strict default stays closed',async()=>{
 const h=await harness();try{
  delete h.env.LIFECYCLE_EPOCH;
  await h.DB.prepare('DELETE FROM privacy_maintenance').run();
  assert.equal((await h.call('teacher','start')).status,503);
  h.env.LIFECYCLE_MODE='interactive';
  assert.equal((await h.call('teacher','start')).status,200);
  const s=(await h.call('teacher')).data;
  await h.call('pupil','claim',{id:s.roster[0].id});
  await h.call('teacher','round',{type:'blocks',count:20});
  await h.call('pupil','answer',{round:1,value:1,cells:[7],columns:5});
  assert.equal((await h.call('teacher')).data.answers[s.roster[0].id].value,1);
  assert.equal((await h.call('teacher','extend',{minutes:30})).status,200);
  assert.equal((await h.DB.prepare('SELECT count(*) n FROM privacy_maintenance').first()).n,0);
  await h.DB.prepare('UPDATE sessions SET expires=? WHERE id=?').bind(Date.now()-1,s.session).run();
  assert.equal((await h.call('pupil')).status,410);
  await cleanupExpired(h.env);
  assert.equal(await h.DB.prepare('SELECT id FROM sessions WHERE id=?').bind(s.session).first(),null);
  assert.equal((await h.DB.prepare('SELECT count(*) n FROM answers WHERE session=?').bind(s.session).first()).n,0);
 }finally{await h.close();}
});

test('Sites release preserves existing sessions and scopes explicit end to selected lesson',async()=>{
 const h=await harness();try{
  h.env.LIFECYCLE_MODE='interactive';delete h.env.LIFECYCLE_EPOCH;
  assert.equal((await h.call('teacher','start')).status,200);
  const s=(await h.call('teacher')).data;
  await h.DB.prepare('UPDATE sessions SET lifecycle_epoch=NULL WHERE id=?').bind(s.session).run();
  await h.DB.prepare('INSERT INTO sessions(id,owner,state,expires) VALUES(?,?,?,?)').bind('untouched-expired-legacy','other-owner','{}',Date.now()-1).run();
  await cleanupExpired(h.env);
  assert.equal((await h.call('teacher')).data.session,s.session);
  assert.equal((await h.call('pupil','claim',{id:s.roster[0].id})).status,200);
  await h.call('teacher','round',{type:'numbers',rangeMax:10,includeZero:true});
  assert.equal((await h.call('pupil','answer',{round:1,value:0})).status,200);
  assert.equal((await h.call('teacher','end')).data.deleted,true);
  assert.equal((await h.call('pupil')).status,410);
  assert.ok(await h.DB.prepare('SELECT id FROM sessions WHERE id=?').bind('untouched-expired-legacy').first());
 }finally{await h.close();}
});
