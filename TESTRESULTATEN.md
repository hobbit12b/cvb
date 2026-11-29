# cvb — testresultaten, 29 november 2026

## Huidige browserversie

Node.js is niet op de beheerde computer uitgevoerd. De JavaScript-controles en acht automatische tests zijn geslaagd in GitHub Actions, run 46247257698. De online API is getest tegen dezelfde Worker-code, met een SQLite-adapter voor de D1-database.

- 22 ingecheckte leerlingen: 15 goed, 5 fout, 2 zonder antwoord; namen gecontroleerd en sleutel gewijzigd met herberekening.
- Dubbele naamclaim geweigerd, dubbele inzending telt eenmaal, koppeling blijft bij een nieuwe vraag, oude ronde geweigerd en sleutel opnieuw leeg.
- Live tekening/foto blijft een tussenbeeld: geen ontvangen antwoord, geen goed/fout. Lagere volgnummers overschrijven nooit een nieuwer beeld. Een laat tussenbeeld overschrijft geen definitieve inzending.
- De leerling ontvangt geen antwoorden, tussenbeelden, geschiedenis of antwoordsleutel. Leerkracht zonder identiteit krijgt 401; andere eigenaar krijgt geen toegang tot deze les.
- Vorige vraag afzonderlijk opvraagbaar met originele afbeelding, beoordeling en aanwezigheid. Leerlingen blijven bij de huidige vraag. Verkeerde naam losmaken wist het huidige antwoord, niet de geschiedenis.
- Les beëindigen verwijdert sessie, alle antwoorden uit alle rondes en alle tussenbeelden uit de database; oude leerlinglink geeft 410.

## Browsercontroles op de gepubliceerde demo

- Ada tekende een potloodstreep. Die verscheen vóór Klaar in haar tegel met een stippelrand, status Bezig, en zonder het ontvangen aantal te verhogen.
- Alles wissen, Herstel en Klaar bediend. Na Klaar verscheen Verstuurd op de leerling-iPad; het overzicht ging van 7 naar 8 ontvangen en de tegel kreeg een dikke rand.
- Inzending als Fout beoordeeld. Volgende vraag toonde ! 1 bij Ada en Eerder fout 1. Terugkijken naar de vorige vraag toonde de originele inzending en Fout; de leerling bleef op de nieuwe vraag.
- De voorbeeldfoto met zes blokjes verscheen in de leerkrachttegel vóór Klaar. De voorbeeldfoto doorloopt dezelfde bestandslees-, verkleinings- en uploadvoorbereiding als een camerafoto.
- Keuzevraag 'Welke vorm heeft drie hoeken?' opgeslagen, teruggevonden in de bibliotheek en geopend als nieuwe ronde.
- Laptopweergave 1366 × 768 visueel gecontroleerd met 22 tegels. Bij de eerste controle was 15 px verticale overloop zichtbaar; de hoogteberekening is daarna vervangen door een flexindeling. De smalle demo met twee schermen naast elkaar mag intern scrollen; het klasoverzicht gebruikt op laptopformaat het hele beschikbare vlak.

## Nog op school controleren

- Echte iPad/Safari-camera, foto-oriëntatie, gericht gummen met een vinger, geen scroll tijdens schrijven en daadwerkelijke schermrotatie.
- 22 fysieke iPads tegelijk: uploadsnelheid van live tussenbeelden, wifi weg/terug, schoolfilters en laptop-slaapstand. Een browsertest is geen belastingtest op schoolwifi.
- Gewone uploadkiezer voor eigen antwoordplaatjes. De uploadtool van de testbrowser liep eerder vast; de fotopijplijn is wel met een demo-JPEG getest.
- De online les vereist internet en HTTPS. De school hoeft geen Node.js te installeren of uit te voeren.
- De klas-site is nog alleen toegankelijk voor de eigenaar. Anonieme leerlingtoegang is nog niet vrijgegeven. De publieke GitHub Pages-demo werkt met fictieve gegevens zonder backend.
- Automatische AI-telling is niet ingebouwd of gevalideerd. Foto's worden niet naar een AI-dienst verstuurd.

## Eerdere versie

De eerdere lokale versie had zes geslaagde automatische tests en browsercontroles met twee afzonderlijke leerlingvensters, nul blokjes, gedeeltelijk gummen en opnieuw verbinden. Die resultaten bewijzen niet dat de online klas al op een schoolnetwerk getest is. De lokale Node-versie is niet de gekozen gebruiksroute.
