# CvB: cijfers, blokjes, foto's en leerlingafsluiting
5 december 2026. Ontwikkeltak codex/privacy-lifecycle; niet gepubliceerd.

## Opgeleverd in de broncode
- Titel CvB in app, accountscherm, digibord en paginatitels.
- Blokjes: gekozen vakindices, oorspronkelijke kolomindeling en aantal gaan mee met de inzending. Docent ziet patroon plus aantal, ook vergroot en op digibord/historie. Aantal blijft de antwoordsleutel bepalen. Eerder ontvangen inzendingen zonder patroon tonen alleen hun bekende aantal; er wordt geen patroon verzonnen.
- Foto's: Alle foto's op digibord of een individuele Foto 1–5. Voornaam zichtbaar, beoordeling niet. Terug naar vraag op bord verwijdert de presentatie. Historie ondersteunt dezelfde keuze.
- Leerlingafsluiting: bestaande privacy-upgrade behouden, inclusief window.close, eindillustratie/reduced motion, serverafwijzing oude sessies en wissen wachtrijen/camerastop. Aanvullend: geen nieuwe polltimer als de les al bij openen geëindigd is; teruggaan via browsercache toont opnieuw het eindscherm.
- Cijfers: 1–3, 1–5, 1–6, 1–10, 1–12, 1–20 met optionele 0. Laatste bereik/nulinstelling blijft per docentaccount in deze browser bewaard. Nieuwe bereiken worden niet geschud, zodat de vaste indeling klopt.
- Tot en met 12 één rij; tot en met 20 twee rijen. Bij 0 staat 11 onder 1 en 20 onder 10, zonder knop onder 0.
- Eerst selecteren, eventueel wijzigen, daarna pictogram Klaar. Vraagteken behouden. Geen goed/foutfeedback aan leerling. Na een nieuwe ronde geen oude selectie.
- Nieuwe vragenbestandvelden rangeMax/includeZero worden gevalideerd en opgeslagen; oude bestanden met 2–4 specifieke getallen blijven bruikbaar, inclusief hun oude schudinstelling. Het protocol bewaart een optie-index; het docentscherm vertaalt die naar het bijbehorende getal, inclusief 0.

## Uitgevoerde controles
Run vóór laatste visuele/compatibiliteitscorrecties: [52/52 tests en build geslaagd](https://github.com/hobbit12b/cvb/actions/runs/47501617529), commit faface5. De laatste run wordt ook op de ontwikkeltak gecontroleerd. Node uitsluitend in GitHub Actions, niet op de schoolcomputer.

Nieuwe tests in answer-details.test.mjs en numbers.test.mjs:
- SQL bewaart het exacte blokjespatroon; herhaald antwoord overschrijft niet. Nul/lege lijst geldig; dubbele/buitenbereik-vakken en verkeerd aantal geweigerd.
- Patroon behouden bij historie/presentatie; einde maakt bordlink ongeldig.
- Hele fotoserie, afzonderlijke foto, ongeldige index, oude ronde, leerlingautorisatie en stoppen presentatie.
- Alle twaalf cijfercombinaties: waarden/aantallen, één of twee rijen, precieze kolommen, selecteren/wijzigen/bevestigen, dubbele bevestiging, reset volgende ronde, elk antwoord via worker/database en ophalen door docent.
- Oude vragenbestanden, ongeldige bereiken, onveranderde vormenlimiet, stabiele identifiers bij oude geschudde cijferkeuzes.
- Afsluiting start geen polltimer opnieuw en herstelt eindscherm bij teruggaan.

Tests met browserbediening:
- In bestaande fictieve demo vakjes 1, 8 en 13 ingevuld: docent ziet precies die vakjes en 3 blokjes. Een overlap van aantal/patroon gevonden en opgelost; vergrote weergave opnieuw bekeken.
- Cijferselectie gewijzigd van 6 naar 0, vervolgens bewust ingestuurd: docent ziet Ada 0. Voor bevestiging nog geen antwoord ontvangen.
- Foto 3 afzonderlijk op demo-digibord (één beeld), daarna alle vijf (vijf beelden), daarna presentatie uitgezet.
- Les beëindigen: docent terug naar begin, leerling na synchronisatie naar sluitillustratie met opgegeven tekst.
- Titel CvB zichtbaar.
- Selectiekleuren gemeten na reparatie van conflicterende oude CSS: #C9E8CD achtergrond, #38834A rand, #226536 tekst, geen schaduw/verspringing. Voor/na selectie dezelfde knopafmetingen.

## Responsieve metingen
De daadwerkelijke numbers.js-renderer en style.css zijn via een tijdelijke lokale componentfixture in de in-appbrowser gemeten. Dit is een component-/viewporttest, geen fysieke iPad of Safari-emulatie. De tijdelijke fixture wordt niet gepubliceerd.

Alle twaalf combinaties gemeten op zowel 768×1024 als 1024×768 CSS-pixels: 24 controles geslaagd. Juiste unieke getallen, afgesproken rijen, uitlijning, 2 px horizontaal/12 px verticaal, alle getallen én Klaar binnen viewport, geen horizontale/verticale documentoverloop.

| Formaat | Smalste knop (0–12) | Hoogte |
|---|---:|---:|
| 768×1024 | 55,375 px | 120 px |
| 1024×768 | 75,075 px | 120 px |
| 375×667, beperking gemeten | 25,16 px | binnen viewport |

Op 375 px past 0–12 dus niet met minimaal 44 px aanraakbreedte. Dertien knoppen van 44 px, twaalf tussenruimtes van 2 px en 24 px buitenruimte vragen minimaal 620 px totale breedte. De rijindeling is bewust niet aangepast. Gebruik een volledig iPadvenster; een smalle split-view of de smalle demo-iPad kan kleinere knoppen tonen.

## Kwaliteitsbeoordeling zonder verzonnen cijfers
- Technische betrouwbaarheid: tests voor alle combinaties, nul, opslag, autorisatie, duplicaten en regressies. Geen bewijs voor alle netwerkomstandigheden.
- Visuele kwaliteit/leesbaarheid/uitlijning: screenshots en DOM-metingen; kleuren, rijen en ruimte gecontroleerd. Geen fysieke kleutertest.
- Aantikbaarheid/responsiviteit: op gemeten tabletformaten minimaal 44 px; op smalle schermen aantoonbare beperking hierboven.
- Docentgebruik: bereik plus één vinkje, instellingen onthouden, herbruikbare vragen. Geen klaspraktijkmeting.
- Didactiek: vaste getalrijen, opnieuw kiezen vóór bevestigen, vraagteken, geen juistheidsfeedback. Pedagogisch effect niet gemeten.
- Privacy: geen aanvullende persoonsgegevens; vakindices en fotoselectie vallen onder bestaande tijdelijke lesopslag. Hosting-/herstelblokkades uit privacyrapport blijven.
- Behoud functies: oude vragen en overige antwoordtypen via regressietests; echte iPad/Safari en schoolnetwerk blijven open.

Geen 9/10 of 9,5/10 toegekend zonder onafhankelijke praktijkonderbouwing.

## Gewijzigde bestanden
public/app.js, app.html, core.js, questions.js, style.css, index.html, handleiding.html, privacy.html; nieuw answer-view.js en numbers.js.
worker/index.js: backwards-compatible codering van patroon in bestaande answer-value, geen nieuwe DB-kolom.
tests/answer-details.test.mjs en tests/numbers.test.mjs; deze rapportage en handleiding.
Geen productiegegevens gewijzigd of extra dienst/Node-installatie.

## Openstaande publicatievoorwaarden
De veranderingen staan in [concept-PR 1](https://github.com/hobbit12b/cvb/pull/1). Niet live: daarom is de sluitanimatie nog niet op de bestaande publieke klaswebsite zichtbaar. De oorspronkelijke afspraak om niet zonder toestemming te publiceren geldt nog. De zelfstandige hostingopruimtaak en backupherstel moeten nog aantoonbaar geregeld worden. Fysieke Safari/iPad-proef, schoolnetwerk, camera/privacyproef blijven noodzakelijk. Zie PRIVACY-UPGRADE.md en MIGRATIE-EN-PUBLICATIE.md.
