# cvb

Nederlandstalige instructiecheck voor groep 1–2. Publieke demo: https://hobbit12b.github.io/cvb/

## Windows — zonder installatie

Pak de **hele** schoolzip uit en dubbelklik op `Start-cvb.cmd`. Node.js hoeft niet geïnstalleerd te worden: de officiële draagbare runtime voor Windows x64 zit in `runtime/`, inclusief licentie. Uitpakken en starten vereist geen beheerrechten. De leerkrachtlink opent automatisch; houd het startvenster open. Zie `public/handleiding.html` voor klaslijst, QR, netwerk en lesroute. Als schoolbeleid het uitvoeren van programma’s of netwerktoegang blokkeert, moet de ICT-beheerder cvb toestaan. De app verandert geen beveiligingsinstellingen.

## Ontwikkelen en testen

`node server.mjs` start de lokale server op poort 3210. De terminal toont een geheime, alleen lokaal bruikbare leerkrachtlink. `node --test tests/*.test.mjs` controleert de toestandsmachine en de echte HTTP-grenzen. Geen externe runtime-afhankelijkheden. De MIT QR-codegenerator van Kazuhiko Arase staat inclusief licentie in `public/vendor`.

## Architectuur en gegevens

`public/core.js`: gedeelde toestandsmachine voor lokale server en browserdemo. `server.mjs`: HTTP, leerkrachtcookie, leerlingclaims en persistente klaslijst. `public/app.js`: responsieve leerkracht-, leerling- en digibordweergave. Polling elke 800 ms. Alle servermutaties zijn synchroon na het lezen van het request; naamclaims en inzendingen zijn daardoor atomair binnen één serverproces. Eén inzending per leerling per ronde; een monotone ronde-id sluit late inzendingen uit. Leerlingweergaven bevatten geen andere antwoorden, apparaatcodes of antwoordsleutel. De demo gebruikt één gedeelde in-memory-toestand met een echt bedienbaar leerling-iframe.

Klaslijst en iconen: `%LOCALAPPDATA%\cvb\klas.json`. Antwoorden en tekeningen: uitsluitend werkgeheugen, gewist bij rondewissel en les einde. De browser bewaart alleen een willekeurige apparaatcode, geen antwoorden. Een ontvangen tekening wordt ongewijzigd als PNG getoond. Niet-ingestuurd werk overleeft schermrotatie, maar geen volledige browserherlading. Geen analytics, externe scripts, webfonts of online QR-service.

HTTP is niet versleuteld: bedoeld voor een vertrouwd schoolnetwerk. Leerkracht-API vereist een HttpOnly SameSite-cookie én een loopbackverbinding. Klasgegevens en leerlingantwoorden zijn via de sessielink op het lokale netwerk toegankelijk binnen de beschreven rolgrenzen. Gebruik geen port forwarding naar internet. De laptop moet wakker blijven.

## Publicatie

Workflow `.github/workflows/pages.yml` voert tests uit, bouwt de schoolzip en publiceert `public/`. GitHub Pages gebruikt **GitHub Actions**. Alle publieke paden zijn relatief en werken onder `/cvb/`. De download bevat geen echte klasgegevens. Het schoolpakket bundelt Node.js v24.22.3 Windows x64 en verifieert deze tegen de officiële SHA256-lijst. Voor lokaal bouwen: `scripts/prepare-runtime.ps1`, daarna `scripts/package.ps1`. De runtime wordt niet in Git opgeslagen. In het schoolpakket kun je `runtime\node.exe` gebruiken in plaats van een geïnstalleerde `node`.

## Foto’s en lokale AI

De vierde antwoordvorm Foto maken gebruikt de camerakeuze van de iPad (`input capture`), toont een voorbeeld en verstuurt alleen na Klaar. Foto’s worden zonder oorspronkelijke metadata als JPEG van maximaal 1600 pixels ingestuurd en blijven in sessiegeheugen. De leerkracht beoordeelt ze handmatig. Automatische AI-telling is nog niet ingebouwd. Zie [ONDERZOEK-LOKALE-AI.md](ONDERZOEK-LOKALE-AI.md) voor het onderzochte offline pad en de benodigde praktijktest.

## Eigen pictogrammen

Klaslijst → Leerling → **Kies klasicoon** opent de lokale genummerde bibliotheek. Je vult zelf de voornaam in. De bibliotheek staat uitsluitend in `%LOCALAPPDATA%\cvb\iconen.json`. De klaslijst staat naast dit bestand in `klas.json`. Bij de eerste start worden bestaande gegevens uit de eerdere werknaam automatisch overgenomen; bestaande cvb-bestanden worden nooit overschreven. Neem beide bestanden mee als je naar een andere laptop verhuist; ze horen niet in de publieke zip. Zie [TESTRESULTATEN.md](TESTRESULTATEN.md) voor de uitgevoerde controles en de nog benodigde schooltest.
