# cvb — online instructiecheck voor groep 1–2

> Ontwikkeltak privacy-lifecycle: nog niet gepubliceerd. Lees [privacyonderzoek](docs/PRIVACY-UPGRADE.md), [testbewijs](docs/PRIVACY-TESTRESULTATEN.md) en [publicatievoorwaarden](docs/MIGRATIE-EN-PUBLICATIE.md). De zelfstandige opruimtaak moet op de hosting nog worden ingericht en bewezen; deze tak is nog niet productierijp.

Startpagina en fictieve demo: https://hobbit12b.github.io/cvb/

Browserklas: https://cvb-klas.dennisdelphine.chatgpt.site/app.html?role=teacher

**Geen software-installatie en geen Node.js op de schoolcomputer.** Internet tijdens de les is nodig. De eerdere lokale Windows-uitvoering is vervangen op verzoek van de gebruiker. Het oude lokale serverbestand en tests blijven als technische regressiereferentie in de bronhistorie; ze zijn geen gebruiksroute voor de school.

## Gebruik

1. Open Mijn klas in de browser en maak een eigen cvb-account met e-mailadres en wachtwoord. Bewaar de herstelcode; er worden geen herstelmails verstuurd. Leerlingen hebben geen account nodig.
2. Open Klaslijst. Importeer desgewenst je persoonlijke `cvb-mijn-iconen.json`. Voeg leerlingen toe, typ de voornaam en kies het genummerde klasicoon. Sla op.
3. Start les, open QR op digibord en projecteer uitsluitend dat venster.
4. Kinderen scannen, kiezen hun naam en blijven gekoppeld tijdens de les.
5. Open Kiezen, Blokjes, Schrijven/tekenen of Foto maken. Beoordeel vanuit het overzicht en open Nog zo’n vraag.
6. Beëindig de les om de online antwoorden en koppelingen te verwijderen.

Zie `public/handleiding.html` voor details.

## Gegevens en toegang

De klaslijst met gekozen iconen wordt bij het eigen cvb-account in D1 opgeslagen. Vragen en extra iconenbibliotheken staan per account in de browseropslag. Ze worden niet in de repository of publieke demo gezet. Bij Start les worden alleen de actieve klaslijst en gekozen iconen naar de online sessie gestuurd. Leerlingen met de QR-link zien voornamen en klasiconen, niet de sleutel of antwoorden van andere kinderen. De leerkracht-API controleert een beveiligde cvb-sessiecookie en filtert op accounteigenaar. Bestaande, door het hostingplatform bevestigde identiteiten blijven uitsluitend voor oudere lessen ondersteund.

Actieve sessies en afbeeldingen staan tijdelijk in de online D1-database. Bij Les beëindigen worden de sessie en inzendingen verwijderd. Bij een nieuwe ronde blijven eerdere antwoorden binnen de actieve les terug te bekijken. Een les verloopt na twaalf uur; verlopen lessen zijn onmiddellijk onbereikbaar en worden bij een volgende API-aanvraag opgeruimd. De verbinding gebruikt HTTPS. Dit is online verwerking via Sites/Cloudflare; bespreek gebruik met de school volgens het eigen privacybeleid.

Fotobestanden worden vóór verzending in de browser verkleind tot maximaal 1600 pixels en opnieuw als JPEG gemaakt, zonder oorspronkelijke EXIF-gegevens. Een kind ziet eerst een voorbeeld en verstuurt pas met Klaar. De leerkracht ziet exact die inzending. Eventuele foto's in de Foto’s-app op de iPad vallen buiten cvb.

Verwijderen van browsergegevens verwijdert de lokaal bewaarde vragen, extra pictogrammenbibliotheek en apparaatkoppeling. Bewaar het persoonlijke importbestand veilig. Het sluiten van een tab is niet hetzelfde als Les beëindigen.

## Techniek

`public/core.js`: gedeelde toestandsmachine voor demo en online Worker. `worker/index.js`: online API met D1, eigenaarcontrole en atomaire wijzigingen via revisiecontrole. `public/app.js`: leerkracht, leerling, digibord en vier antwoordvormen. `drizzle/`: schema. `scripts/build-online.ps1`: bouwt een zelfstandige Worker inclusief publieke assets, zonder lokaal Node.js te gebruiken.

Elke mutatie controleert de actuele sessierevisie; concurrentie wordt opnieuw geprobeerd. Inzendingen hebben een unieke combinatie van sessie, ronde en leerling. Een oude ronde-id wordt geweigerd. Leerkrachtresultaten en antwoordsleutel zitten niet in leerlingresponses. Ongewijzigde polling geeft HTTP 304, zodat afbeeldingen niet voortdurend opnieuw worden verstuurd.

GitHub Actions draait de ontwikkeltests in de cloud; daarvoor is niets op de schoolcomputer nodig. De Pages-workflow publiceert uitsluitend de startpagina en demo, zonder Node-download. De echte klas wordt apart via Sites gehost. Alle Pages-paden zijn relatief voor `/cvb/`.

## AI en verificatie

Automatische blokjestelling is **niet ingebouwd**. [Het onderzoek](ONDERZOEK-LOKALE-AI.md) beschrijft offline mogelijkheden, maar lokale modeluitvoering past niet vanzelf binnen het beheerde-computerbeleid. Er worden geen foto's naar een AI-model gestuurd. [Het testverslag](TESTRESULTATEN.md) maakt onderscheid tussen de eerder geteste lokale route, automatische tests en online/iPad-controles.

## Nieuw: meekijken en terugkijken (29 november)

Het compacte leerkrachtoverzicht toont alle leerlingen. Fout en Nog geen antwoord lichten de betreffende tegels uit. Een oranje ! met een aantal betekent zoveel eerdere vragen fout binnen deze les, geen permanente leerlingbeoordeling.

Bij tekenen worden tussenbeelden ongeveer elke seconde en bij het optillen van de vinger verzonden. Een gemaakte foto blijft uitsluitend op de iPad tot het kind op Versturen drukt. Camera staat standaard uit en vraagt toestemming van de leerkracht per les of vraag. Dit is geen live camerastream. Een stippelrand betekent bezig; een dikke rand betekent definitief verstuurd. Tussenbeelden tellen niet als ontvangen antwoord. Nog nakijken betekent: wel verstuurd, nog niet door de leerkracht beoordeeld.

Bekijken wisselt tussen de huidige en vorige vragen. Leerlingen blijven bij de huidige vraag. De oude antwoorden zijn alleen terug te lezen. Bij Les beëindigen verdwijnen alle sessie-antwoorden, tussenbeelden en geschiedenis. Een les verloopt na twee uur; alleen de leerkracht kan bewust 30 of 60 minuten verlengen. De nieuwe server blokkeert verlopen lessen en bevat een zelfstandige opruimhandler. Activering van een minuutplanning op de hosting is een verplichte, nog open publicatievoorwaarde. Een aanvraag alleen bewijst geen zelfstandige verwijdering.

Bewaarde vragen → Vraag voorbereiden laat je keuzevragen met tekst en plaatjes opslaan in deze browser. Open een bewaarde vraag en kies Open vraag. Kies daarna de juiste optie. Nog zo’n vraag begint steeds zonder antwoordsleutel. Bewaarde vragen blijven na de les staan. Verwijderen van browsergegevens verwijdert ook de bibliotheek.

Beheer → Digibord opent een apart scherm met vraag en antwoordvorm, zonder resultaten. Toon QR-code schakelt naar inchecken. Beheer → Verkeerde naam herstellen is uitsluitend voor een verkeerd gekozen leerlingnaam.

## Accounts en Excelindelingen

Wachtwoorden worden gesalt met scrypt (N=16384, r=8, p=5). Sessies zijn 12 uur geldig, HttpOnly/Secure/SameSite=Strict; herstelcodes en sessietokens worden alleen gehasht opgeslagen. Wijzigen of herstellen roteert de herstelcode en trekt eerdere sessies in. Geen e-mailverificatie of e-maildienst: het adres is uitsluitend een inlognaam. Bewaar de herstelcode veilig.

Open bij Beheer de leerlingenlijst (.xlsx). Kolom A bevat de naam, B het pictonummer, vanaf D staan de indelingen met hun kolomkop. Kruisjes bepalen de deelname; groepen overlappen onafhankelijk. Kies expliciet een indeling, controleer de namen en klik Deze leerlingen gebruiken en Klaslijst opslaan.
