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
- De klas-site is openbaar gemaakt met expliciete toestemming. Anonieme pagina: HTTP 200; docent-API zonder login: 401; ongeldige leslink: 410. Leerlingen hebben de geheime leslink nodig.
- Automatische AI-telling is niet ingebouwd of gevalideerd. Foto's worden niet naar een AI-dienst verstuurd.

## Eerdere versie

De eerdere lokale versie had zes geslaagde automatische tests en browsercontroles met twee afzonderlijke leerlingvensters, nul blokjes, gedeeltelijk gummen en opnieuw verbinden. Die resultaten bewijzen niet dat de online klas al op een schoolnetwerk getest is. De lokale Node-versie is niet de gekozen gebruiksroute.

## Update 29 november: pictogrammen en Excel
- Nieuwe cloudtests: .xlsx schrijven/lezen met de gebundelde SheetJS-lezer; juiste kolommen, pictonummers, groepselectie en afwijzing van ongeldige rijen. Alleen fictieve testnamen gebruikt.
- Vraagteken antwoord telt één keer als ontvangen, niet als goed, fout of nog wachtend. Sleutelwijziging en volgende ronde gecontroleerd.
- Gepubliceerde demo: Ada koos ?; 8 ontvangen, 2 goed, 5 fout, 1 weet ik niet, 0 wachtend. Geen zichtbare tekst of vinkje op het leerling-verstuurscherm.
- QR naast Mijn klas en vergrote QR hadden identieke SVG-inhoud. QR zichtbaar tijdens de vraag op het digibord.
- Tekenen: lijn gemaakt, alles gewist, hersteld, gericht gegumd en ingestuurd. Tussenbeeld verscheen vooraf; na versturen 8 ontvangen. Pictogrammen en verstuurknop zichtbaar in smalle demo.
- Foto: cameraknop toonde demo-opname met zes blokjes, vooraf zichtbaar in docenttegel; pas na versturen verhoogde het aantal van 7 naar 8. Beide foto-acties zonder zichtbare tekst.
- De daadwerkelijke Excel-bestandskiezer moet op de leerkrachtlaptop nog worden beproefd; het echte leerlingbestand is niet gepubliceerd of in tests opgenomen.
- Pinch/dubbeltik wordt op leerlingpagina's tegengehouden; echte Safari-multitouch, iPad-rotatie en cameratoestemming blijven schooltests.

## Excel-reparatie
Het opgeslagen schoolbestand bevat 23 namen, 12 kruisjes in D, 11 in E en 23 in F. Een leeg pictonummer blokkeerde de import. De regressietest gebruikt dezelfde rijen met vervangen namen en zonder pictobeschrijvingen. Verwacht: 23 leerlingen, groepen 12/11/23, één nog te kiezen icoon. Ook afzonderlijke groepskruisjes, meerdere soorten kruisjes en een bestand zonder koprij worden gecontroleerd.

## Update 30 november: cijfers, fotoseries en vragenbestanden
- Cloudtests controleren cijfers 0 t/m 10, vaste optie-identiteit bij wisselende plekken, antwoordsleutelcorrectie en een lege sleutel bij de volgende ronde.
- Fotoseries: maximaal 1 t/m 5, gericht opnieuw maken vervangt één foto; pas versturen telt als antwoord. Arrays worden in de online database gecontroleerd bij tussenbeeld, inzending, historie en digibord.
- Bestandsronde voor alle vijf antwoordvormen bewaart de instellingen en plaatjes en verwijdert niet-vraaggegevens. Ongeldige bestanden en grenzen worden geweigerd.
- Browserdemo: vraag met 0/5/10 geopend; Ada koos 10 en kreeg in het docentoverzicht Goed bij sleutel 10. Digibord via Beheer geopend en de drie cijfers zichtbaar.
- Browserdemo: maximum 5 ingesteld, vraag bewaard en heropend met maximum 5; vijf foto’s verzameld, toevoegknop verdween op de limiet, alle vijf verschenen bij Ada na één inzending.
- Downloadknop leverde cvb-vragen.json op de computer op. Bestandsinhoud gecontroleerd: fotovraag, maximum 5. Browser-bestandskiezer voor terugimport en echte iPad-camera blijven op de schoolcomputer te controleren.
