# Wortflüssigkeit — Der Algorithmus

**Ziel:** 15 Aufgaben in 20 Min = 80 Sek/Aufgabe. Deterministische Cloud-Konstruktion + Antwort-verankerte Suche, statt Brute-Force-Permutation.

## Kritische Rahmenbedingungen

- Notizen IM TESTHEFT sind erlaubt — Cloud-/Streu-Layout ist Standardtechnik.
- Item-Format: 6–10 Großbuchstaben. Lösung = genau ein deutsches Substantiv im Nominativ Singular.
- Ausgeschlossen als Lösung: Plurale, Adjektive, Verben, Eigennamen, Diminutive (-CHEN/-LEIN), Umlaute Ä/Ö/Ü, ß. Eingedeutschte Fremdwörter sind möglich.
- Antworten A–D = Anfangsbuchstaben. E = "Keine der Antwortmöglichkeiten ist richtig". Du musst meist nur den ersten Buchstaben committen, nicht das ganze Wort.
- E ist legitim — wenn keiner der vier Buchstaben passt, E selbstbewusst wählen.
- Keine Minuspunkte — bei Unsicherheit IMMER raten.

---

## Die 4 Werkzeuge im Kopf (VOR dem Testtag fest!)

### Werkzeug 1 — Häufige Anfangsbuchstaben (Substantive)

**Häufig:** S, D, A, K, B, W, M, P, F, H, G, V

**Selten:** C (selten allein, fast immer in CH/CK/SCH), Y, X, Q

Beim Blindraten zwischen A–D: niemals C oder Y wenn andere im Topf sind.

### Werkzeug 2 — Digraphen & Diphthonge (immer als Block!)

**Vokal-Diphthonge:** EI · IE · AU · EU · AI

**Konsonanten-Cluster:** CH · CK · SCH · PF · PH · ST · SP · TZ · QU

Wenn die Buchstaben den Cluster zulassen, gehört er fast immer in die Lösung.

### Werkzeug 3 — Produktive Affix-Liste

**Präfixe** (vor Wortstamm): BE-, GE-, VER-, VOR-, ENT-, ER-, ZER-, UN-, AB-, AN-, AUF-, AUS-, EIN-, MIT-, NACH-, ÜBER-, UNTER-, ZU-

**Substantiv-Suffixe** (nach Wortstamm):

- Feminin: -UNG, -HEIT, -KEIT, -SCHAFT, -ION, -IE, -EI, -UR, -ENZ, -ANZ, -NIS
- Maskulin: -ER, -LING, -ISMUS, -ANT, -ENT, -OR
- Neutrum: -TUM, -MENT, -AT (Diminutive -CHEN/-LEIN sind als Lösung ausgeschlossen!)

**Adjektiv-Suffixe (= Eliminations-Signal!):** -LICH, -IG, -ISCH, -BAR, -SAM, -HAFT

Endet dein Kandidat darauf → falsch, weil kein Substantiv.

### Werkzeug 4 — Doppelkonsonanten-Heuristik

Konsonanten:Vokal-Verhältnis ≥ 2.5 : 1 im Buchstabensalat → Doppelkonsonant fast garantiert.

Häufige Doppel: TT, SS, FF, LL, MM, NN, PP, RR. Doppelvokale (AA/EE/OO) selten.

**Pflicht-Drill vor Testtag:** Alle 4 Werkzeuge in <90 Sek abrufbar. Ohne diese vier Listen funktioniert der Algorithmus nicht.

---

## Der Algorithmus — 5 Phasen

### PHASE 0 · Scan + Triage (5s)

- Antworten A–E sichten — die vier Buchstaben aus A–D notieren.
- Länge zählen: ≤6 → kurz; 7–8 → mittel; ≥9 → ausschließlich heuristisch.
- Pop-out-Fenster offen lassen: 2–3 Sek nur hinschauen, NICHT schreiben — Insight-Lösungen erscheinen oft in <2 Sek. Wenn Wort poppt → direkt zu Phase 4.

### PHASE 1 · Letter Inventory (10s)

1. Vokal-/Konsonant-Verhältnis überschlagen. Verhältnis ≥ 2.5:1 → Doppelkonsonant suchen.
2. Diagnostische Marker im Buchstabentopf identifizieren: SCH, CH, CK, PF, PH, ST, SP, TZ vorhanden? → Cluster-Anker. EI, IE, AU, EU, AI möglich? → Diphthong-Anker.
3. Suffix-Kandidaten prüfen: passen Buchstaben für -UNG, -HEIT, -KEIT, -ION, -ER, -NIS, -TUM, -MENT?
4. Präfix-Kandidaten prüfen: passen Buchstaben für BE-, GE-, VER-, VOR-, ENT-, AUS-, EIN-, AUF-?

### PHASE 2 · Cloud-Konstruktion (15s)

Schreib die Buchstaben NICHT linear ab — sondern als räumliche Wolke:

```
                     [Verbleibende Buchstaben Mitte]
   [Präfix-Kandidat]          (lose, einzeln)         [Suffix-Kandidat]
   z.B. VER, BE, GE                                   z.B. -UNG, -HEIT
                       [Cluster: SCH, CH, EI ...]
```

**Layout-Logik:**

- Links oben: mögliche Präfixe — als Block einkreisen.
- Rechts unten: mögliche Suffixe — als Block einkreisen.
- Mittel-zentral: Digraphen/Cluster — als Block einkreisen.
- Mitte rechts/links: unverbrauchte Einzelbuchstaben.

**Warum Cloud statt Liste:** Lineares Schreiben triggert Lese-Bias auf die ursprüngliche Reihenfolge → Einstellung-Fixation. Cloud zwingt das Auge in neue Pfade.

### PHASE 3 · Antwort-verankerte Suche (30s)

Eskalations-Reihenfolge — NICHT überspringen:

**Ebene 1 — Affix-Anker (10s)**

Wenn Suffix klar identifiziert (z.B. -UNG passt mit U+N+G im Topf):

- Suffix abziehen → übrig bleibt der Stamm.
- Stamm bilden mit den vier Anfangsbuchstaben aus A–D als Start.
- Erste Treffer → Phase 4.

**Ebene 2 — Anfangsbuchstaben-Zyklus (10s)**

Wenn kein klares Affix:

- A-Buchstabe als Start, kombiniere mit identifiziertem Cluster.
- B-Buchstabe als Start → Cluster.
- C-Buchstabe als Start → Cluster.
- D-Buchstabe als Start → Cluster.
- Pro Versuch ~2 Sek innerlich aussprechen — falsch klingende Pronunciation = Hinweis fallen lassen.

**Ebene 3 — Cluster-zuerst-Konstruktion (10s)**

Wenn weder Affix noch Anfangsbuchstaben-Match:

- Beginne mit dem stärksten Cluster (SCH > CH > ST > EI ...).
- Bau drumherum auf — vorne und hinten Buchstaben anhängen.
- Sobald sich ein Wort formt → Phase 4.

Wenn nach 3 Ebenen (~30s) nichts → Phase 5 Verifikation für E vorbereiten.

### PHASE 4 · Verifikation (10s)

Vor dem Markieren prüfen:

1. Alle Buchstaben verbraucht? Genau einmal jeder?
2. Substantiv? Endet nicht auf -LICH/-IG/-ISCH/-BAR/-SAM/-HAFT (Adjektiv-Trap).
3. Singular Nominativ? Endet nicht auf typische Plural-S/-N (Plural-Trap).
4. Kein Diminutiv? Endet nicht auf -CHEN/-LEIN.
5. Kein Umlaut/ß nötig? Falls dein Kandidat Ä/Ö/Ü/ß braucht → falsch.
6. Erster Buchstabe ∈ {A, B, C, D}? Ja → markieren. Nein → **E**.

### PHASE 5 · Skip-and-Return (Fallback)

Bei Sackgasse nach 60s:

- Item markieren (kleines "?" am Rand).
- Weiterspringen — nicht zwingen.
- Am Ende der 20 Min mit frischem Auge zurück.
- Inkubation hilft bei Tip-of-the-Tongue-Lösungen und Anagram-De-Fixation.

---

## Abbruch-Regeln (nicht verhandelbar!)

- **Pop-out kommt in 2–3s:** direkt zu Phase 4 — nicht künstlich Cloud zeichnen.
- **30–40s ohne Hypothese:** Cloud neu zeichnen mit anderem Layout (de-fixation).
- **Timer >60s:** SKIP + Markierung, am Ende zurück.
- **Hard-Cap >80s:** Best Guess: Anfangsbuchstaben aus A–D mit höchster Frequenz (S>D>A>K>B>W); C/Y nur wenn keine Alternative.
- **"Zwei Wörter passen":** Anfangsbuchstabe entscheidet — meist liegt nur einer in A–D.
- **Kandidat braucht Ä/Ö/Ü/ß:** falsch — verwerfen.
- **Kandidat ist Plural / Verb / Adjektiv / Diminutiv:** falsch — verwerfen.
- **"Keine passt" Gefühl mit guter Cloud:** E wählen — Provider-Konsens: häufiger richtig als gefühlt.
- **Festgefressen, Einstellung:** Blatt auf den Kopf drehen oder Abstand nehmen.

---

## Pre-Test-Routine (2 Min vor WF-Teil)

Mental wiederholen:

1. "4 Werkzeuge: Anfangsbuchstaben — Digraphen — Affixe — Doppelkonsonanten".
2. "Cloud, nicht Liste — Präfix links, Suffix rechts, Cluster Mitte".
3. "A–D als Anker für Anfangsbuchstaben — C/Y meiden beim Raten".
4. "Pop-out-Fenster zuerst, 2–3s nur schauen".
5. "60s Skip-Grenze, 80s Hard-Cap".
6. "E ist legitim — Adjektiv-/Plural-/Diminutiv-Endung = automatisch falsch".
7. "Umlaut/ß im Kandidaten = falsch".

---

## Anti-Trap-Cheatsheet

- **Linear abschreiben → Einstellung-Fixation:** Cloud-Layout — niemals lineare Reihenfolge.
- **Sofort Stift ansetzen:** 2–3s Stille zuerst, Pop-out abwarten.
- **30s ohne Bewegung:** Cloud neu zeichnen, anderes Layout.
- **Adjektiv-Endung übersehen (-LICH/-IG/-ISCH):** Phase-4-Checkliste pflicht.
- **Plural-Form akzeptieren:** Singular-Filter Pflicht.
- **Diminutiv (-CHEN/-LEIN) fertig bauen:** Diminutive ausgeschlossen.
- **Umlaut-Wort versucht:** Ä/Ö/Ü/ß nicht in Lösung.
- **Anfangsbuchstabe nicht in A–D:** Antwort = E, kein Verzweifeln.
- **C oder Y blind raten:** S/D/A/K/B/W bevorzugen.
- **Pop-out unterdrückt durch Schreiben:** Ruhe-Fenster ehren.
- **Aufgabe >80s bekämpfen:** SKIP. Eine schwere kostet zwei leichte.
- **"E fühlt sich falsch an":** E ist legitim — Belief-Bias-Trap.

---

## Worked Example — LEISTUNG

**Buchstabensalat:** G U L I S T N E. Antworten A) S, B) L, C) E, D) G, E) Keine.

**Phase 0:** A–D merken: S · L · E · G. Länge 8 → mittel. 2–3s Pop-out — kein klarer Treffer.

**Phase 1:** Vokale U I E (3), Konsonanten G L S T N (5). Verhältnis 1.67 → kein Doppelkonsonant erzwungen. Cluster ST möglich (S+T da). Diphthong EI möglich (E+I da). Suffix -UNG möglich (U+N+G da) — sehr stark, häufigste WF-Endung. Präfix GE- konkurriert mit -UNG um das einzige G — kollidiert.

**Phase 2:** Cloud zeigt drei Blöcke: UNG (Suffix), EI (Diphthong), ST (Cluster). Ein loser Buchstabe übrig: L. Bilanz 3+2+2+1 = 8 ✓.

**Phase 3 · Ebene 1:** -UNG am Ende setzen. Verbleibender Stamm aus L · EI · ST = LEIST. Plus -UNG → LEISTUNG. Erster Buchstabe L → Antwort B.

**Phase 4:** Alle 8 Buchstaben? ✓. Substantiv ("die Leistung", feminines Abstraktum)? ✓. Singular? ✓. Kein Diminutiv? ✓. Kein Umlaut/ß? ✓. Erster Buchstabe L ∈ {S,L,E,G}? ✓ → **B markieren**.

**Lehre:** Suffix-Anker zuerst kollabiert den Suchraum am stärksten. -UNG verbrauchte 3 von 8 Buchstaben und legte Wortklasse + Geschlecht fest. Distraktoren belohnen partielles Sehen (nur ST, nur EI, nur G). Die Cloud verhindert das, weil sie alle Anker auf einmal sichtbar macht.
