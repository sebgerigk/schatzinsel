# Prüf-Panel Balloninsel: Befunde, Verbesserungen, neue Stationen

Stand: 30.12.2026 · geprüft wurde der gebaute Stand (Etappen 1–3, 11 Stationen).

**Umgesetzt sind inzwischen:** V1–V10, V12, V16, ein Teil von V14 und die neue Station N1 „Wo ist Koko?“. Was genau gebaut wurde, steht im [Konzept, Abschnitt 19](konzept-geografieinsel.md). Offen sind V11, V13, V15, V17, V18 und die übrigen neuen Stationen. Der Text unten beschreibt den Stand **vor** der Überarbeitung.

Die drei Fachpersonen sind **Rollen einer KI, keine echten Menschen**. Niemand hat ein Kind beobachtet, und nichts wurde auf einem echten iPad geprüft. Aussagen über Kinder sind Vermutungen.

---

## Kurz gesagt

Der Aufbau stimmt: Ding → Zimmer → Insel → Weg → Tal → Schweiz, Wege über Orientierungspunkte, grosse Tippflächen, keine Sackgassen. Aber:

1. **Es gibt echte Programmfehler.** Wer während der Ansage richtig tippt, hört statt des Lobs die Frage, die er gerade gelöst hat.
2. **Der Schulweg lehrt etwas Falsches.** Koko geht über den Fussgängerstreifen, ohne anzuhalten und zu schauen.
3. **Mehrere Stationen lassen sich lösen, ohne das Gelernte zu brauchen.** In „Dem Weg nach“ genügt das letzte Wort.

**Neue Station Nummer eins: „Wo ist Koko?“** Alle drei Rollen hatten unabhängig voneinander eine Station vorgeschlagen, in der das Kind einen Ort auf der Karte wiederfindet. Sie bekam dreimal die Höchstnote.

---

## 1. Das Panel

| Rolle | Leitfrage | Arbeitsweise |
|---|---|---|
| **Grundschullehrerin** (1./2. Klasse, Deutschschweiz) | Wo bleibt welches Kind hängen? | Jede Station mit einem schwachen, einem mittleren und einem starken Kind durchgedacht; Kokos Sätze, Sachrichtigkeit, Alltag |
| **Pädagogin** (Lernwissenschaft, räumliches Denken) | Was übt das Kind hier wirklich? | Abkürzungen gesucht und mit den Aufgabengeneratoren der App nachgerechnet; Hilfen, Aufbau, Inklusion |
| **UX/UI-Entwickler** (Apps für 4 bis 8 Jahre) | Was passiert, wenn Kinder wirklich tippen? | Die Insel im Browser gespielt: hastig, daneben, während der Ansage, mit Drehen des iPads |

**Ablauf:** In Runde 1 schrieb jede Rolle einen eigenen Bericht, ohne die anderen zu kennen (zusammen 41 Befunde, 9 neue Stationen). Danach wurden die Befunde an Code, Bildern und in der laufenden App nachgeprüft. In Runde 2 bewerteten alle drei dieselbe Liste und entschieden sechs Streitpunkte.

---

## 2. Verbesserungen, nach Wichtigkeit

Noten: 0 = lassen, 1 = nett, 2 = wichtig, 3 = muss zuerst. L = Lehrerin, P = Pädagogin, U = UX/UI. Aufwand: S = wenige Zeilen, M = eine Station umbauen, L = neue Zeichnungen oder neue Mechanik (geschätzt vom UX/UI-Entwickler).

| | Verbesserung | L | P | U | Schnitt | Aufwand |
|---|---|---|---|---|---|---|
| V1 | **Eingabe reparieren** (Lob abgewürgt, Tier doppelt, neue Aufgabe sofort scharf) | 3 | 3 | 3 | **3,0** | S |
| V2 | **Schulweg: anhalten, schauen, dann gehen** | 3 | 3 | 3 | **3,0** | M |
| V5 | **Wegbeschreibung nach einem Fehler neu sagen; Ziel und Streifen reagieren** | 3 | 3 | 3 | **3,0** | S |
| V12 | **Von oben: das Ding kippt sichtbar in die Draufsicht** | 3 | 3 | 2 | **2,7** | L |
| V4 | Dem Weg nach: Ziel ab Aufgabe 4 nicht mehr nennen | 2 | 3 | 2 | 2,3 | S |
| V7 | Raten entwerten: der erste Tipp zählt | 2 | 2 | 3 | 2,3 | S |
| V8 | Richtig, falsch und Hilfe nie nur mit Farbe zeigen | 2 | 3 | 2 | 2,3 | S |
| V9 | Schweiz: eindeutige Fragen, erst zeigen, dann fragen | 3 | 2 | 2 | 2,3 | M |
| V10 | Kokos Zimmer: Gesuchtes nie verdeckt; Möbel auch ziehbar | 3 | 2 | 2 | 2,3 | M |
| V3 | Schulweg: Bäckerei an den Weg, mehr Abwechslung | 2 | 2 | 2 | 2,0 | M |
| V6 | Wie ging der Weg?: immer eine falsche Karte, Spur ausblenden | 2 | 2 | 2 | 2,0 | M |
| V11 | Tiere: Murmeltier und Fisch neu, Kuh darf auf die Alp | 2 | 2 | 2 | 2,0 | L |
| V13 | Insel von oben: vorne und hinten sichtbar, grössere Karten | 2 | 2 | 2 | 2,0 | M |
| V16 | Lautsprecher in jeder Station; Koko wiederholt immer die Frage | 2 | 2 | 2 | 2,0 | S |
| V14 | Berg, See und Fluss: Zeichnung, Tippflächen, mehrere Täler | 2 | 2 | 1 | 1,7 | L |
| V17 | Einfachere Wörter; Schlusssatz für draussen | 2 | 2 | 1 | 1,7 | S |
| V15 | Kartenzeichen auch in späteren Karten brauchen | 1 | 1 | 1 | 1,0 | M |
| V18 | Ballonkorb statt Schiffsdeck, Ballonfahrt als eine Reise | 1 | 1 | 1 | 1,0 | L |

### Was genau dahinter steckt

**V1 · Eingabe** *(alle drei Punkte mit einem eigenen Test nachgestellt, der erste in den Stationen 2, 9 und 10)*
- Stationen 2, 4, 9, 10, jeweils bei der ersten Aufgabe einer Art: Ein richtiger Tipp während Kokos Anleitung löst „Spitze!“ aus, das im selben Moment von „Tippe im Plan auf die Blume.“ abgebrochen wird. Ursache: `ask()` in `geo-ui.js` und zwei Stellen in `geo-berge.js` prüfen nicht, ob schon getippt wurde. Andere Inseln tun das.
- Station 8: Nach dem dritten Fehltipp wartet die App 1,8 Sekunden ohne Sperre. Wer dann tippt, setzt das Tier zweimal, und ein anderes kommt nie dran.
- Die nächste Aufgabe nimmt Tipps an, sobald sie erscheint. Ein zweiter Tipp nach dem Treffer zählt dort schon als Fehler. Der Umbau gehört in `round.js` und hilft vermutlich allen Inseln.

**V2 · Schulweg: anhalten** *(bestätigt)*
- Koko läuft ohne Halt über die Strasse, auch wenn ein Auto darauf ist. Neu: Am Strassenrand stehen bleiben, nach links und rechts schauen, „Halt! Warten. Schauen. Hören. Dann gehen.“ Die Frage „Wo gehst du sicher über die Strasse?“ wird zu „Wo ist der Fussgängerstreifen?“, denn gelb heisst nicht automatisch sicher.

**V5 · Wege antworten** *(bestätigt)*
- Nach einem falschen Abzweig kommt die Beschreibung nicht wieder, auch Koko wiederholt nur „Hier ist es nicht!“. Neu: Koko sagt den Weg nochmals.
- Das Kind tippt auf das genannte Ziel oder den Fussgängerstreifen, und nichts passiert. Neu: Ein Streifen an der Kreuzung zählt wie die Fussspur, ein fernes Ziel hüpft und lenkt den Blick auf die Fussspuren.

**V12 · Der Blickwechsel wird abgefragt, aber nie gezeigt** *(bestätigt)*
- Neu: Als Einstieg und als Hilfe kippt das Ding sichtbar nach oben. Die Kuh steht ganz da statt nur als Kopf. Unter den Antworten sind zwei runde und zwei eckige; heute ist in den Aufgaben 1–3 die richtige Antwort immer der Ausreisser.

**V4 · Dem Weg nach** *(bestätigt)*
- Zu jedem Ziel führt genau ein Weg, und Koko nennt das Ziel. Wer nur „Hütte“ behält, löst alles. Neu ab Aufgabe 4: „Geh an der Palme vorbei. Geh über die Brücke. Was findest du dort?“ Damit werden auch die zwei Palmen an derselben Kreuzung zur sinnvollen Knobelei. Fehlersatz: „Das war auch richtig gehört. Aber hier geht es nicht weiter.“

**V7 · Raten** *(nachgerechnet)*
- Die meisten Auswahlaufgaben der anderen Inseln werten den ersten Tipp. Die Balloninsel lässt einen Fehltipp frei (Konzept 6.1). Bei vier Antworten holt ein blind tippendes Kind so in 64 % der Runden mindestens einen Stern; zählt der erste Tipp, sind es 11 %. Bei „Dem Weg nach“ sind es heute rund 90 %.
- Ein Kind, das 70 % der Aufgaben auf Anhieb löst, bekommt auch mit der strengeren Regel in 94 % der Runden einen Stern.
- Der freie Fehltipp bleibt bei Aufgaben mit mehreren Tipps (Wege, Tiere, „Tippe auf alle“).

**V8 · Zustände** *(bestätigt)*
- In Station 9 erscheint die Lösung als grüner Schleier auf grüner Wiese neben grauen Rechtecken; bei simulierter Rot-Grün-Schwäche sieht sie gleich aus wie ein Fehler. Neu: Häkchen und dicker Rand für richtig, pulsierender Rand für Hilfe, blass für falsch.

**V9 · Die Schweiz** *(bestätigt)*
- „Ganz gross und an der Grenze“ passt auch auf den Genfersee. „Wasserfall am Rhein“: Der Fluss läuft sichtbar durch den falschen Kreis bei Chur. Die Karte liegt in Hellblau, die Schweiz wirkt wie eine Insel. Es kommen immer dieselben acht Fragen in gleicher Reihenfolge.
- Neu: Zuerst ein kurzer Rundflug, der die Orte zeigt, dann fragen (wie schon beim Wohnort). „Such den grossen See oben rechts.“ Umgebung beige, „Rundherum sind andere Länder.“

**V10 · Kokos Zimmer** *(bestätigt)*
- Bei 29 % der Fragen nach kleinen Dingen steht ein Möbel davor, das betrifft fast zwei von drei Runden. In den Aufgaben 7–8 pulsiert das Möbel, lässt sich aber nicht ziehen.

**V3, V6 · Schulweg und „Wie ging der Weg?“** *(bestätigt)*
- Die Bäckerei steht am Ende einer Sackgasse, obwohl Koko „vorbei“ sagt. Die Aufgaben 7 und 8 sind identisch.
- Kokos rote Spur bleibt stehen, das Kind liest ab statt sich zu erinnern. In den Aufgaben 1–3 gibt es nur zwei Karten, sie sind nicht verlierbar. Stein und Brunnen liegen manchmal gleich weit vom Weg, trotzdem gilt einer als falsch.

**Weitere Punkte**
- **V11:** Das Murmeltier sieht aus wie ein Biber, der Fisch wie ein Meerfisch. Kühe auf der Alp sind richtig. Koko sagt bei jedem Fehler denselben Satz, und der verrät schon die Lösung. *(bestätigt)*
- **V13:** Das Meerbild zeigt nicht, was vorne und was hinten steht; zwei von vier Karten fallen schon durch Zählen weg. *(bestätigt)* Auf dem iPad mini sind manche Zeichen nur etwa 3 × 2 mm gross. *(nicht nachgemessen)*
- **V14:** Berge von oben sehen aus wie Steine, zur Brücke führt kein Weg, Tippflächen von Dorf, See, Fluss und Brücke überlappen sich. *(bestätigt)*
- **V16:** In den Stationen 1, 3, 8 und in den Aufgaben 1–6 von Station 4 fehlt der Lautsprecher. Nach einem Fehler lässt sich die Frage nicht mehr abrufen. *(bestätigt)*
- **V17:** „Kirche“ statt „Kapelle“, „Stein“ statt „Felsen“, überall „Schatzkiste“. Nach der Runde ein Satz für draussen: „Zeig heute jemandem deinen Schulweg.“

**Auf dem iPad zu prüfen** *(nur im Browser gemessen)*: Verrutscht der Finger beim Tippen um mehr als etwa 14 Bildpunkte, passiert nichts. Liegt der Handballen auf, zählt der Tipp nicht. Das beträfe alle Inseln.

---

## 3. Neue Stationen

Noten 1–5, 5 = unbedingt bauen. Die letzten drei stehen schon im Konzept (Gebiet Hafen).

| | Station | Gebiet | L | P | U | Schnitt |
|---|---|---|---|---|---|---|
| N1 | **Wo ist Koko?** | Berge | 5 | 5 | 5 | **5,0** |
| N4 | **Ich mache die Karte** | Strand | 4 | 4 | 4 | **4,0** |
| N6 | **Höher, höher!** | Berge | 4 | 4 | 3 | **3,7** |
| N8 | Schatzsuche mit Feldern | Hafen | 3 | 2 | 3 | 2,7 |
| N2 | Halt am Strassenrand | Dschungel | 3 | 2 | 2 | 2,3 |
| N7 | Das Papierschiffchen | Berge | 3 | 2 | 2 | 2,3 |
| N3 | Wie kommen wir hin? | Berge | 2 | 2 | 2 | 2,0 |
| N5 | Welches Boot sieht das? | Strand | 2 | 2 | 2 | 2,0 |
| N9 | Wappen-Memory | Hafen | 2 | 1 | 2 | 1,7 |
| N10 | Rund um die Welt | Hafen | 2 | 1 | 1 | 1,3 |

### N1 · „Wo ist Koko?“ (Berge, nach „Berg, See und Fluss“)

- **Lernziel:** Eine Stelle über ihre Nachbarn vom Bild auf die Karte übertragen. Das ist der Schritt, der heute fehlt: Bisher sucht das Kind Dinge, nie einen Ort.
- **So geht es:** Links das Tal mit Koko, rechts die Karte mit drei bis vier gleichen Fähnchen. Das Kind tippt auf Kokos Fähnchen. Danach fliegt Koko vom Bild an die Stelle.
- **Steigerung:** 1–2 Koko steht bei einem einmaligen Ding · 3–4 gleiches Ding, andere Seite · 5–6 nur Kartenzeichen · 7–8 umgekehrt, von der Karte zum Bild.
- **Hilfe:** Koko fragt nach dem Nachbarn → zwei Nachbardinge leuchten in Bild und Karte → Koko fliegt hin.
- **Koko:** „Ich stehe hier. Wo ist das auf der Karte?“ · „Schau: Was ist neben mir?“ · „Bin ich auf dieser Seite vom Fluss oder auf der anderen?“
- **Bilder:** Das Tal gibt es schon in drei Ansichten. Neu sind Fähnchen und zwei weitere Täler, sonst lernt das Kind auswendig.
- **Nicht hinein:** Fernrohr zum Ziehen, Live-Bild, Blickrichtung. Wer schiebt, bis zwei Bilder gleich aussehen, liest die Karte nicht.

### N4 · „Ich mache die Karte“ (Strand, nach den Kartenzeichen)

- **Lernziel:** Selbst eine Karte herstellen und am Ergebnis prüfen.
- **So geht es:** Oben die Insel vom Meer aus, unten eine leere Karte. Das Kind tippt ein Zeichen an, dann einen von sechs grossen Plätzen. Bei „Fertig“ kippt die Karte auf und wird zum Bild neben dem Original. Das Kind vergleicht und ändert.
- **Steigerung:** 1–2 zwei Dinge, links und rechts · 3–4 drei Dinge, auch vorne und hinten · 5–6 vier · 7 Kokos Karte verbessern · 8 eigene Insel, immer richtig.
- **Koko:** „Mach du die Karte!“ · „Jetzt schauen wir vom Meer aus. Sieht es gleich aus?“ · „Das ist deine Insel!“
- **Voraussetzung:** V13 (vorne und hinten im Meerbild) und die Kippbewegung aus V12.

### N6 · „Höher, höher!“ (Berge, vor „Die Schweiz von oben“)

- **Lernziel:** Je höher, desto kleiner die Dinge und desto mehr sieht man. Schliesst den Sprung vom Tal zur Schweiz.
- **So geht es:** Das Kind zieht den Ballon an einem Seil am Rand hoch oder tippt eine von vier Marken an. Das Bild zoomt mit: Haus, Dorf, Tal, Schweiz. Ein Kameraknopf bestätigt.
- **Steigerung:** 1–3 Auftrag („Flieg so hoch, bis du das ganze Dorf siehst.“) · 4–6 Kokos Foto treffen · 7–8 das eigene Haus beim Steigen im Auge behalten.
- **Koko:** „Noch höher!“ · „Zu hoch! Flieg ein bisschen tiefer.“ · „Klick! Genau so sah es aus.“
- **Risiko:** Der Zoom könnte auf älteren iPads ruckeln. Der Lerngewinn ist nach Ansicht des UX/UI-Entwicklers nicht belegt.

### Die übrigen Ideen

- **Halt am Strassenrand:** Koko wartet oder geht, je nachdem, ob ein Auto rollt oder steht. **Nur nach Prüfung durch die Verkehrsinstruktion**, alle drei warnen vor falscher Sicherheit.
- **Das Papierschiffchen:** Steine umlegen, Wasser vom Berg in den See leiten. Hübsch, aber nahe an der Programmierinsel.
- **Wie kommen wir hin?:** Zu Fuss, Zug, Schiff oder Seilbahn. Oft sind mehrere Antworten vernünftig.
- **Welches Boot sieht das?:** Von welcher Seite wurde das Foto gemacht? Für viele Sechsjährige zu schwer.

---

## 4. Streitpunkte und Entscheid

| Frage | Stimmen | Entscheid |
|---|---|---|
| Ab wann wird das Ziel nicht mehr genannt (V4)? | einig: ab Aufgabe 4, nur zusammen mit V5 | In 4–6 zwei Orientierungspunkte, in 7–8 drei. Nach dem ersten Fehler öffnen sich die Bildkarten, und Koko sagt den Weg neu. |
| Zählt der erste Tipp (V7)? | einig: ja | Erst einführen, wenn V1, V9, V10 und V12 behoben sind. Sonst sperren unfaire Fragen das schwache Kind aus, denn die nächste Station verlangt einen Stern. |
| Sperre nach einem Fehler? | L, P: bis Koko fertig ist · U: höchstens 1 Sekunde, sonst wirkt es wie ein Absturz | Bis Koko fertig ist, höchstens 2 Sekunden. Die meisten Fehlersätze („Da steht der Tisch.“) dauern gemessen 1,2 bis 1,7 Sekunden, der Unterschied ist also klein. Nur zwei Sätze in Station 3 sind länger (2,7 und 4,2 Sekunden). |
| Fussspuren erst nach dem letzten Satz? | P, U: zeigen, aber ruhig · L: erst danach zeigen | Sichtbar und blass; nach dem letzten Satz pulsieren sie. Ein früher Tipp zählt nicht. |
| Genügt das Anhalten in Station 7? | einig: ja | V2 bauen, die eigene Station nur mit fachlicher Prüfung. |
| Bildaufgaben aus Station 9 vorziehen? | U: ja · P, L: nein (L zog ihren eigenen Vorschlag zurück) | Nein. Bild, Ansicht von oben und Zeichen desselben Tals gehören zusammen. |
| Wohin kommt „Wo ist Koko?“ | L, U: Berge · P: Dschungel | Berge, weil dort die Bilder schon da sind. |

**Offen:** L und U möchten, dass der Fortschrittspunkt nach einem Fehler nicht mehr rosa wird. Das gilt heute auf allen Inseln, ist also ein eigener Entscheid.

---

## 5. Was bleiben soll

- **Orientierungspunkte statt links und rechts.**
- **Der falsche Weg wird gegangen und führt zurück.** Das Kind sieht die Folge (von P und U genannt).
- **Koko benennt das falsch Getippte** („Da steht der Schuh.“). So lernen Kinder mit wenig Deutsch neue Wörter (L und P).
- **Das Zimmerbild antwortet:** Antippen nennt das Ding und zählt nie als Fehler (L und U).
- **Wohnort: zuerst zeigen, dann wiederfinden.** Nach Ansicht der Lehrerin das beste Muster der Insel.
- **Grosse Tippflächen**, auf acht Formaten nie unter 64 Bildpunkten.

---

## 6. Vorschlag für die Reihenfolge

1. **Paket A, reparieren:** V1, V2, V5, V8, V16 und aus V10 die verdeckten Dinge. Behebt Fehler und den Schulweg.
2. **Paket B, ehrlich üben:** V12, V4, V6, V9, V3, zuletzt V7.
3. **Neue Station „Wo ist Koko?“** samt zwei weiteren Tälern (deckt einen Teil von V14 ab).
4. **Später:** V13 und danach „Ich mache die Karte“, V11, V17, „Höher, höher!“.
5. **Zurückstellen:** V15, V18 und die übrigen neuen Stationen.

Die Schritte 1 bis 3 sind gebaut. Dadurch sind neue Sätze dazugekommen; ihre Sprach-Clips müssen am Mac noch erzeugt werden.
