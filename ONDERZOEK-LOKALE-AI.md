# Lokale telling van fysieke blokjes

Onderzocht op 28 november 2026. **Er is nog geen automatische AI-teller ingebouwd.** De werkende foto-antwoordvorm verstuurt foto's uitsluitend naar de lokale leerkrachtserver. De leerkracht beoordeelt de foto.

## Wat technisch mogelijk is

Een model kan op de Windows-laptop draaien zonder dat foto's naar een externe dienst gaan. ONNX Runtime ondersteunt lokale inferentie; de webvariant kan modellen ook offline in de browser uitvoeren. Transformers.js ondersteunt objectdetectie en kan expliciet worden ingesteld om uitsluitend lokaal gebundelde modellen en WASM-bestanden te laden. Daarmee hoeft het pakket niet tijdens de les modellen te downloaden.

Bronnen:
- [ONNX Runtime Web: lokale inferentie en offline gebruik](https://onnxruntime.ai/docs/tutorials/web/)
- [ONNX Runtime: runtime- en modelbestanden bundelen](https://onnxruntime.ai/docs/tutorials/web/deploy.html)
- [Transformers.js: eigen modellen en lokale WASM-bestanden](https://huggingface.co/docs/transformers.js/custom_usage)
- [Transformers.js: externe modellen uitschakelen](https://huggingface.co/docs/transformers.js/en/api/env)
- [Objectdetectie: objecten uit specifieke klassen herkennen](https://github.com/huggingface/transformers.js)

Deze documentatie bewijst dat offline uitvoering mogelijk is. Zij bewijst niet dat een willekeurig model jouw specifieke klasblokjes betrouwbaar kan tellen.

## Aanbevolen aanpak voor cvb

Mijn technische voorstel is een klein detectiemodel voor het concrete materiaal van de school, uitgevoerd op de Windows-laptop. De iPad neemt alleen de foto. De server voert inferentie na ontvangst uit via een wachtrij, zodat 22 gelijktijdige foto's het openen van de volgende vraag niet blokkeren. Elk AI-resultaat blijft gekoppeld aan sessie-id, ronde-id en leerling-id; resultaten van beëindigde rondes worden weggegooid.

Toon het voorstel als **‘AI schat 6 blokjes — controleer’**, met genummerde markeringen op de foto. Bewaar de originele ingestuurde foto apart van de markeringen. De leerkracht kan het aantal corrigeren en bevestigen; pas daarna krijgt het antwoord de beoordeling Goed of Fout. Bij onzekerheid blijft het ‘Nog te beoordelen’. Een leeg detectieresultaat is niet automatisch nul. De leerling krijgt alleen Verstuurd te zien.

Voor een eerste betrouwbare proef: één herkenbaar type blokje, een effen contrasterende ondergrond, blokjes los naast elkaar en een foto van boven. Gestapelde of elkaar bedekkende blokjes zijn niet allemaal zichtbaar; daaruit kan geen gegarandeerd exact aantal worden afgeleid. Een algemeen taal-/beeldmodel kan ook een getal voorstellen, maar zonder materiaalgebonden validatie is dat geen geschikte automatische antwoordsleutel.

## Wat nog nodig is vóór implementatie

1. Representatieve foto's van het echte materiaal, zonder kinderen: verschillende hoeveelheden, kleuren, camerahoeken, achtergronden en lichtomstandigheden. Gebruik een apart testdeel dat niet in training of afstelling terechtkomt.
2. Een passend detectiemodel selecteren of trainen. Controleer modellicentie, distributierechten, pakketgrootte en Windows-ondersteuning. Een algemeen model herkent niet vanzelf elke soort rekenblokje.
3. Meet exact-aantal-juist, verkeerde tellingen, gemiste/extra detecties, verwerkingstijd op de schoollaptop en gedrag bij 22 foto's. Rapporteer fouten per scenario; verberg die niet in één gemiddeld nauwkeurigheidsgetal.
4. Test offline met geblokkeerd extern netwerk, geen modeldownloads, geen telemetrie en geen foto's op schijf. Test wissen terwijl een AI-taak loopt.
5. Spreek op basis van de proef een acceptatiegrens af. Tot die tijd blijft ieder AI-resultaat een voorstel dat de leerkracht bevestigt.

Dit is een haalbaarheidsonderzoek en implementatievoorstel, geen geteste claim over telkwaliteit of snelheid. Er is geen model gedownload, geen betaalde dienst aangesloten en geen foto naar een AI-aanbieder verzonden.
