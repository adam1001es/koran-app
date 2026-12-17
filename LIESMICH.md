# Koran lesen lernen

Eine Web-App ohne Server und ohne Datenbank. Der Ordner enthält alles, was sie braucht.

## Online stellen

Das Mikrofon funktioniert nur über eine **https**-Adresse.

1. Diesen Ordner zu einem Webspace hochladen, zum Beispiel Netlify Drop, GitHub Pages oder der Webspace deines Vereins.
2. Die Adresse auf dem Handy öffnen.
3. Im Browser „Zum Home-Bildschirm“ wählen. Danach startet sie wie eine App und läuft auch offline.

## Aussprachehilfe

Unter *Einstellungen* „Beim Vorlesen zuhören und Hinweise geben“ einschalten. Es braucht keinen Schlüssel und kostet nichts.

- Das Sprachmodell wird einmal geladen (rund 41 MB) und läuft dann nur auf dem Gerät, auch offline. Keine Aufnahme wird verschickt.
- Das Ergebnis kommt als Text und gesprochen: Ansagen aus `s/`, Buchstaben und Wörter nur aus echten Aufnahmen. Abschaltbar in den Einstellungen („Ergebnis auch laut sagen“).
- Es prüft Wörter und Verse, keine einzelnen Buchstabennamen. Schwere und leichte Laute bei ر und ل, Qalqala und die genaue Länge eines Madd prüft es nicht.
- Es kann sich irren, bei Kinderstimmen öfter. Die feine Aussprache sollte eine Lehrperson abhören.

## Stimme für Anweisungen

Die Ansagen liegen fertig in `s/` (eine Datei je Sprache, erzeugt mit Supertonic 3, Albanisch mit Piper edon). Sie klingen auf jedem Gerät gleich und funktionieren auch offline. Wenn du einen Ansagetext in `texte.js` änderst, muss die Ansage neu erzeugt werden. Die Zeiten stehen in `stimme.js`.

## Anpassen

| Was | Wo |
|---|---|
| Texte und Übersetzungen | `texte.js` (je Zeile: Deutsch, Englisch, Türkisch, Bosnisch, Albanisch) |
| Buchstabennamen | `n/` (Dateiname ist der Unicode-Wert, `0628.mp3` ist ب) |
| Wörter | `w/` (`87-2-2.mp3` ist Sure 87, Vers 2, Wort 2) |
| Verse | `v/` |
| Lektionen | `daten.js` und der Abschnitt „Lehrplan“ in `app.js` |

Eigene Aufnahmen einfach unter gleichem Namen ersetzen. Danach in `sw.js` die Nummer hinter `koranlesen-` erhöhen.

## Regeln für Änderungen

Die App muss in jedem Ordner und auf jeder Adresse laufen, auch neben anderen Seiten.

- Alle Pfade relativ lassen (`./`, `app.js`, `ort/…`).
- Nichts von fremden Servern nachladen.
- Die Dateiliste in `sw.js` muss zu den echten Dateien passen.
- Der Server muss `.mjs` als JavaScript und `.wasm` als `application/wasm` ausliefern.
- Lernstand und Offline-Speicher gelten je Adresse und ziehen nicht von selbst um.

## Quellen und Rechte

- **Rezitation:** Mahmud Khalil al-Husary, Lehrrezitation (Hafs), über https://everyayah.com. Dort steht keine ausdrückliche Lizenz. Üblich ist die kostenlose, nicht kommerzielle Nutzung mit Quellenangabe. Vor einem Verkauf der App die Rechte klären oder eigene Aufnahmen verwenden.
- **Buchstabennamen:** github.com/razunatmohammed88-cyber/arabic-alphabet-audio, MIT-Lizenz, Copyright (c) 2025 razunatmohammed88-cyber
- **Wortzeiten:** github.com/cpfair/quran-align, CC BY 4.0
- **Sprachmodell:** „Tasmee model by Golden Quran (https://github.com/Golden-Quran/tasmee-engine), CC BY-SA 4.0“, unverändert in `modell/`. Trainiert mit EveryAyah-Rezitationen (Tarteel AI, CC BY 4.0) und Aufnahmen von Tarteel-Nutzern. Die erwarteten Laute der Suren in `vergleich.js` stammen aus derselben Quelle (Korantext: Tanzil Project, CC BY 3.0).
- **Rechenwerk:** ONNX Runtime Web (`ort/`), MIT-Lizenz, Copyright (c) Microsoft Corporation
- **Ansagen:** Supertonic 3 (Supertone Inc.), Albanisch Piper „edon“ (CC0)
- **Korantext:** Uthmani-Schreibung nach Tanzil.net (CC BY 3.0, unverändert), Wort für Wort mit dem Hafs-Text des King Fahd Complex verglichen
- **Schriften:** Andika und eine Ableitung von Scheherazade New mit roten Vokalzeichen („Qalam Lern“), Copyright SIL Global, SIL Open Font License 1.1 (https://openfontlicense.org)
