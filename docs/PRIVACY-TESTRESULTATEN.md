# Testresultaten privacy-upgrade
4 december 2026 · geen productiepublicatie

## Geautomatiseerde tests
[Geslaagde GitHub Actions-run 47341611258](https://github.com/hobbit12b/cvb/actions/runs/47341611258), commit 755224f4dc3cd1cec07c82de57b81debabaeeda1: **35 tests geslaagd, 0 mislukt**. Totale testsuitetijd 4441 ms. Syntaxcontrole frontend/worker, PowerShell-build en syntaxcontrole gebundelde worker geslaagd.

Uitvoering: GitHub Ubuntu 26.04, Node 24. Geen Node uitgevoerd op de Windows-schoolcomputer. DB-tests gebruiken echte in-memory SQLite met migraties/FK-cascades en een D1-interfaceadapter; geen echte Cloudflare-netwerklatentie. Cameratests gebruiken gemockte media/canvas. Browseropruiming wordt ook met een VM-context getest. Afbeeldingsfixtures in belastingtests zijn strings, geen echte gedecodeerde camerafoto's.

### Privacy en verwijdering
- Vaste twee uur, niet verlengd door verkeer; alleen eigenaar bewust verlengen.
- Verlopen QR/les niet lezen, niet insturen, niet alsnog verlengen.
- Scheduled-handler zonder fetch/browser; nieuwe module-instantie simuleert herstart.
- Eerste twee wisbewerkingen falen, derde slaagt. SQL controleert nul eigen sessions/answers/drafts, andere les en accounts/roster blijven.
- Gewoon verkeer kan scheduler-heartbeat niet vervalsen. Blijvende fout zichtbaar; ontbrekende heartbeat weigert starten.
- Andere restore-epoch blokkeert toegang maar records bestaan nog: test noemt dit nadrukkelijk NIET gewist.
- Handmatig eindigen wist antwoorden, liveconcepten, state/historie/digibordkopieën; herhalen en oude aanvragen herstellen niets.
- Verlopen tijdens commit weigert schrijven. Oude afsluitaanvraag verwijdert geen nieuwe les.
- Accountverwijdering vereist juist huidig wachtwoord; wist eigen account/tokens/les, behoudt andere account.
- Twee docenten kunnen tegelijk afsluiten zonder kruislings wissen.
- Frontendopruiming leegt wachtrijen/state, breekt requests af, ruimt canvas op, behoudt andere-lescode en opgeslagen vragen; window.close wordt geprobeerd.
- Vijfminutengrens en niet-interactieve eindillustratie getest.

### Camera
Camera standaard uit; vervalste fotoconcepten geweigerd; uitschakelen blokkeert upload. Gemockte transportcontrole ziet geen draft-upload vóór bevestiging. Opnieuw maken, vijf foto's, late toestemmingsreactie, verbergen/stoppen streams getest. Bevestigde fotodata verdwijnt uit SQL bij eindigen.

Canvashercodering is codegecontroleerd; geen echte EXIF/GPS-bestanden op fysieke iPad of volledig browsernetwerkspoor opgenomen. Dit blijft een expliciete acceptatietest.

### Functionele regressie en autorisatie
Bestaande tests voor accountisolatie, leerlingclaims, dubbele/late inzendingen, rondes, antwoordsleutel/tellingen, tekenconcepten, historie/digibord, vragenbibliotheek, Excelgroepen/pictogrammen en lokale regressieroute blijven slagen. Oudere functionele tests gebruiken een adapter voor de nieuwe account-/les-ID's; privacy/securitytests gebruiken de echte workerinterface met fictieve accounts.

De lokale regressietest gebruikt versneld aflopen zonder verzoeken en controleert RAM-opruiming met behoud van opgeslagen klas. Dit is geen bewijs van een bruikbare/beveiligde lokale iPad-route.

### Simulatie 50 leerlingen en 30 gelijktijdige inzendingen
50 ingecheckte leerlingen; 30 parallelle blokjesinzendingen, alle identiteiten en aantallen gecontroleerd. Totale batch 17 ms in in-memory SQLite. Tweede scenario: klaslijst 50, 30 actieve inzenders, cijfers/tekeningen/foto's met 100 KB fixtures:

| Batch van 30 | Gemeten totale verwerking |
|---|---:|
| Cijfers | 8 ms |
| Tekeningen | 43 ms |
| Foto's | 71 ms |

Dit zijn geen per-apparaat responstijden en geen schoolnetwerkmetingen. Geen bewijs dat het scherm binnen 500 ms/1 seconde bijwerkt. Geen volledige 30-pensimulatie met gum/draaien, 50 echte Safari-tabbladen, maximale 600 KB beelden of langdurige sessiebelasting.

## Handmatige browsercontrole
In de Codex in-appbrowser met lokale PowerShell-staticserver en fictieve demo:
- Beheer → Privacy en gegevens geopend.
- Eindtijd en 120 minuten zichtbaar; camera unchecked.
- 30 minuten verlengen toont 150 minuten en aangepaste eindtijd.
- Exacte afsluitbevestiging, docent terug naar begin, leerling na synchronisatie op eindscherm.
- Een fout in de demo-eindtijd en krappe illustratiebreedte zijn gevonden en hersteld.
- Laatste CSS-ruimtecorrectie visueel gecontroleerd: de wijsvinger overlapt de eindtekst niet meer, ook in het smalle demo-venster.

Geen productieaccount gebruikt, geen echte klas verwijderd, geen echte camera geopend. Deze demo gebruikt browsergeheugen en bewijst niet de online DB-autorisatie of hostplanning.

## Nog verplicht vóór echte ingebruikname
- Werkelijke onafhankelijke hostingtrigger en SQL-wisbewijs zonder verkeer binnen één minuut, inclusief storing/herstel.
- Databasebackup herstellen in geïsoleerde omgeving: oude accounts/lessen mogen niet terugkomen; huidige epochprocedure alleen is onvoldoende zonder operationeel verwijderbeleid.
- Fysieke beheerde iPad/Safari: cameratoestemming/stoppen, geen netwerk-upload vóór bevestiging, EXIF/GPS, tekenen/gum/wissen/herstel/draaien, tabsluiting/eindanimatie, offline/hervatten.
- Edge/Chrome Windows en digibord, portret/landschap, toegankelijkheid/reduced motion.
- Schoolnetwerk: 50 verbonden, 30 gelijktijdige live tekenaars/foto's, echte E2E-latentie, pakketverlies/herverbinden en langdurige geheugen-/CPU-/quotacontrole.
- Onafhankelijke beveiligingscontrole, schadelijke invoer/DoS/frequentielimieten, providerlogs/contracten/regio.
- Gepubliceerde /cvb/-pagina, demo, download en de echte host samen controleren nadat publicatie is toegestaan.

**Acceptatiestatus: niet volledig gereed.** De geslaagde tests vervangen deze open voorwaarden niet. Geen kwaliteitscijfers verzonnen.

Lokale herbouw met PowerShell -File werd door het Windows-scriptbeleid geweigerd. Dat beleid is niet aangepast. De remote GitHub-build hierboven is wel geslaagd.
