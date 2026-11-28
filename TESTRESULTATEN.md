# cvb — uitgevoerde controles

Datum: 28 november 2026. Uitgevoerd op Windows met Node.js 24 en de ingebouwde Chromium-testbrowser. Geen rapportcijfer; dit document benoemt concrete waarnemingen en beperkingen.

## Automatische tests

Uitvoeren: `node --test tests/*.test.mjs`. Zes tests, alle geslaagd. De HTTP-test start een echte server met tijdelijke appdata en ruimt die na afloop op.

| Situatie | Resultaat |
| --- | --- |
| 22 ingecheckte leerlingen | 20 antwoorden, 15 goed, 5 fout, 2 wachtend. De juiste 15 namen en de twee wachtende namen expliciet gecontroleerd. |
| Sleutel van 6 naar 5 | Precies de andere vijf namen worden goed; ontvangstaantal blijft 20. |
| Twee gelijktijdige naamclaims | Eén claim geaccepteerd, één geweigerd. |
| Dubbele inzending | Eerste antwoord blijft staan, geen dubbele telling. |
| Nieuwe ronde | Leerlingkoppeling blijft, antwoorden en sleutel zijn leeg, oud ronde-id wordt geweigerd. |
| Bewust nul blokjes | Nul telt als ontvangen antwoord en kan goed zijn. |
| Tekening/foto | Exact ingestuurde gegevens bij de juiste leerling; begint als Nog te beoordelen; Onduidelijk en Goed zijn afzonderlijk instelbaar. |
| Vrijgeven verkeerde naam | Koppeling én eventueel verkeerd toegeschreven antwoord verdwijnen. |
| Autorisatie | Leerkrachtgegevens en iconenbibliotheek zonder leerkrachtcookie geven 403; leerling kan de sleutel niet wijzigen en ontvangt geen antwoorden van anderen of sleutel. |
| Les beëindigen | Antwoorden en koppelingen leeg; oude sessie geweigerd met 410. Alleen klaslijst op schijf. |
| Ongewijzigde polling | HTTP 304 in plaats van telkens opnieuw alle afbeeldingen versturen. |
| Offline afhankelijkheden | QR-generator maakt lokaal een SVG. HTML gebruikt lokale scripts/styles en relatieve paden. Geen externe fetch in de app. |

## Uitgevoerde browsercontroles

- Twee onafhankelijke leerlingvensters (localhost en 127.0.0.1, dus gescheiden apparaatcodes) kozen Ada en Bo in dezelfde echte lokale sessie. Ada stuurde zes blokjes in, Bo vijf. Het overzicht toonde 1 van 2 goed; de groep ‘5 blokjes’ toonde Bo. Herladen na insturen bleef Verstuurd. Na Nog zo’n vraag bleef Bo gekoppeld en kreeg een leeg blokjesveld.
- Demo: Ada koos haar naam, plaatste zes blokjes, haalde er één weg en stuurde vijf in. Het leerkrachtoverzicht ontving dat echte demoantwoord. Bij de volgende vraag werd een leeg veld als nul ingezonden.
- Tekenen: een lijn getekend, alleen het midden uitgegumd. Alles wissen maakte het vel leeg en selecteerde de pen; Herstel bracht de twee resterende lijnstukken terug. De ingestuurde afbeelding verscheen bij Ada, ook in het vergrote venster.
- Tekenscherm in een brede browserweergave gecontroleerd: ruim vel en afzonderlijke knoppen boven en onder. De intrinsieke canvasafmetingen blijven vast, zodat een CSS-layoutwijziging het beeld niet wist.
- Foto: via de demoknop een lokaal gegenereerd JPEG-bestand met zes blokjes door dezelfde FileReader-, verkleinings-, voorbeeld- en inzendstroom gestuurd. De foto verscheen bij Ada als Nog te beoordelen en kon worden vergroot. Dit vervangt niet de cameratest op een iPad.
- De aangeleverde lokale pictogrammenbibliotheek bevat 42 genummerde afbeeldingen. Bibliotheek geopend, afbeeldingen visueel gecontroleerd en een icoon aan een onopgeslagen concept gekoppeld. Geen leerlingnamen verzonnen of opgeslagen. Deze bestanden staan uitsluitend in Windows-appdata.
- Les beëindigen liet het leerlingvenster naar ‘De les is afgelopen’ gaan.

## Grenzen en nog te testen op school

1. **Echte iPad/Safari:** QR scannen, camera openen, foto-oriëntatie, vingerschrijven zonder scrollen, gericht gummen en daadwerkelijke schermrotatie in beide richtingen. Browsercontrole met een muis is geen volledige vervanging voor aanraking op iPadOS.
2. **Schoolnetwerk:** firewall, wifi-clientisolatie, VPN-adreskeuze, 22 fysieke iPads, laptop-slaapstand, wifi weg/terug en een les zonder internetverbinding. De HTTP-protocollen voor opnieuw ophalen en het weigeren van oude antwoorden zijn getest; een fysieke wifi-onderbreking is nog niet uitgevoerd.
3. **Bestandskeuze:** de uploadfunctie van de testbrowser liep vast bij het aanleveren van een bestand. De fotopijplijn is via het demo-bestand wel getest; camera en gewone bestandskiezer moeten nog op de school-iPad worden bevestigd. De lokale iconenbibliotheek is zonder uploadkiezer wel visueel getest.
4. **Privacy:** de lokale app gebruikt HTTP op een vertrouwd netwerk, geen TLS. Alleen de laptop bedient de leerkracht-API. cvb wist zijn sessiegeheugen; eventuele foto's die het apparaat zelf in de Foto’s-app bewaart vallen daarbuiten. Klasnamen en iconen zijn zichtbaar voor wie de actuele leerlinglink heeft.
5. **AI-telling:** niet ingebouwd. Zie ONDERZOEK-LOKALE-AI.md. Er is geen telmodel gevalideerd op het echte schoolmateriaal en geen foto naar een AI-dienst verzonden.

## Publicatie en installatie

De GitHub Actions-workflow test op Linux, bouwt de schoolzip en publiceert onder `/cvb/`. De startpagina, demo en handleiding gebruiken relatieve paden. De zip bevat geen echte klasgegevens of iconenbibliotheek. De Windows x64-schoolzip bevat een draagbare Node.js-runtime met officiële SHA256-controle en licentie. Start-cvb.cmd gebruikt deze rechtstreeks: geen Node.js-installatie, npm of beheerrechten voor het starten nodig. Schoolbeleid kan uitvoering of netwerktoegang alsnog beperken.
