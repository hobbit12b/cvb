# Migratie- en publicatieplan
4 december 2026. **Nog niet goedgekeurd of uitgevoerd.** Geen productiegegevens verwijderen of publiceren zonder expliciete toestemming.

## Behouden
Accounts, klaslijsten, gekozen iconen, vragenbibliotheken en instellingen. Downloads blijven bij de gebruiker. De 42 openbare voorbeeldiconen blijven. De lokale cvbtool.zip is niet gewijzigd/toegevoegd aan Git.

## Eerst de harde voorwaarden oplossen
1. Host moet een betrouwbare minuuttrigger binnen het huidige gratis gebruik bevestigen. Beschikbare Sites-tools bewijzen dit nog niet. Geen AI-automatisering als scheduler.
2. Regio, logtermijnen, herstelpunten, verwerkersafspraken en herstelprocedure vaststellen. Geen hostingplan wijzigen/betaalde dienst inschakelen.
3. Migraties 0000–0003 eerst op geïsoleerde testdatabase met fictieve gegevens. 0003 voegt nullable epoch, index en controletabel toe; geen DELETE.
4. Willekeurige LIFECYCLE_EPOCH buiten database configureren (16–100 toegestane tekens). Scheduled-handler iedere minuut, alleen als host dat ondersteunt.
5. Bewijzen op host: verlopen les zonder browsers/HTTP-verkeer uiterlijk binnen één minuut werkelijk uit sessions/answers/drafts; andere les/accounts behouden. Herstart/DB-storing testen. Heartbeat alleen is geen bewijs.
6. Privacy-/cryptografische open punten en fysieke iPad-resultaten beoordelen voor technische gereedheid.

## Productie-inventaris
Niet uitgevoerd: geen rechtstreeks geautoriseerde productie-SQL-interface beschikbaar. Schema/code tonen mogelijke oude foto's, tekeningen, concepten en state-kopieën. Geen uitspraak dat de echte database schoon is.

Bevoegde beheerder kan geaggregeerde read-only controles uitvoeren. Geen namen, inhoud, tokens of databasekopie in chat/repository.

~~~sql
SELECT count(*) AS accounts FROM accounts;
SELECT count(*) AS lessen FROM sessions;
SELECT count(*) AS verlopen FROM sessions
WHERE expires <= CAST((julianday('now')-2440587.5)*86400000 AS INTEGER);
SELECT count(*) AS antwoorden, sum(length(value)) AS omvang FROM answers;
SELECT count(*) AS concepten, sum(length(value)) AS omvang FROM drafts;
SELECT count(*) AS weesantwoorden FROM answers a
LEFT JOIN sessions s ON s.id=a.session WHERE s.id IS NULL;
SELECT count(*) AS weesconcepten FROM drafts d
LEFT JOIN sessions s ON s.id=d.session WHERE s.id IS NULL;
~~~

Inventariseer ook aantallen beeldsoorten en state-omvang zonder inhoud te exporteren. Alleen aantallen/tijdstip vastleggen. Accounts/roster zijn bewust permanent; lesinhoud mag niet daarheen gemigreerd worden.

## Concreet voorstel waarvoor toestemming nodig is
Kies lesvrij moment; docenten beëindigen actieve lessen normaal. Toon daarna de inventaris. Vraag toestemming voor **alleen** verwijderen van overgebleven oude/verlopen lesrecords, bijbehorende antwoorden/concepten en weesrecords uit actieve opslag. Behoud accounts en klaslijsten. Geen leerlingantwoorden naar permanente migratieback-up kopiëren.

Oude sessierijen hebben na 0003 lege epoch en worden bewust niet automatisch gewist. De unieke eigenaarssleutel kan daardoor nieuwe lessen blokkeren. Gecontroleerde opruiming moet vóór publicatie afgerond worden. Onbereikbaar is niet verwijderd.

Providerback-ups verdwijnen hiermee niet aantoonbaar. Leg apart vervaltermijn, herstelbevoegdheid en toepassing eerdere verwijderingen vast. Geen termijnen verzinnen.

## Publiceren na toestemming en aantoonbare gereedheid
- Selecteer concrete geteste commit.
- Bouw met PowerShell scripts/build-online.ps1; geen lokale Node. CI gebruikt Node 24 alleen op GitHub.
- Beoordeel code, migratie, configuratie, minuuttrigger en herstelprocedure samen.
- Publiceer Sites alleen na expliciete toestemming; controleer echte trigger, leerlinglink, docentautorisatie en antwoordvormen met fictieve data.
- Merge naar main alleen met akkoord voor publicatie: Pages-workflow publiceert automatisch vanuit main.
- Controleer startpagina, demo, relatieve bestanden/downloads onder /cvb/ en echte-klaslink. Pages-demo bewijst geen serververwijdering.
- Echte leerlingen pas na schoolbeoordeling en apparaat-/netwerkcontroles.

## Herstel
Code terugdraaien kan oude privacyzwaktes terugbrengen; blokkeer dan nieuwe lessen tot veilige versie beschikbaar is. Niet zomaar databaseback-up terugzetten. Eerst externe epoch wisselen, app gesloten houden, eerdere accountverwijderingen opnieuw toepassen via onafhankelijk register/proces en alle oude sessies controleren. Zo'n register ontbreekt nog. Epoch alleen wist geen records of herstelde accounts.

Als huidige host geen gratis betrouwbare trigger heeft, is de harde verwijdervoorwaarde niet haalbaar met alleen deze code. Leg specifieke hosting-/transportwijziging eerst voor. Ongewijzigde gratis Workers-migratie is niet gevalideerd door polling/CPU-limieten. E2EE en transportherziening vereisen voorafgaande toestemming; zie architectuurvergelijking.
