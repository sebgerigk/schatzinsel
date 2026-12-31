# Spieltest: Agents und Rate-Bots spielen die neuen Stationen

Stand: 30.12.2026, Fassung `ea5346e` · 12 Stationen der Balloninsel, 4 der Leseinsel

**Wie getestet wurde.** Vier KI-Spieler sahen nur den Bildschirm und hörten nur Kokos Sätze, den Code kannten sie nicht. Eine fünfte Spielerin machte absichtlich Fehler, um die Hilfen zu prüfen. Rate-Bots tippten zufällig, je Station 12 bis 32 Runden. Die wichtigsten Behauptungen sind an 480 bis 1600 zufällig erzeugten Karten nachgemessen.

**Was das nicht zeigt:** wie schwer etwas für ein Kind ist. Die Agents lesen und sehen anders als Kinder.

## Ergebnis

- Alle 126 Aufgaben wurden beim ersten Versuch gelöst: Nichts ist unlösbar, und nirgends blieb das Spiel stecken.
- Raten bringt fast nirgends einen Stern (0 bis 16 % der Runden). **Ausnahme: „Dem Weg nach“ mit 50 %.**
- Es gibt aber vier echte Fehler, mehrere Abkürzungen und einige unpassende Hilfen.

## A. Fehler (zuerst beheben)

| Station | Fehler | Beleg | Vorschlag |
|---|---|---|---|
| Die Insel von oben | Die Sehlinien vom Boot laufen fächerförmig auseinander, die Lösung rechnet mit geradem Blick. | In 19 % der Boot-Aufgaben andere Reihenfolge, in 6 % steht das wirklich passende Bild als „falsch“ da; bei 47 % stehen Dinge fast hintereinander | Lösung aus dem Blickwinkel berechnen, Dinge mit Abstand verteilen, Boot ganz ins Wasser |
| Dem Weg nach | Nach einem Fehler zeigt der Schnabel in die falsch gegangene Richtung, die Schilder „links“ und „rechts“ gelten aber für die alte. | im Code bestätigt | Blickrichtung beim Zurückgehen wiederherstellen |
| Dem Weg nach | Koko fragt immer „Wo ist links?“, auch wenn rechts oder geradeaus richtig war. | im Code bestätigt | den Satz zur gesuchten Richtung sagen |
| Mein Schulweg | „Halt, wir haben noch kein Brot!“ klingt nach Fehler, obwohl der richtige Weg an der Schule vorbeiführt. Und die Hilfe sagt „Such zuerst die Schule“, obwohl zuerst die Post kommt. | 16 % der Karten führen über die Schule | keine solchen Karten; Hilfe passend zum Auftrag |

## B. Abkürzungen: lösbar ohne nachzudenken

| Station | Abkürzung | Vorschlag |
|---|---|---|
| Dem Weg nach | Ein Fehler ist frei, darum lohnt sich Raten (50 %). Bei 16 % der Kreuzungen endet nur ein Weg an einem Ziel. Der Auftrag bleibt in der Sprechblase stehen. | erster Tipp zählt; jeder Weg endet an einem Ziel; nach dem Vorlesen steht nur noch „Was findest du dort?“ |
| Wie ging der Weg? | Koko bleibt am Ziel stehen, der Weg lässt sich ablesen. | Koko verschwindet nach dem Gehen; er läuft ganz bis zum Ziel |
| Kartenzeichen | In 74 % der Runden ist die richtige Reihe die, die den anderen am meisten gleicht. Die Täler am Schluss sind dieselben wie am Anfang. | falsche Reihen anders bauen; Text ausblenden; andere Täler |
| Wo ist Koko? | Bild und Karte sind gleich aufgebaut, man sucht nur dieselbe Stelle. | ab Aufgabe 3 liegt die Karte verkehrt herum |
| Die Schweiz von oben | „Such den grossen See oben rechts“ verrät die Lösung; beim Matterhorn liegt nur ein Kreis auf einem Berg. | falsche Kreise mit demselben Merkmal; Satz ändern |
| Berg, See und Fluss | Die Reihenfolge steht in der Sprechblase; die Fragen sind auf einen Blick klar. | Text ausblenden; Fragen über Fluss und Brücke |
| Wo wohnt das Tier? | Ein Wort verrät alles (Nüsse, quaken). | ähnliche Tiere zur Wahl und Hinweise, die erst zusammen passen |
| Von oben | Der vorgeführte Eimer ist zwei Aufgaben später die Lösung; zwei Tischkarten zeigen ein Ding, das gar nicht dasteht. | Eimer ausschliessen; immer dieselben Dinge, nur anders gestellt |

## C. Hilfen und Sätze

- **„Hör noch einmal gut zu“, dann Stille** (Kartenzeichen, Tierrätsel): Koko soll den Auftrag von selbst wiederholen.
- **„Das ist ein Wald“** als Antwort auf eine Frage hilft nicht (Berg, See und Fluss): „Der Wald ist weiter weg.“
- **Tierrätsel:** Das richtig gewählte Tier ist rot umrandet und wirkt falsch: grün mit Häkchen.
- **Mein Schulweg:** Tipps, während Koko geht, verschwinden ohne Antwort: vormerken und danach ausführen.
- **Wie ging der Weg?, Pfeile:** Dass Kokos Blick zählt, wird dort nicht gesagt.
- **Was passt nicht?:** „Die Ampel ist rot. Die Autos fahren jetzt.“ hat eine zweite Lösung („nicht“).
- **Sprache:** „Aus seiner Wolle“ statt „Fell“; „Am Abend wird es gemolken“; „Der Tisch ist gedeckt“ passt nicht zu Schirm und Hut.
- **Blitzwörter:** Zwischen dem Lob „auf“ und dem neuen Wort „auch“ fehlt ein Satz.
- **Fussspuren** zeigen immer nach oben und verdecken manchmal das Ziel.

**Beste Hilfe:** „Lies und tu es“. Sie trifft genau den Fehler und verrät erst beim dritten Mal alles. **Schlechteste:** „Dem Weg nach“ mit links und rechts (siehe A).

## Nicht bestätigt

- „Bei ‚Wer ist er?‘ steht die Lösung immer links“: Zufall, das Mischen stimmt (30 000-mal geprüft).

## Umgesetzt und nachgetestet (30./31.12.2026)

Alle Punkte aus A, B und C sind umgesetzt (Einzelheiten: [Konzept, Abschnitt 21](konzept-geografieinsel.md)). Danach haben zwei KI-Spieler 14 Stationen noch einmal gespielt, wieder ohne den Code zu kennen: alles lösbar, kein ungewollter Fehler.

| Nachgemessen | vorher | nachher |
|---|---|---|
| „Dem Weg nach“: Runden mit Stern durch blosses Raten | 50 % | 0 % |
| „Die Insel von oben“: andere Reihenfolge im wirklichen Blickwinkel | 19 % | 0 % |
| „Kartenzeichen“: richtige Reihe an der Ähnlichkeit zu erkennen | 74 % | 2 % |
| „Mein Schulweg“: der kürzeste Weg führt vorher an der Schule vorbei | 16 % | 3 % |
| „Dem Weg nach“: Nur der richtige Weg geht weiter | nicht gemessen | 0 % |

Beim zweiten Durchgang neu gefunden und ebenfalls behoben: Koko landete auf der verkehrten Karte am falschen Ort; „Wie ging der Weg?“ liess sich ohne Hinschauen lösen; Hinweise trafen den Unterschied nicht; Umwege beim Schulweg wurden nicht erklärt; Dinge hingen aussen am Eimer.

**Bewusst so gelassen:** Bei „Blitzwörter“ und „Wer ist er?“ hilft Koko nach dem zweiten Fehler sehr deutlich. Der Stern ist dann ohnehin weg, und das Kind soll mit einem Erfolg abschliessen.
