// Client timers clear UI; only the server authorizes access and expiry.
export function remainingMs(expiresAt,serverNow){return Math.max(0,Number(expiresAt)-Number(serverNow));}
export function expiryWarning(remaining){return remaining>0&&remaining<=300000;}
export function clearLessonStorage(storage,session){if(session)storage.removeItem('kring-device-'+session);}
export const endedMarkup=`<main class="lesson-ended"><div class="close-instruction" aria-hidden="true"><div class="illustrated-tab"><span></span><i>×</i></div><div class="pointing-hand">☝</div></div><h1>De les is afgelopen!</h1><p>Tik op het kruisje om het tabblad te sluiten.</p></main>`;
