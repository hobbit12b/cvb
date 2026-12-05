# Publicatie CvB — 5 december 2026

De gebruiker heeft publicatie expliciet toegestaan. Deze release bevat de cijferbereiken, blokjespatronen, afzonderlijke/alle foto's op het digibord, de titel CvB en de sluitinstructie. De oorspronkelijke ontwikkeltak blijft bewaard.

## Hostingkeuze

Sites gebruikt expliciet `LIFECYCLE_MODE=interactive`. Nieuwe lessen hebben een vaste eindtijd van twee uur. Na die tijd weigert de server toegang. Les beëindigen verwijdert de gekozen les met antwoorden en concepten uit de actieve database voordat de docent een bevestiging krijgt. Verlopen nieuwe lessen worden bij API-verkeer opgeruimd.

Er is geen bewezen zelfstandige minuuttrigger. Zonder websiteverkeer is fysieke verwijdering na afloop niet gegarandeerd. Herstel uit providerback-ups kan eerder verwijderde gegevens terugbrengen. Deze release claimt dus niet dat de oorspronkelijke volledige privacyopdracht is afgerond. De privacyverklaring en afloopmelding beschrijven deze beperking.

De strikte modus blijft standaard zonder expliciete configuratie: starten vereist daar een geldige externe epoch en een recente schedulerbevestiging. De bestaande tests blijven deze modus bewijzen. De interactieve modus maakt geen schedulerheartbeat aan.

## Bestaande gegevens

Migratie 0003 voegt alleen een nullable kolom, index en controletabel toe. Geen migratie verwijdert productiegegevens. Bestaande accountlessen zonder epoch blijven toegankelijk in interactieve modus en behouden hun eindtijd. Hun historische gegevens worden niet door de nieuwe opruimtaak verwijderd; de docent kan de eigen les expliciet beëindigen. Een aparte inventaris en goedgekeurd migratieplan blijven nodig voor oude verlopen lessen.

Accounts, klaslijsten en de bestaande website-URL blijven behouden. Geen betaald hostingplan, lokale Node-installatie of AI-dienst toegevoegd. Publicatie gebruikt PowerShell en Git lokaal; JavaScript-tests draaien op GitHub Actions.

## Nog te verifiëren

Fysieke iPad/Safari, schoolnetwerk, zelfstandige opruiming zonder verkeer, providerherstel, datalocaties en logtermijnen. Eerdere browsermetingen en 53 ontwikkeltests staan in CIJFERS-EN-ANTWOORDWEERGAVE.md; deze release voegt tests toe voor hosting zonder scheduler en behoud van bestaande lessen.
