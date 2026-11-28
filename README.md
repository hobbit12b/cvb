# KringCheck

Nederlandstalige instructiecheck voor groep 1–2. Publieke demo: https://hobbit12b.github.io/cvb/

## Windows

Installeer Node.js 22 of nieuwer. Pak de schoolzip uit en dubbelklik op `Start-KringCheck.cmd`. Geen npm-installatie nodig. De leerkrachtlink opent automatisch; houd het startvenster open. Zie `public/handleiding.html` voor klaslijst, QR, netwerk en lesroute.

## Ontwikkelen en testen

`node server.mjs` start de lokale server op poort 3210. De terminal toont een geheime, alleen lokaal bruikbare leerkrachtlink. `node --test tests/*.test.mjs` controleert de toestandsmachine en de echte HTTP-grenzen. Geen externe runtime-afhankelijkheden. De MIT QR-codegenerator van Kazuhiko Arase staat inclusief licentie in `public/vendor`.

## Architectuur en gegevens

`public/core.js`: gedeelde toestandsmachine voor lokale server en browserdemo. `server.mjs`: HTTP, leerkrachtcookie, leerlingclaims en persistente klaslijst. `public/app.js`: responsieve leerkracht-, leerling- en digibordweergave. Polling elke 800 ms. Alle servermutaties zijn synchroon na het lezen van het request; naamclaims en inzendingen zijn daardoor atomair binnen één serverproces. Eén inzending per leerling per ronde; een monotone ronde-id sluit late inzendingen uit. Leerlingweergaven bevatten geen andere antwoorden, apparaatcodes of antwoordsleutel. De demo gebruikt één gedeelde in-memory-toestand met een echt bedienbaar leerling-iframe.

Klaslijst en iconen: `%LOCALAPPDATA%\KringCheck\klas.json`. Antwoorden en tekeningen: uitsluitend werkgeheugen, gewist bij rondewissel en les einde. De browser bewaart alleen een willekeurige apparaatcode, geen antwoorden. Een ontvangen tekening wordt ongewijzigd als PNG getoond. Niet-ingestuurd werk overleeft schermrotatie, maar geen volledige browserherlading. Geen analytics, externe scripts, webfonts of online QR-service.

HTTP is niet versleuteld: bedoeld voor een vertrouwd schoolnetwerk. Leerkracht-API vereist een HttpOnly SameSite-cookie én een loopbackverbinding. Klasgegevens en leerlingantwoorden zijn via de sessielink op het lokale netwerk toegankelijk binnen de beschreven rolgrenzen. Gebruik geen port forwarding naar internet. De laptop moet wakker blijven.

## Publicatie

Workflow `.github/workflows/pages.yml` voert tests uit, bouwt de schoolzip en publiceert `public/`. Stel GitHub Settings → Pages → Source in op **GitHub Actions**. Alle publieke paden zijn relatief en werken onder `/cvb/`. De download bevat alleen broncode en publieke assets, nooit klasgegevens. Het installatiepakket vereist Node.js; het bevat geen ingebouwde Node-runtime.
