$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$file=Join-Path $root 'public/app.js'
$s=[IO.File]::ReadAllText($file)
$s=$s.Replace("const q=new URLSearchParams(location.search)","const CLOUD='https://cvb-klas.dennisdelphine.chatgpt.site';`nconst q=new URLSearchParams(location.search)")
$s=$s.Replace("const deviceKey=", "if(!demo&&location.hostname!==new URL(CLOUD).hostname)location.replace(CLOUD+'/app.html'+location.search);`nconst localRoster=()=>JSON.parse(localStorage.getItem('cvb-class')||'[]');`nconst deviceKey=")
$s=$s.Replace("if(demo){const bridge=", "if(!demo&&role==='teacher'&&action==='roster'){localStorage.setItem('cvb-class',JSON.stringify(payload.roster));return {ok:true};}`n if(!demo&&role==='teacher'&&action==='start')payload={...payload,roster:localRoster()};`n if(demo){const bridge=")
$s=$s.Replace("if(!action)responseTag=r.headers.get('ETag')||'';return result;", "if(!action){responseTag=r.headers.get('ETag')||'';if(role==='teacher'&&!result.session)result.roster=localRoster();}return result;")
$s=$s.Replace("}catch(e){toast(e.message);}};", "}catch(e){toast(e.message);}};")
$start=$s.IndexOf('function showBoard(){')
$end=$s.IndexOf('async function readImage(', $start)
if($start -lt 0 -or $end -lt 0){throw 'showBoard ontbreekt'}
$board=@'
function showBoard(){if(demo){modal('<h2>Digibord in je echte klas</h2><p>In de browserklas verschijnt hier één QR-code. In de demo kun je de leerling-iPad gebruiken.</p>');return;}
 const link=new URL('app.html',location.href);link.search='role=board&session='+state.session;
 modal(`<h2>Toon alleen de QR-code</h2><p>Open de aparte digibordweergave. De kinderen scannen de code en kiezen hun naam. Projecteer alleen dit venster.</p><a class="button primary" href="${link.href}" target="_blank" rel="noopener">Open digibordweergave</a>`);
}
'@
$s=$s.Substring(0,$start)+$board+"`n"+$s.Substring($end)
$from="try{const response=await fetch('api/teacher/icons');if(!response.ok)throw Error('Iconenbibliotheek niet bereikbaar.');iconLibrary=(await response.json()).icons;}catch(e){toast(e.message);iconLibrary=[];}"
if(-not $s.Contains($from)){throw 'Bibliotheekblok ontbreekt'}
$s=$s.Replace($from,"iconLibrary=JSON.parse(localStorage.getItem('cvb-icons')||'[]');")
$s=$s.Replace('Alleen op deze laptop opgeslagen, buiten OneDrive. Gebruik voornamen en je eigen klasiconen.','Bewaard in deze leerkrachtbrowser. Tijdens de les zijn voornamen en gekozen iconen tijdelijk online beschikbaar voor je leerlingen.')
$s=$s.Replace('<div id="rosterrows"></div>','<label class="button" for="importicons">▣ Importeer pictogrammenbibliotheek</label><input id="importicons" type="file" accept="application/json,.json" hidden><p class="subtle">Kies een cvb-iconen.json-bestand. De bibliotheek blijft in deze browser.</p><div id="rosterrows"></div>')
$s=$s.Replace("const rows=()=>{d.querySelector", @'
 d.querySelector('#importicons').onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>4000000)throw Error('Kies een iconenbestand van maximaal 4 MB.');const list=JSON.parse(await f.text());if(!Array.isArray(list)||list.length>100||list.some(p=>!p.id||typeof p.image!=='string'||p.image.length>1500000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.image)))throw Error('Ongeldig iconenbestand.');localStorage.setItem('cvb-icons',JSON.stringify(list));iconLibrary=list;toast(list.length+' pictogrammen klaar om te kiezen.');}catch(err){toast(err.message);}};
 const rows=()=>{d.querySelector
'@)
$s=$s.Replace('Klaslijst opgeslagen op deze laptop.','Klaslijst opgeslagen in deze browser.')
$s=$s.Replace("e.status===403&&role==='teacher'", "(e.status===401||e.status===403)&&role==='teacher'")
$from=@'
app.innerHTML='<main class="guide"><h1>Open cvb op je laptop</h1><p>Gebruik Start-cvb.cmd. De beveiligde leerkrachtlink opent vanzelf op de laptop. Gebruik op de iPad de QR-code.</p><a href="./">Naar de startpagina</a></main>'
'@
$to=@'
app.innerHTML='<main class="guide"><h1>Welkom bij cvb</h1><p>Meld je als leerkracht aan met je ChatGPT-account. Leerlingen hoeven geen account: zij gebruiken de QR-code van jouw les.</p><a class="button primary" href="/signin-with-chatgpt?return_to=%2Fapp.html%3Frole%3Dteacher" target="_top">Aanmelden als leerkracht</a><p class="fine">Alleen je browser nodig. Geen installatie. Internet is nodig tijdens de les.</p><a href="app.html?demo=1">Eerst de demo proberen</a></main>'
'@
$s=$s.Replace($from,$to)
[IO.File]::WriteAllText($file,$s)
$file=Join-Path $root 'public/index.html';$s=[IO.File]::ReadAllText($file)
$s=$s.Replace('href="downloads/cvb-school.zip" download>↓ Download voor school','href="https://cvb-klas.dennisdelphine.chatgpt.site/app.html?role=teacher">Open mijn klas')
$s=$s.Replace('Jouw laptop. Jullie netwerk.','Jouw klas. Gewoon in de browser.')
$s=$s.Replace('De klasversie draait op je Windows-laptop. De iPads doen mee via één QR-code. Na installatie is geen internet nodig.','Open cvb op je laptop en laat de iPads meedoen via één QR-code. Geen installatie of Node.js op jouw computer. Internet is nodig tijdens de les.')
$s=$s.Replace('Lees de installatie en handleiding','Lees de handleiding en privacy')
[IO.File]::WriteAllText($file,$s)
