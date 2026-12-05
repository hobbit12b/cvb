// A single expiry column is authoritative. Never refresh it during normal traffic.
export const LESSON_MS=2*60*60*1000;
export const SQL_NOW="CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)";
// Sites currently has no verified independent minute trigger. This explicit
// release mode cleans new lessons on requests; it makes no idle-cleanup or
// backup-restore guarantee. Strict mode remains the default for other hosts.
export function lifecycleEpoch(env){return env.LIFECYCLE_MODE==='interactive'?'sites-interactive-v1':typeof env.LIFECYCLE_EPOCH==='string'&&/^[a-zA-Z0-9_-]{16,100}$/.test(env.LIFECYCLE_EPOCH)?env.LIFECYCLE_EPOCH:null;}
export async function cleanupReady(env){if(env.LIFECYCLE_MODE==='interactive')return true;const epoch=lifecycleEpoch(env);if(!epoch)return false;const row=await env.DB.prepare('SELECT completed FROM privacy_maintenance WHERE epoch=?').bind(epoch).first();return !!row&&row.completed<=Date.now()&&Date.now()-row.completed<=60000;}
export async function cleanupExpired(env,recordHeartbeat=false){
 const epoch=lifecycleEpoch(env);if(!epoch)throw Error('LIFECYCLE_NOT_CONFIGURED');
 // Legacy rows are deliberately excluded pending the separately approved migration plan.
 // DELETE cascades answers and drafts in the same transaction, including presentation copies in state.
 let last;
 for(let attempt=0;attempt<3;attempt++)try{
  const statements=[env.DB.prepare(`DELETE FROM sessions WHERE lifecycle_epoch=? AND expires<=${SQL_NOW}`).bind(epoch)];
  if(recordHeartbeat)statements.push(env.DB.prepare(`INSERT INTO privacy_maintenance(epoch,completed) VALUES(?,${SQL_NOW}) ON CONFLICT(epoch) DO UPDATE SET completed=excluded.completed`).bind(epoch));
  const result=await env.DB.batch(statements);
  return {deleted:result[0].meta.changes};
 }catch{last=Error('CLEANUP_FAILED');}
 // Do not swallow failure: the scheduler must record failure and call again next minute.
 throw last;
}
