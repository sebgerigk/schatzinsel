#!/usr/bin/env python3
"""Erzeugt die deutschen Sprach-Clips für die App mit der macOS-Stimme.

Aufruf (im Projektordner):  python3 tools/gen-audio.py ["Petra (Premium)"]

Liest alle sprechbaren Texte aus content/*.json, erzeugt pro Text eine
kleine AAC-Datei in assets/audio/ und schreibt assets/audio/index.json
(Text -> Dateiname). Bereits vorhandene Clips werden nicht neu erzeugt.
Die Begrüssungen aus content/gruesse.json bekommen je Sprache eine eigene Stimme (Index: „fr:Bonjour!“).
"""
import audioop
import hashlib
import json
import math
import re
import os
import subprocess
import sys
import tempfile
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "audio")
VOICE = sys.argv[1] if len(sys.argv) > 1 else "Petra (Premium)"
# Kurze Stille vor jedem Clip: ohne sie verschluckt die Tonausgabe gern die erste Silbe.
LEAD_IN = "[[slnc 250]] "
VERSION = "v3"
# Klang: Die Stimme liefert Details bis etwa 20 kHz. Mit 44,1 kHz bleiben s, sch, f und z
# klar unterscheidbar (bei 22 kHz war über 11 kHz alles abgeschnitten).
RATE = 44100
BITRATE = 64000
TAIL_MS = 80          # Stille am Ende: so kurz, dass Koko gleich weitermachen kann
FADE_MS = 15          # sanftes Ausblenden gegen Knackser
TARGET_DB = -16.0     # Lautstärke des gesprochenen Teils, damit alle Clips gleich laut wirken
MAX_BOOST_DB = 4.0    # Zischlaute (Dachchchch) nicht übermässig anheben
MAX_CUT_DB = 3.0
PEAK_DB = -1.0        # nie lauter als knapp unter Vollaussteuerung

NUMBERS = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben",
           "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn",
           "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn", "zwanzig"]


def load(name):
    with open(os.path.join(ROOT, "content", name), encoding="utf-8") as f:
        return json.load(f)


# ---------- Betonte Wörter für Fehler beim Schreiben ----------
# Vertippt sich das Kind, spricht Koko das Wort noch einmal und dehnt dabei
# den Laut, an dem der Fehler passiert ist: Schnecke -> „Schneeeeeeeecke".
# Die Stimme dehnt nur, was ausgeschrieben dasteht. Das klappt gut bei
# Selbstlauten, mässig bei m, n, l, f, sch und ch – Laute wie k, t, p oder s
# lassen sich gar nicht halten. Dort macht Koko stattdessen eine kleine Pause
# vor dem Laut (Ra-kete), bei doppelten Mitlauten an der Silbengrenze (Son-ne).

STRETCH = 8                       # so oft steht der gedehnte Buchstabe da
VOWELS = "aeiouäöüy"
LONG_VOWELS = ["ie", "ei", "ai", "au", "eu", "äu", "aa", "ee", "oo"]
HOLD = ["sch", "ch", "m", "n", "l", "f"]     # Mitlaute, die sich halten lassen


def units(word):
    """Zerlegt ein Wort in Laute: [(start, ende, art)]; art ist 'vowel', 'hold', 'double' oder 'stop'."""
    low = word.lower()
    out, i = [], 0
    while i < len(low):
        rest = low[i:]
        if rest.startswith("sch"):
            out.append((i, i + 3, "hold")); i += 3; continue
        if i == 0 and rest[:2] in ("st", "sp"):
            out.append((i, i + 2, "stop")); i += 2; continue
        two = rest[:2]
        if two in LONG_VOWELS or (len(two) == 2 and two[0] in VOWELS and two[1] == "h"
                                   and (i + 2 == len(low) or low[i + 2] not in VOWELS)):
            out.append((i, i + 2, "vowel")); i += 2; continue
        if two == "ch":
            out.append((i, i + 2, "hold")); i += 2; continue
        if two in ("ck", "tz") or (len(two) == 2 and two[0] == two[1] and two[0] not in VOWELS):
            out.append((i, i + 2, "double")); i += 2; continue
        c = low[i]
        out.append((i, i + 1, "vowel" if c in VOWELS else "hold" if c in HOLD else "stop"))
        i += 1
    return out


def has_vowel(text):
    return any(c in VOWELS for c in text.lower())


def stressed(word, unit, cuts):
    """Wie Koko das Wort mit Betonung auf diesem Laut spricht (oder das Wort selbst).
    cuts: Stellen der Silbengrenzen im Wort (aus „syl" in words.json)."""
    a, b, kind = unit
    head, part, tail = word[:a], word[a:b], word[b:]
    if kind == "vowel":
        # Bei ie und Dehnungs-h wird der erste Buchstabe gedehnt (Biiiiene, Kuuuuh), sonst der letzte (Eiiiimer).
        if part.lower() == "ie" or part.lower().endswith("h"):
            return head + part[0] + part[0].lower() * (STRETCH - 1) + part[1:] + tail
        return head + part + part[-1].lower() * (STRETCH - 1) + tail
    if kind == "hold":
        sound = part.lower()
        return head + part + sound * ((STRETCH - 1) // len(sound) if len(sound) > 1 else STRETCH - 1) + tail
    if kind == "double":
        # Silbengrenze zwischen den beiden Buchstaben, wenn danach noch ein Selbstlaut kommt (Son-ne, Schne-cke).
        if has_vowel(tail):
            cut = a + 1 if part[0] == part[1] or part == "tz" else a
            return word[:cut] + "-" + word[cut:]
        if part.lower()[0] in HOLD:
            return head + part + part[-1].lower() * (STRETCH - 2) + tail
        return word
    # Nicht dehnbar: kleine Pause direkt am Laut – an einer Silbengrenze (Kis-te, Ker-ze)
    # oder gleich nach einem Selbstlaut (Ra-kete). Mitten in „Kr" oder „Schw" klänge es buchstabiert.
    for cut in (a, b):
        if cut in cuts:
            return word[:cut] + "-" + word[cut:]
    if head and head[-1].lower() in VOWELS and has_vowel(tail):
        return head + "-" + word[a:]
    return word


def emphasis_table():
    """{Wort: [betonte Fassung je Buchstabe]} für alle Wörter aus words.json."""
    table = {}
    for entry in load("words.json"):
        word = entry["w"]
        cuts, at = set(), 0
        for syl in entry["syl"].split("-")[:-1]:
            at += len(syl)
            cuts.add(at)
        per_letter = [None] * len(word)
        for unit in units(word):
            text = stressed(word, unit, cuts)
            for k in range(unit[0], unit[1]):
                per_letter[k] = text
        table[word] = per_letter
    return table


def schreibtexte():
    """Sätze der Höhle auf der Schreibinsel – dieselben, wie sie js/games/saetze*.js zusammensetzen."""
    t, out = load("schreibtexte.json"), []
    out.extend(w[0] for k in ("anfang", "mitte", "lang", "tippen") for w in t[k])
    paare = [w for p in t["paare"] for w in p[:2]] + [w[:5] for w in t["wahl"]]
    for a, b, wort, art, tipp in paare:
        out.append(tipp)
        # „Ist es ein Boot oder ein Haus?“ – nach dem ABC wie istEs() in saetze-wort.js
        out.append("Ist es " + " oder ".join(t["ein"][w] for w in sorted((a, b), key=abc)) + "?")
        out.append(f"{art} {wort}")
    out.extend(w for stufe in t["schreiben"].values() for w in stufe)
    f = t["fehler"]
    richtig = [r for k in ("gross", "luecke", "zeichen", "zwei", "satz", "offen") for _, r in f[k]] + f["frei"]
    out.extend(s.strip() for r in richtig for s in re.findall(r"[^.?!]+[.?!]", r))
    s = t["satz"]
    saetze = [x[0] for x in s["verb"]] + s["drei"] + s["aussage"] + s["frage"]
    out.extend(saetze)
    out.extend(w for x in saetze for w in re.sub(r"[.?]$", "", x).split(" "))   # einzelne Wörter als Hilfe
    out.extend(t["brief"]["ideen"])
    return out


def abc(word):
    """Ordnung wie im Wörterbuch: ä wie a, ö wie o, ü wie u."""
    return word.lower().translate(str.maketrans("äöü", "aou"))


def collect():
    texts = []
    for value in load("phrases.json").values():
        texts.extend(value if isinstance(value, list) else [value])
    texts.extend(w["w"] for w in load("words.json"))
    texts.extend(s["t"] for s in load("sentences.json"))
    words = {w["w"] for w in load("words.json")}
    for story in load("stories.json"):
        texts.extend(story["lines"])
        texts.append(story["q"])
        # Antworten, die kein Bildwort sind („Es ist kalt.“) – Koko sagt sie nach der richtigen Wahl
        texts.extend(o for o in story["options"] if o not in words)
    for story in load("rechengeschichten.json"):
        texts.extend(story["lines"])
        texts.append(story["q"])
    # Lesetexte: dieselben Sätze, wie sie js/games/lesetexte.js zusammensetzt (fertig, ohne, teil)
    lt = load("lesetexte.json")
    texts.extend(s[0] for s in lt["blitz"])
    texts.extend((s["vor"] + " " if "vor" in s else "") + s["t"].replace(s["x"], s["o"][0], 1) for s in lt["falsch"])
    texts.extend(s["t"] for s in lt["falsch"])   # der verkehrte Satz als letzte Hilfe
    texts.extend(lt["dinge"].values())
    for s in lt["er"]:
        texts.extend(line.replace("*", "") for line in s["l"])
        texts.append(s["q"])
        texts.append(s["da"])
    for s in lt["tu"]:
        texts.append(re.sub(r"[\[\]{}]", "", s["t"]))
        texts.extend((a or b).rstrip(",") for a, b in re.findall(r"\[(.+?)\]|\{(.+?)\}", s["t"]))
    texts.extend(schreibtexte())
    # Werft: Koko nennt Teil und Preis („Laterne: 6 Münzen.“) – gleiche Sätze wie in werft.js
    with open(os.path.join(ROOT, "js", "content", "shipyard.js"), encoding="utf-8") as f:
        for name, price in re.findall(r"name: '([^']+)', price: (\d+)", f.read()):
            if int(price) > 0:
                texts.append(f"{name}: {price} Münzen.")
    texts.extend(load("extras.json")["grossSaetze"])
    # Verlängern: Koko sagt die Mehrzahl („zwei Hunde.“) – wie mzSay in schreiben.js
    texts.extend(f"zwei {w['mz']}." for w in load("words.json") if "mz" in w)
    # Silben klatschen: Koko spricht das Wort in Silben („Ba, na, ne.“) – wie sylSpoken() in lesen.js
    for w in load("words.json"):
        parts = w["syl"].split("-")
        if len(parts) > 1:
            texts.append(", ".join([parts[0]] + [p.lower() for p in parts[1:]]) + ".")
    texts.extend("ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ")
    texts.extend(NUMBERS)
    for per_letter in emphasis_table().values():
        texts.extend(per_letter)
    seen, unique = set(), []
    for t in texts:
        if t not in seen:
            seen.add(t)
            unique.append(t)
    return unique


# ---------- Begrüssungen in anderen Sprachen (Balloninsel, Reise durch Europa) ----------
# Je Sprache die macOS-Stimmen, die in Frage kommen, die beste zuerst. Für einige Sprachen hat macOS keine eigene
# Stimme; dann spricht eine aus einer Nachbarsprache (mit * markiert) oder zur Not Kokos Stimme.
GREETING_VOICES = {
    "fr": ["Audrey", "Aurélie", "Thomas"], "it": ["Federica", "Emma", "Alice"], "es": ["Mónica", "Marisol", "Jorge"],
    "pt": ["Joana", "Catarina"], "en": ["Kate", "Serena", "Daniel"], "nl": ["Claire", "Ellen", "Xander"], "da": ["Sara", "Magnus"],
    "sv": ["Klara", "Alva"], "pl": ["Ewa", "Zosia"], "cs": ["Iveta", "Zuzana"], "sk": ["Laura"], "hu": ["Tünde"], "ro": ["Ioana"],
    "sl": ["Tina"], "hr": ["Lana"], "el": ["Melina"], "bg": ["Daria"], "tr": ["Yelda"], "uk": ["Lesya"], "ru": ["Katya", "Milena"], "ta": ["Vani"],
    "bs": ["*Lana"], "sr": ["*Lana"], "mk": ["*Lana"], "sq": ["*Alice"], "rm": ["*Alice"], "be": ["*Milena"],
}


def installed_voices():
    """{Name ohne Zusatz: voller Name} aller Stimmen auf diesem Mac; Premium vor Erweitert vor einfach."""
    out = subprocess.run(["say", "-v", "?"], capture_output=True, text=True).stdout
    found = {}
    for line in out.splitlines():
        m = re.match(r"(.+?)\s+[a-z]{2,3}[_-]\S+\s+#", line)
        if not m:
            continue
        full = m.group(1).strip()
        base = re.sub(r"\s*\(.*\)$", "", full)
        rank = 0 if "Premium" in full else 1 if re.search(r"Enhanced|Erweitert", full) else 2
        if base not in found or rank < found[base][0]:
            found[base] = (rank, full)
    return {base: full for base, (_, full) in found.items()}


def greetings():
    """[(Schlüssel im Index, was die Stimme spricht, Stimme, Anmerkung)] aus content/gruesse.json."""
    voices, out, seen = installed_voices(), [], set()
    for entries in load("gruesse.json").values():
        for shown, lang, *script in entries:
            key = lang + ":" + shown
            if key in seen:
                continue
            seen.add(key)
            if lang == "de":
                out.append((key, shown, VOICE, ""))
                continue
            name = next((n for n in GREETING_VOICES.get(lang, []) if n.lstrip("*") in voices), None)
            if name is None:
                out.append((key, shown, VOICE, "ohne eigene Stimme, Koko spricht"))
                continue
            # Eine Nachbarstimme liest die lateinische Umschrift; nur bei Belarussisch passt ihre Schrift.
            own = not name.startswith("*") or lang == "be"
            out.append((key, script[0] if script and own else shown, voices[name.lstrip("*")], "Nachbarstimme" if name.startswith("*") else ""))
    return out


def pcm_of(path):
    """16-Bit-Mono-Daten einer WAV-Datei (auch im erweiterten WAV-Format von say)."""
    raw = open(path, "rb").read()
    i = raw.index(b"data")
    size = int.from_bytes(raw[i + 4:i + 8], "little")
    data = raw[i + 8:i + 8 + size]
    return data[:len(data) // 2 * 2]


def polish(data):
    """Kürzt die Stille am Ende und gleicht die Lautstärke an."""
    win = RATE // 100 * 2                      # 10 ms
    frames = [audioop.rms(data[i:i + win], 2) for i in range(0, len(data) - win + 1, win)]
    if not frames or max(frames) == 0:
        return data
    loud = max(frames) * 0.03
    active = [k for k, r in enumerate(frames) if r > loud]
    end = min(len(data), (active[-1] + 1) * win + RATE * TAIL_MS // 1000 * 2)
    data = data[:end]
    spoken = b"".join(data[k * win:(k + 1) * win] for k in active)
    rms = audioop.rms(spoken, 2) or 1
    gain_db = TARGET_DB - 20 * math.log10(rms / 32768)
    gain_db = max(-MAX_CUT_DB, min(MAX_BOOST_DB, gain_db))
    peak = audioop.max(data, 2) or 1
    gain_db = min(gain_db, PEAK_DB - 20 * math.log10(peak / 32768))
    data = audioop.mul(data, 2, 10 ** (gain_db / 20))
    fade = RATE * FADE_MS // 1000
    head, tail = data[:-fade * 2], data[-fade * 2:]
    faded = b"".join(audioop.mul(tail[k * 2:k * 2 + 2], 2, 1 - k / fade) for k in range(fade))
    return head + faded


def render(text, target, voice=None):
    with tempfile.TemporaryDirectory() as tmp:
        raw = os.path.join(tmp, "say.wav")
        clean = os.path.join(tmp, "clip.wav")
        subprocess.run(["say", "-v", voice or VOICE, f"--data-format=LEI16@{RATE}", "-o", raw, LEAD_IN + text], check=True)
        with wave.open(clean, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(polish(pcm_of(raw)))
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", str(BITRATE), "-q", "127",
                        "-c", "1", clean, target], check=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    index = {}
    made = 0
    for text in collect():
        name = hashlib.sha1((VERSION + "|" + VOICE + "|" + text).encode("utf-8")).hexdigest()[:12] + ".m4a"
        target = os.path.join(OUT, name)
        if not os.path.exists(target):
            render(text, target)
            made += 1
        index[text] = name
    notes = {}
    for key, text, voice, note in greetings():
        name = hashlib.sha1((VERSION + "|" + voice + "|" + text).encode("utf-8")).hexdigest()[:12] + ".m4a"
        target = os.path.join(OUT, name)
        if not os.path.exists(target):
            render(text, target, voice)
            made += 1
        index[key] = name
        if note:
            notes.setdefault(note, []).append(f"{key} ({voice})")
    # Clips entfernen, die nicht mehr gebraucht werden
    keep = set(index.values())
    for f in os.listdir(OUT):
        if f.endswith(".m4a") and f not in keep:
            os.remove(os.path.join(OUT, f))
    with open(os.path.join(OUT, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, "emphasis.json"), "w", encoding="utf-8") as f:
        json.dump(emphasis_table(), f, ensure_ascii=False, indent=1)
    print(f"{len(index)} Clips im Index, {made} neu erzeugt (Stimme: {VOICE})")
    for note, keys in notes.items():
        print(f"Begrüssungen, {note}: " + ", ".join(keys))


if __name__ == "__main__":
    main()
