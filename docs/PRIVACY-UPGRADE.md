# Privacy- en beveiligingsonderzoek cvb
4 december 2026 · ontwikkeltak codex/privacy-lifecycle

## Status
**Gebouwd en getest, maar nog niet technisch gereed voor productie.** Geen productiepublicatie, nieuwe betaalde dienst, lokale Node-uitvoering of verwijdering van productiegegevens. Uitgangscode: main 56489a145f6c40fc84ead7d195a727b7800785fb. Gecontroleerde Sites-publicatie: versie 11. De ontwikkeltak heeft een testworkflow zonder deployment.

De zelfstandige minuutplanning op de huidige hosting is nog niet aangetoond. Een werkende scheduled-handler in tests bewijst niet dat de host hem uitvoert. Lesgegevens staan bovendien nog leesbaar voor de provider in D1; verwijdering uit de actieve database bewijst geen verwijdering uit herstelpunten. Daarom geen verklaring 'AVG-proof' en geen verzonnen 9/10.

Zie [testbewijs](PRIVACY-TESTRESULTATEN.md) en [migratieplan](MIGRATIE-EN-PUBLICATIE.md). Nieuwe werking hieronder betreft uitsluitend deze ontwikkeltak.

## Architectuur en gegevensstromen
GitHub Pages biedt statische bestanden en een fictieve demo. De echte klas gebruikt cvb-klas.dennisdelphine.chatgpt.site: Sites, een Worker en D1-binding DB. Het manifest heeft geen R2-binding. De gecontroleerde runtimeconfiguratie had geen applicatievariabelen en geen ingestelde Sites-automatiseringen. Een AI-automatisering is geen vervanging voor een betrouwbare minuuttrigger.

~~~mermaid
flowchart LR
 T[Docent met accountcookie] -->|HTTPS beheer en beoordeling| W[Worker]
 P[Leerling met les- en apparaatcode] -->|Keuzes, live tekenbeeld, bevestigde foto| W
 W --> D[(D1)]
 W -->|Bewust gedeeld antwoord| B[Digibord]
 S[Minuutplanning nog te bewijzen] -.-> W
 D --> H[Providerherstelpunten]
~~~

De leerling ziet klasvoornamen/iconen via de geheime leslink, maar geen resultatenlijst. Het digibord toont het bewust gekozen antwoord. HTTPS beschermt het transport, niet tegen toegang door de hostingprovider. Nieuwe QR-links zetten de lescode in het URL-fragment; die wordt niet als paginapad naar de server gestuurd. API-verkeer bevat nog autorisatiecodes. Een gefotografeerde QR geeft tijdens de actieve les leerlingtoegang; dit is geen identiteitscontrole.

| Gegevens | Plaats | Bewaarbeleid nieuwe code |
|---|---|---|
| Account, e-mail, scrypt-hash/salt, herstelcodehash | D1 accounts | Tot bewuste accountverwijdering |
| Inlogtokenhash | D1 account_sessions | Authenticatiesessie 12 uur; intrekken bij uitloggen/herstel |
| Opgeslagen klaslijst, namen, gekozen iconen | D1 accounts.roster | Blijvend; geen lesantwoorden hierin |
| Vragen, antwoordplaatjes, extra iconen, instellingen | Accountgebonden browseropslag/eigen downloads | Bewust bewaren; andere browsers/downloads niet op afstand wissen |
| Actieve klas, claims, leshistorie, digibordkopie | D1 sessions.state | Tot lesafsluiting; vaste eindtijd twee uur tenzij bewust verlengd |
| Antwoorden en beoordelingen | D1 answers | Cascade bij verwijderen sessie |
| Laatste tekenvoorbeeld per leerling/ronde | D1 drafts | Zelfde lesverwijdering |
| Onbevestigde foto's, canvas, herstelbuffer | RAM leerlingbrowser | Niet uploaden; opruimen bij verlaten/afsluiten |
| Willekeurige apparaatcode | localStorage per les | Hervatten na verversen; verwijderen bij leseinde |
| Opruimcontrole | D1 privacy_maintenance | Alleen epoch en laatste geslaagde tijd |
| Logs, replicaties, herstelpunten | Provider | Exacte Sites-termijnen niet vastgesteld |

Geen eigen IndexedDB-, serviceworker- of Cache API-opslag gevonden. Geen tracking, advertenties, AI-verwerking of externe lettertypen toegevoegd. QR-codegenerator, SheetJS, scrypt en pictogrammen zijn gebundeld.

## Gerealiseerd
- Vaste servereindtijd van twee uur. Verkeer, nieuwe rondes en opnieuw verbinden verlengen niet. Alleen eigenaar verlengt bewust met 30/60 minuten.
- Lees- en schrijfaanvragen controleren bevoegdheid en actieve les. SQL-mutaties controleren ook actuele ronde, apparaatclaim en eindtijd op het moment van schrijven.
- Handmatig afsluiten verwijdert de eigen sessierij met afhankelijke antwoorden/concepten. Herhaalbaar; een oude afsluitaanvraag verwijdert geen nieuwere les.
- Zelfstandige scheduled-handler met drie pogingen per uitvoering en zichtbare fout bij blijvend falen. API-verkeer helpt aanvullend opruimen maar kan geen schedulercontrole nabootsen.
- Nieuwe lessen/verlengingen worden geweigerd als de schedulercontrole ontbreekt of meer dan één minuut oud is. Dit is geen garantie van verwijdering binnen een minuut bij hostingstoring.
- Privacycentrum: uitleg, eindtijd/resterende duur, verlengen, afsluiten, cameratoestemming, groepslijst/iconen wissen, accountverwijdering met huidig wachtwoord.
- Camera standaard uit, toestemming per les/vraag. Fotoconcepten serverzijdig geweigerd. Lokale preview, opnieuw maken en verwijderen behouden. Alleen bewust versturen uploadt de serie.
- Foto's via canvas opnieuw gecodeerd/verkleind; oorspronkelijke EXIF/GPS wordt niet gekopieerd. Stream stopt bij preview, verlaten, verbergen en intrekken toestemming. Echte iPad/netwerkcontrole blijft noodzakelijk.
- Live tekenen, definitieve beelden, beoordelingen en historie behouden. Vijf antwoordvormen en getallen 0–10 blijven.
- Willekeurige leerling-ID's per les. Leerlingroutes lezen niet onnodig alle andere antwoorden.
- Browseraanvragen afbreken, late reacties negeren, wachtrijen/tekenbuffers legen bij einde. Andere lessen en opgeslagen vragen behouden.
- window.close() proberen; anders lichtblauw eindscherm met tabbladillustratie, kruisje en rustige wijsvinger. Reduced motion gerespecteerd; geen echte sluitknop.
- Eigen cvb-account vereist voor docent; oude platformheaderfallback verwijderd. Geparametriseerde SQL en generieke serverfouten.
- CSP, frame-beperking, HTTPS/HSTS, no-store en camera/microfoon/geolocatiebeleid aangescherpt.
- Gerichte transacties voor parallelle inzendingen. Grenzen: 200 rondes, circa 100 MB antwoorden/concepten per les, circa 600 KB per beeld/serie, 1,7 MB sessiestaat. Grensmelding voorkomt onbeperkte groei, maar bewijst geen prestaties bij maximale hostbelasting.

## Resterende beperkingen
Een offline/geschorst browserproces kan niet op afstand onmiddellijk zijn RAM wissen. De app bewaart antwoorden niet doelbewust permanent, ruimt bij hervatten op en de server weigert oude inzendingen. Browser/OS kan snapshots, swap of fotobibliotheek bewaren. Geheugen vrijgeven is geen forensisch overschrijven. Afmelding via bestaande polling is niet letterlijk gelijktijdig.

Een gestolen apparaatcode blijft bruikbaar zolang de claim bestaat; de docent kan vrijgeven. Een open docenttabblad op een verloren laptop blijft een risico tot sessie-intrekking. E-mail is een inlognaam zonder verificatie; MFA ontbreekt. Auth-ratelimiting bestaat, maar een volledige gedistribueerde frequentielimiet voor alle leerlingroutes en een onafhankelijke penetratietest ontbreken.

## Hosting, back-ups en herstel
De actuele officiële documentatie zegt het volgende; deze bewijst niet welke interne Sites-variant deze site gebruikt:

- [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/): minuuttrigger en scheduled-handler mogelijk. Nog geen bewezen trigger via de beschikbare Sites-configuratie.
- [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/): standaard zeven dagen herstelgeschiedenis op Free, dertig op Paid. Werkelijk Sites-plan onbekend; dit zijn dus geen vastgestelde cvb-termijnen.
- [D1 Data Security](https://developers.cloudflare.com/d1/reference/data-security/): versleuteling in opslag/transport met providerbeheerde sleutels; geen E2EE.
- [D1 Data Location](https://developers.cloudflare.com/d1/configuration/data-location/): locatie-/jurisdictiekeuze bestaat. Geen bewijs van EU-jurisdictie in de beschikbare projectconfiguratie.
- [Workers-limieten](https://developers.cloudflare.com/workers/platform/limits/): directe gratis migratie is niet bewezen haalbaar. Vijftig leerlingen met 800 ms polling veroorzaken circa 450.000 aanvragen in twee uur, boven 100.000 per dag. CPU voor wachtwoordhashing en geheugen vereisen eveneens onderzoek.

LIFECYCLE_EPOCH staat buiten de lesdatabase. Voor databaseherstel moet de beheerder die eerst wijzigen. Tests bewijzen dat records met oude epoch dan onbereikbaar worden, niet dat ze gewist zijn. Zonder deze procedure kan herstel van een nog niet verlopen, handmatig gewiste les deze weer zichtbaar maken. Ook verwijderde accounts kunnen terugkeren. Een onafhankelijk verwijderregister/automatische hersteldetectie ontbreekt. Dit blijft een publicatiebelemmering voor de eis dat herstel nooit oude data terugbrengt.

Applicatiecode logt geen leerlingpayloads. Providerlogs, foutregistratie, replicaties en back-ups zijn daarmee niet bewezen schoon. Exacte logvelden, termijnen, toegang, regio en subverwerkers moeten bevestigd worden. Geen cryptografische verwijdering geïmplementeerd.

## Architectuurvergelijking
Ontwerpinschattingen, geen gemeten ranglijst. A: tijdelijke database/TTL; B: server-RAM; C: WebRTC; D: E2EE tijdelijke database; E: hybride versleutelde relay met push.

| Criterium | A | B | C | D | E |
|---|---|---|---|---|---|
| Privacy | Provider leest; back-ups | Korter verblijf, leesbaar RAM | Minder centrale inhoud | Ciphertext en metadata centraal | Ciphertext; metadata blijft |
| Beveiliging | Bekende rolcontroles | Zelfde controles nodig | Signalering/peerautorisatie | Sleutels en XSS cruciaal | Meer onderdelen en sleutels |
| Betrouwbaarheid | Goed hervatten mogelijk | Restart verliest les | Verbindingen kunnen uitvallen | Goed mits sleutel beschikbaar | Relay vangt onderbrekingen op |
| Snelheid | Polling/netwerk bepaalt | Laag serverpotentieel | Direct na opbouw | Encryptie plus transport | Push beperkt polling |
| Live meekijken | Rasterconcepten | Vaste server nodig | Directe streams/commando's | Versleutelde beelden | Push en laatste beeld |
| Meerdere docenten | Eigenaar per rij | Partitioneren in proces | Peer-/kamerbeheer | Sleutel per les | Kanaal per les |
| 50 leerlingen | Echte lasttest open | Geheugen begrenzen | Veel docentverbindingen | Transportkosten blijven | Relay dimensioneren |
| Beheerde iPads | HTTPS breed bruikbaar | HTTPS vereist | WebRTC/beleid testen | WebCrypto/Safari testen | WebCrypto/push testen |
| Schoolnetwerken | Gewone HTTPS | Bereikbare server | Firewall/TURN mogelijk | Gewone HTTPS | Push moet toegestaan zijn |
| Onderbrekingen | Opnieuw ophalen | Zolang RAM leeft | Koppelen/inhaalprotocol | Sleutel plus ophalen | Inhaalbuffer plus sleutel |
| Serverherstart | Data overleeft | Les verloren | Signalering herstellen | Ciphertext overleeft | Relayherstel nodig |
| Gratis kosten | Sites-quota onbekend | Always-on gratis onbewezen | TURN kan geld kosten | Extra CPU/polling | Quota vooraf bewijzen |
| Onderhoud | Kleinste wijziging | Stateful host complexer | Aanzienlijk complexer | Sleutel-/herstelbeleid erbij | Grootste combinatie |
| Bewaartermijn | Cron essentieel | Timer/proces | Peers kunnen kopieën bewaren | TTL plus sleutelvernietiging | TTL, relay en sleutels |
| Back-ups | Leesbare inhoud | Hostsnapshots mogelijk | Endpointkopieën | Onleesbaar mits sleutels ontbreken | Zelfde voorwaarde |
| Complexiteit | Relatief laag | Middel | Hoog | Hoog | Hoogst |

### Voorstel voor een afzonderlijk goed te keuren fase
Onderzoek D met zuiniger transport, eventueel E; niet automatisch WebRTC. Docentbrowser maakt met WebCrypto een lessleutel/paar. Leerlingen kunnen eigen antwoorden voor de docent versleutelen zonder andere leerlingen te ontsleutelen. Digibord krijgt alleen een afzonderlijk bewust gedeeld beeld. Ontsleutelsleutels mogen nooit in serverdatabase, logs of herstelpunten staan. Gebruik bewezen protocollen/bibliotheken, geen eigen algoritme, en laat het ontwerp toetsen.

Sleuteluitwisseling moet verwisseling voorkomen. Door dezelfde host geleverde JavaScript sluit een kwaadwillige host niet volledig uit; XSS blijft een sleutelrisico. Browser sluiten kan sleutels verliezen. Persistent bewaren maakt hervatten eenvoudiger maar vermindert wisgaranties en verhoogt risico bij verlies. Tweede docentapparaat/herstelcode vraagt uitgewerkt intrekkingsbeleid. Cryptografisch wissen werkt alleen zonder elders bewaarde sleutels/leesbare kopieën.

Lokale groepslijsten verminderen centrale persoonsgegevens maar verliezen automatisch hervatten op andere laptops. Versleutelde synchronisatie vraagt sleutelbeheer. Er is geen roster verplaatst en geen E2EE/hosting-/authvervanging ingevoerd zonder toestemming.

Tekencommando's/coördinaten kunnen verkeer verminderen. Nodig: gum-maskers, volgorde, duplicaten, rotatie, gemiste berichten en controle van definitief raster. Nu blijft één meest recent rasterconcept per leerling/ronde; geen transportherschrijving.

## Lokale versie
server.mjs is de oude HTTP-route, niet de ondersteunde schoolroute. Node.js is op deze computer niet toegestaan. Alleen remote regressietests: onafhankelijke RAM-timer, beëindigen, server sluiten/herstart zonder oude antwoorden; opgeslagen klas blijft.

De nieuwe accountfrontend maakt deze oude route niet automatisch gelijkwaardig/volledig bruikbaar. HTTP-LAN mist transportbeveiliging; iPad-camera vereist normaliter vertrouwde HTTPS. IT-beheerde certificaten/firewallregels zouden nodig zijn. Geen schoolnetwerk of apparaat aangepast. Geen veilige vervanging voor de online route geclaimd.

## Afhankelijkheden en beveiliging
Gebundeld: SheetJS 0.20.3, scrypt-js 3.0.1 en QR-library; geen nieuwe runtimeafhankelijkheden. Scrypt N=16384,r=8,p=5 met salt; sessie-/herstelcodes gehasht. Cookie HttpOnly/Secure/SameSite=Strict. Parameters sluiten aan bij [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), geen bewijs van volledige accountveiligheid.

Bronnen: [SheetJS-distributie](https://cdn.sheetjs.com/) en [scrypt-js securitybeleid](https://github.com/ricmoo/scrypt-js/blob/master/SECURITY.md). Geen volledige supplychainaudit of sluitend bewijs van afwezigheid van kwetsbaarheden. Excel blijft onbetrouwbare invoer; grenzen/validatie blijven nodig.

## Schoolbestuur en AVG
Schoolbestuur/FG moet vóór echte gegevens beoordelen: doel/grondslag, rollen, docentautorisatie, minimale namen/foto-inhoud, ouderinformatie, rechtenverzoeken, bewaartermijnen, incidenten, eventuele DPIA, contracten, subverwerkers, regio/doorgifte. Individuele docentregistratie is geen bestuursgoedkeuring.

Bronnen: [Sites-DPA](https://openai.com/policies/chatgpt-sites-data-processing-addendum/), [subverwerkers](https://openai.com/policies/sub-processor-list/), [AP verwerkersovereenkomst](https://autoriteitpersoonsgegevens.nl/themas/basis-avg/avg-algemeen/verwerkersovereenkomst). Toepasselijk contract voor dit account/bestuur niet vastgesteld. Sites-afspraken zijn niet automatisch afspraken voor uploads in ontwikkelchats. Daarom uitsluitend fictieve testgegevens.

## Kwaliteitsbeoordeling
Geen cijfers: geen geijkt scoringsmodel, onafhankelijke audit of praktijkmeting om 9/10 te onderbouwen. Niet vastgesteld is geen voldoende. Geen gemiddelde.

| Onderdeel | Vóór: bevinding | Na: bewijs | Open risico / score |
|---|---|---|---|
| Privacy | Fotoconcepten online; D1 leesbaar | Geen fotoconcepten; SQL-wistests | Back-ups/E2EE; niet vastgesteld |
| Beveiliging | Platformfallback/brede interne reads | Account vereist; eigen les gecontroleerd | Pentest/rate limits; niet vastgesteld |
| Automatisch wissen | 12 uur/API-afhankelijk | 2 uur en zelfstandige handler getest | Hosttrigger ontbreekt; niet vastgesteld |
| Dataminimalisatie | Herbruikbare leerling-ID's | Willekeurige les-ID's, minder reads | Online roster; niet vastgesteld |
| Camera | Concept vóór bevestigen | Uit standaard, geen upload vóór Versturen | Echt netwerk/EXIF/iPad; niet vastgesteld |
| Betrouwbaarheid | Parallelle CAS-conflicten | 30 parallelle inzendingen slagen | Live D1/storingen; niet vastgesteld |
| Snelheid | Geen klasnetwerkbenchmark | Gesimuleerde batchtijden | 500 ms/1 sec niet bewezen; niet vastgesteld |
| Kleuterbruikbaarheid | Bestaande pictogrammen | Zelfde vormen, rustig eindscherm | Fysieke kleutertest/Safari; niet vastgesteld |
| Docentbruikbaarheid | Geen privacycentrum | Eindtijd/verlenging/afsluiten UI getest | Klaspraktijk; niet vastgesteld |
| Didactiek | Vijf vormen/historie | Regressietests slagen | Niet elke flow fysiek getest; niet vastgesteld |
| Toegankelijkheid | Grote bediening/vorm-kleur | Reduced-motion eindscherm | Geen volledige WCAG-audit; niet vastgesteld |
| Onderhoudbaarheid | Gemengde frontend/lokale legacy | Lifecyclemodule, migratie en CI | Grote app.js blijft; niet vastgesteld |
| Transparantie | Onvolledige bewaaruitleg | Privacy-, migratie- en testrapport | Providerfeiten ontbreken; niet vastgesteld |

## Belangrijkste bestanden
worker/index.js, worker/auth.js, worker/lifecycle.js: autorisatie/verwijdering/concurrency.
drizzle/0003_privacy_lifecycle.sql en journal: schema, geen datawisactie.
public/app.js, core.js, privacy.js, privacy.html, style.css, handleiding.html: lesgedrag/privacy/eindscherm.
server.mjs: oude lokale timer/regressieroute.
tests/privacy.test.mjs, tests/support/db.mjs en regressietests: SQL, camera, concurrentie/accounts.
scripts/build-online.ps1 en .github/workflows/privacy-checks.yml: bundelen/testen zonder lokale Node of deployment.
README.md en docs/: gebruik/publicatievoorwaarden.
