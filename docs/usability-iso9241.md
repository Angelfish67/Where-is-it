# Usability nach ISO 9241 – "Where's That?"

Diese Dokumentation zeigt, wie die Benutzeroberfläche die Normen **ISO 9241-110** (Interaktionsprinzipien),
**ISO 9241-112** (Informationsdarstellung) und **ISO 9241-171** (Barrierefreiheit, umgesetzt nach WCAG 2.2 AA) erfüllt.
Die App-Sprache ist Englisch.

## Gestaltungsidee

Die App ist eine Foto-App. Darum steht das **Foto im Mittelpunkt** und die Bedienelemente treten zurück,
so wie man es von Instagram oder TikTok kennt:

- Dunkles Design als Standard, helles Design per Schalter in den Einstellungen. Fotos randlos über den ganzen Bildschirm.
- Schwarz und Weiss, dazu **eine einzige Akzentfarbe** (Limette). Sie bedeutet immer "du / deine nächste Aktion".
- Keine Karten mit Rahmen und Schatten, sondern Flächen, Trennlinien und grosse Schrift.
- Systemschrift des Geräts, keine nachgeladenen Schriften.
- Drei Bereiche in der Tab-Leiste: **Play**, **+** (Posten) und **Profile**.

---

## ISO 9241-110: Interaktionsprinzipien

### 1. Aufgabenangemessenheit
*Die App unterstützt die Aufgabe, ohne unnötige Schritte.*

| Umsetzung | Wo |
|---|---|
| Ein Foto pro Bildschirm, nach oben wischen für das nächste. Der Button "Guess where this is" liegt direkt auf dem Foto | Play |
| Der Standort wird beim Fotografieren **automatisch** übernommen. Wer will, wählt ihn stattdessen **auf der Karte** oder **sucht eine Adresse** | Post |
| **Adresssuche** über der Karte: Strasse, Ort oder Sehenswürdigkeit eintippen, Treffer antippen, der Pin sitzt. Treffer in der Nähe kommen zuerst | Post, Guess |
| Die Karte startet beim **eigenen Standort** statt irgendwo | Guess |
| Nach dem Tipp geht es **direkt zur Rangliste** mit dem eigenen Platz | Guess → Result |
| Feed getrennt in **"To guess"** und **"Finished"**, das Wichtigste zuerst | Play |
| Eigene Fotos als Raster im Profil, ein Tipp öffnet die Rangliste | Profile |
| Leere Zustände bieten die **nächste sinnvolle Aktion** an ("Find friends", "Post your first photo") | Play, Profile |

### 2. Selbstbeschreibungsfähigkeit
*Man sieht jederzeit, wo man ist und was man tun kann.*

| Umsetzung | Wo |
|---|---|
| Gesperrte Fotos sind unscharf und erklären sich selbst: "Post yours to play" mit Button zum Posten | Play, Guess |
| Ist der Button "Post photo" deaktiviert, steht darunter **warum** ("Add a photo first") | Post |
| Der gewählte Standort wird in Worten bestätigt ("Using your current location, accurate to ± 12 m" / "Pinned on the map at …") | Post |
| Anleitung direkt auf der Karte ("Tap where you think this is") und unter den Buttons ("You only get one guess") | Guess |
| Restzeit bei jedem Foto ("23 h left"), Status "Live" oder "Final" bei der Rangliste | Play, Result |
| **Legende** für die Kartenpins (Photo / You / Others) | Result |
| "How it works" beim ersten Start und jederzeit im Menü; "How points work" bei der Rangliste | Play, Profile, Result |
| Beschriftete Buttons statt reiner Icons ("Accept" / "Decline" / "Remove") | Friends |
| Seitenpunkte am Rand zeigen, dass es weitere Fotos zum Wischen gibt | Play |

### 3. Erwartungskonformität
*Die App verhält sich wie gewohnte Apps und ist in sich konsistent.*

| Umsetzung | Wo |
|---|---|
| Aufbau wie bekannte Foto-Apps: Feed zum Wischen, "+" in der Mitte, Profil mit Foto-Raster | überall |
| Zurück-Pfeil oben links, Menü oben rechts, Dialoge und Auswahlmenüs im Systemstil | überall |
| Einheitliche Begriffe: *guess, photo, friend code, ranking* überall gleich | überall |
| Die Akzentfarbe hat überall dieselbe Bedeutung (du / Hauptaktion); Pink ist immer der Fotostandort | Karten, Rangliste, Buttons |

### 4. Lernförderlichkeit
| Umsetzung | Wo |
|---|---|
| Einführung in drei Schritten beim ersten Start | Play |
| Hilfe-Texte bei Eingaben ("Friends find you by this name", "Your friends can add you with … or code …") | Login, Friends |
| Die Regel "erst posten, dann raten" wird genau dort erklärt, wo sie greift | Play, Guess |

### 5. Steuerbarkeit
| Umsetzung | Wo |
|---|---|
| Foto ersetzen ("Change"), Standort neu bestimmen oder auf der Karte ändern ("Change") | Post |
| Tipp verschieben (Pin ziehen) oder zurücksetzen ("Clear") vor dem Absenden | Guess |
| Foto vergrössern und verkleinern per Button | Guess |
| Kartenauswahl abbrechen ("Cancel") ohne Änderung | Post |
| Freundschaftsanfrage zurückziehen ("Withdraw") | Friends |

### 6. Fehlertoleranz
| Umsetzung | Wo |
|---|---|
| **Bestätigungsdialog** vor endgültigen Aktionen: Tipp absenden, Foto löschen, Freund entfernen, Ausloggen | Guess, Result, Friends, Profile |
| Validierung direkt am Feld mit konkreter Lösung ("Use 3–20 characters: a–z, 0–9 …") | Login |
| Benutzername wird schon beim Verlassen des Feldes geprüft ("✓ Available" / "already taken") | Login |
| Findet das Gerät keinen Standort, bietet die App die **Auswahl auf der Karte** und die **Adresssuche** als Ausweg an. Findet die Suche nichts, sagt sie, was man tun kann ("Try another spelling or add the town") | Post, Guess |
| Warnung bei ungenauem GPS (> 100 m) mit Lösungsvorschlag | Post |
| Verständliche Fehlermeldungen statt technischer Codes, immer mit "Try again" | überall (`errorMessage()`) |
| Hinweis "You're offline", sobald die Verbindung fehlt | überall |
| Der Server prüft alles noch einmal (1 Foto pro Tag, nur Freunde, Frist, erst posten dann raten) | `schema.sql` |

### 7. Benutzerbindung (User Engagement)
| Umsetzung | Wo |
|---|---|
| **Erst posten, dann raten:** das eigene Foto des Tages schaltet die Fotos der Freunde frei | Play |
| Ergebnis mit Bewertung ("Very close"), grossem Platz ("2nd of 5") und Punktebalken | Result |
| Live-Rangliste (Realtime), Day streak, Medaillen | Result, Profile |
| Zähler für offene Freundschaftsanfragen | Tabs, Play, Profile |
| Haptisches Feedback beim Absenden | Guess |
| Tägliche Erinnerung um 18 Uhr, nur wenn man noch nicht gepostet hat | Settings |

---

## ISO 9241-112: Informationsdarstellung

| Grundsatz | Umsetzung |
|---|---|
| **Entdeckbarkeit** | Eine Hauptaktion pro Bildschirm in der Akzentfarbe; Nebenaktionen in Grau |
| **Ablenkungsfreiheit** | Ein Foto pro Bildschirm, keine Rahmen und Schatten, keine Werbung |
| **Unterscheidbarkeit** | Eigene Zeile in der Rangliste hervorgehoben ("You"), offene Fotos mit Marke "Live" |
| **Eindeutige Interpretierbarkeit** | Einheiten immer dabei ("1.2 km away", "3,040 of 5,000 points"), Zahlen formatiert |
| **Kompaktheit** | Kennzahlen als eine Zeile im Profil; Distanz unter 1 km in m, darüber in km |
| **Konsistenz** | Ein Design-System (`src/theme/variables.scss`, `src/global.scss`): Farben, Radien, Abstände, Schrift |

---

## ISO 9241-171 / WCAG 2.2: Barrierefreiheit

| Kriterium | Umsetzung |
|---|---|
| Kontrast | Dunkles Design: weisser Text auf Schwarz; Akzentfarbe auf Schwarz rund 16:1, grauer Text rund 8:1 (berechnet). Text auf Fotos liegt auf einem dunklen Verlauf. Helles Design: Text #0a0a0a auf Weiss, grauer Text #65656c rund 5.8:1, Akzenttext #4a6b00 rund 6:1 (berechnet) |
| Touch-Ziele ≥ 44 px | Buttons 46 px, Icon-Buttons 44 px |
| Screenreader | `aria-label` für Icon-Buttons, `aria-hidden` für Deko-Icons, `role="alert"` für Fehler, `aria-live` für Statusänderungen, `aria-pressed` / `aria-expanded` / `aria-selected` |
| Struktur | Überschriften-Hierarchie, Rangliste als `<ol>`, Kennzahlen als `<dl>` |
| Tastatur | Sichtbarer Fokus (`:focus-visible`), echte `<button>`- und `<a>`-Elemente |
| Bewegung | `prefers-reduced-motion` schaltet Animationen ab |
| Sprache | `<html lang="en">` |
| Nicht nur Farbe | Status immer auch als Text ("Live", "Final", "Closed") |

Hell und Dunkel: Die App startet dunkel. In *Settings* lässt sich das helle Design einschalten; die Wahl wird auf dem Gerät gespeichert. Im hellen Design wird Text in der Akzentfarbe dunkler (Olivgrün), weil Limette auf Weiss nicht lesbar wäre.

---

## Test

- Mit echten Klicks in einem frischen Browser durchgespielt (Playwright mit Edge, Handy-Grösse Pixel 7 und Desktop 1366 × 768): Login und Registrieren, Play gesperrt und freigeschaltet, Post mit Dateiauswahl und Standortwahl auf der Karte, Guess, Result, Profile und Friends. Dazu der Dark-Mode-Schalter (bleibt nach Neuladen erhalten) und der Offline-Hinweis. Keine Fehler in der Konsole.
- Noch offen: Kamera, GPS und Erinnerungen in der Android-App.
- Datenbank-Regeln automatisiert getestet (PGlite), inklusive der Regel "erst posten, dann raten", und gegen das echte Supabase-Projekt.
- `npm run build` und `ng lint` ohne Fehler.
