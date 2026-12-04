# Where's That?

|  |  |
|---|---|
| **Modul** | M335 – Mobile-Applikation mit dem Ionic-Framework (Angular) realisieren |
| **Projekttitel** | Where's That? – Geo-Raten mit Freunden |
| **Datum** | 4. Dezember 2026 |
| **Name** | Samira Tesan |

---

## 1. Projektbeschreibung

**Where's That?** ist eine Foto-App für Freundesgruppen. Jeden Tag postet jede Person **ein Foto**. Der Ort,
an dem das Foto aufgenommen wurde, ist die geheime Lösung. Die Freunde haben **24 Stunden** Zeit, auf einer Karte zu
tippen, wo das Foto entstanden ist. Je näher der Tipp, desto mehr Punkte (maximal 5'000). Jedes Foto hat seine eigene
**Rangliste** mit allen, die darauf getippt haben.

Damit alle mitmachen, gilt: **Man kann erst raten, wenn man selbst das Foto des Tages gepostet hat.**

Die App ist mit Ionic 9, Angular 22 und Capacitor 9 umgesetzt und läuft als **PWA** im Browser und als
**Android-App**. Die Daten liegen in **Supabase**. Die App nutzt die Kamera, die Standortbestimmung, den
Verbindungsstatus, Benachrichtigungen und die lokale Datenspeicherung des Geräts. Sie hat ein eigenes Design mit
App-Name, Icon und Splashscreen und einen Dark-Mode, den man in den Einstellungen ein- und ausschaltet.

---

## 2. Sensitive Informationen

### API-Keys und Secrets

| Wert | Wo | Im Git-Repository? |
|---|---|---|
| Supabase Project URL | `.env` (`SUPABASE_URL`) | Nein, `.env` ist in `.gitignore` |
| Supabase Publishable (anon) Key | `.env` (`SUPABASE_ANON_KEY`) | Nein |
| Generierte Konfiguration | `src/environments/supabase.config.ts` (wird beim Start aus `.env` erzeugt) | Nein, ebenfalls in `.gitignore` |
| Datenbank-Passwort, `service_role`-Key | nur im Supabase-Dashboard | Nein, die App braucht sie nicht |

- Im Repository liegt nur `.env.example` mit leeren Platzhaltern.
- Der Publishable Key ist dafür gedacht, in der App zu stehen. Geschützt werden die Daten durch **Row Level Security**:
  Jede Tabelle hat Regeln, wer was lesen und schreiben darf.

**Für die Lehrperson:** Damit die App läuft, im Projektordner die Datei `.env` anlegen (Vorlage `.env.example`)
und diese Werte eintragen. Sie stehen nur hier in der Dokumentation, nicht im Code.

| Variable | Wert |
|---|---|
| SUPABASE_URL | `https://hebrbkisgvmsozwimbas.supabase.co` |
| SUPABASE_ANON_KEY | `sb_publishable_m7fTMHPk3Mq8Dc-VTxwy9w_ZPgtZDQX` |

### Login-Daten

Zwei Test-Konten, die bereits miteinander befreundet sind. Anmelden mit E-Mail und Passwort.

| Benutzername | E-Mail | Passwort |
|---|---|---|
| demo_lea | demo.lea@example.com | `Lea-p64emc24!` |
| demo_noah | demo.noah@example.com | `Noah-5n9786qj!` |

So lässt sich das Spiel durchspielen: Mit **demo_lea** ein Foto posten. Dann mit **demo_noah**
anmelden, ebenfalls ein Foto posten (das schaltet das Raten frei) und das Foto von demo_lea raten.
Danach zeigt *Result* die Lösung und die Rangliste. Eigene Konten lassen sich ohne E-Mail-Bestätigung registrieren.

---

## 3. User Stories

| Nr. | Als … | möchte ich … | damit … | Akzeptanzkriterien |
|---|---|---|---|---|
| US1 | neue Benutzerin | mich mit Benutzername, E-Mail und Passwort registrieren | meine Freunde mich finden | Benutzername 3–20 Zeichen (a–z, 0–9, _ .), wird beim Verlassen des Felds auf Verfügbarkeit geprüft; Fehlermeldungen direkt am Feld |
| US2 | Benutzer | Freunde per Benutzername oder Freundescode hinzufügen | wir gegenseitig unsere Fotos sehen | Anfrage erscheint beim anderen unter *Requests* mit Zähler; nach *Accept* sind beide befreundet; Freund entfernen mit Bestätigung |
| US3 | Benutzerin | einmal pro Tag ein Foto aufnehmen und den Ort per GPS oder auf der Karte festlegen | meine Freunde raten können, wo ich war | Kamera oder Galerie; Standort automatisch, per Adresssuche oder auf der Karte; ohne Foto oder Ort ist *Post photo* deaktiviert und sagt warum; ein zweites Foto am selben Tag ist nicht möglich |
| US4 | Benutzer | die Fotos meiner Freunde erst nach meinem eigenen Foto sehen | alle jeden Tag mitmachen | Fotos sind unscharf mit „Post yours to play“; nach dem Posten sind sie freigeschaltet; der Server lehnt Tipps ohne eigenes Foto ab |
| US5 | Benutzerin | auf der Karte tippen, wo ein Foto aufgenommen wurde | ich Punkte sammle | Pin setzen, verschieben und löschen; Bestätigung vor dem Absenden; nur ein Tipp pro Foto; nur 24 Stunden lang möglich |
| US6 | Benutzer | nach meinem Tipp die Lösung und meinen Platz sehen | ich weiss, wie gut ich war | Karte mit Lösung, meinem Tipp und allen anderen Tipps; Platz, Distanz und Punkte; Rangliste aktualisiert sich live |
| US7 | Benutzerin | zwischen hellem und dunklem Design wählen | die App angenehm zu lesen ist | Schalter in *Settings*; Wechsel sofort; Wahl bleibt nach Neustart erhalten |
| US8 | Benutzer | täglich erinnert werden, falls ich noch nicht gepostet habe | ich keinen Tag verpasse | Erinnerung in *Settings* ein- und ausschaltbar; um 18 Uhr; entfällt, wenn ich heute schon gepostet habe |
| US9 | Benutzerin | sehen, wenn ich offline bin | ich verstehe, warum nichts lädt | Hinweis oben im Bild, sobald die Verbindung fehlt; verschwindet automatisch wieder |

---

## 4. Storyboard

![Storyboard: Skizze aller Ansichten mit Übergängen](storyboard.png)

Die Nummern folgen dem Ablauf beim ersten Spielen. Die Pfeile zeigen, welcher Button oder welches Antippen zur
nächsten Ansicht führt.

### Mockups und UI-Elemente

| Mockup | Ansicht und UI-Elemente | Mockup | Ansicht und UI-Elemente |
|---|---|---|---|
| ![1 Login](mockups/01-login.png) | **1 · Login**<br>Wortmarke, Eingabefelder Benutzername, E-Mail und Passwort (mit Anzeigen-Knopf), Button *Create account* bzw. *Log in*, Link zum Wechseln. Fehler erscheinen direkt unter dem Feld. | ![2 Play gesperrt](mockups/02-play-gesperrt.png) | **2 · Play (gesperrt)**<br>Umschalter *To guess* / *Finished*, Freunde-Icon, Schloss mit „Post yours to play“, Button *Post today's photo*, Tab-Leiste *Play* / *+* / *Profile*. |
| ![3 Post](mockups/03-post.png) | **3 · Post**<br>Fotofeld *Add today's photo*, Auswahl *Current location* / *Choose on map*, Statuszeile zum Standort mit *Change*, Hinweisfeld, Button *Post photo*. | ![4 Karte wählen](mockups/04-karte-waehlen.png) | **4 · Karte wählen (Dialog)**<br>*Cancel*, Titel, *Done*, Suchfeld *Search an address or place* mit Trefferliste, Karte mit Pin, Zoom, Standort-Knopf. |
| ![5 Play](mockups/05-play.png) | **5 · Play (offen)**<br>Foto bildschirmfüllend, Umschalter *To guess* / *Finished*, Name, Hinweis, Restzeit, Button *Guess where this is*, Seitenpunkte. Nach oben wischen für das nächste Foto. | ![6 Guess](mockups/06-guess.png) | **6 · Guess**<br>*Back*, Restzeit, Foto mit Zoom, Adresssuche, Karte mit Pin, Zoom und Standort-Knopf, Buttons *Clear* und *Submit guess*, Hinweis „You only get one guess“. |
| ![7 Result](mockups/07-result.png) | **7 · Result**<br>Karte mit Lösung, eigenem Tipp und anderen Tipps, Legende, Platz („1st of 5“), Distanz, Punkte, Fortschrittsbalken, Rangliste (live), Link *How points work*. | ![8 Profile](mockups/08-profile.png) | **8 · Profile**<br>Avatar, Zahlen (Fotos, Freunde, Siege), Freundescode mit *copy*, Buttons *Invite friends* und *Add friends*, Kennzahlen, Foto-Raster, Menü ⋯ (Settings, Hilfe, Log out). |
| ![9 Friends](mockups/09-friends.png) | **9 · Friends**<br>*Back*, Eingabefeld *Username or code* mit *Add*, Listen *Requests* (annehmen / ablehnen), *Your friends* und *Sent*. | ![10 Settings](mockups/10-settings.png) | **10 · Settings**<br>*Back*, Schalter *Dark mode*, Schalter *Daily reminder* mit Erklärung, *Send a test notification*, Verbindungsstatus. |

---

## 5. Datenbank-Modell

```
auth.users (Supabase)
   │ 1:1
profiles ─────────────┬──────────────────────────┐
   │ 1:n              │ n:m (über friendships)   │ 1:n
spots ──1:1── spot_solutions                    guesses
   │ 1:n                                          ▲
   └──────────────────────────────────────────────┘
```

**profiles** – ein Eintrag pro Konto

| Feld | Typ | Beschreibung |
|---|---|---|
| id | uuid, PK, FK → auth.users | Konto-ID von Supabase Auth |
| username | text, unique | 3–20 Zeichen, a–z, 0–9, _ . |
| friend_code | text, unique | 6 Zeichen, wird automatisch erzeugt |
| created_at | timestamptz | |

**friendships** – Freundschaften und offene Anfragen

| Feld | Typ | Beschreibung |
|---|---|---|
| id | bigint, PK | |
| requester_id | uuid, FK → profiles | wer die Anfrage gesendet hat |
| addressee_id | uuid, FK → profiles | wer sie bekommen hat |
| status | text | `pending` oder `accepted` |
| created_at | timestamptz | |

**spots** – die Fotos

| Feld | Typ | Beschreibung |
|---|---|---|
| id | uuid, PK | |
| creator_id | uuid, FK → profiles | wer gepostet hat |
| photo_path | text | Pfad im privaten Storage-Bucket `spot-photos` |
| hint | text, max. 80 Zeichen | optionaler Hinweis |
| post_date | date | Tag (Zeitzone Europe/Zurich); eindeutig zusammen mit creator_id → 1 Foto pro Tag |
| created_at | timestamptz | |
| expires_at | timestamptz | created_at + 24 Stunden |

**spot_solutions** – die geheime Lösung, getrennt gespeichert

| Feld | Typ | Beschreibung |
|---|---|---|
| spot_id | uuid, PK, FK → spots | |
| lat | double precision | Breitengrad (−90 bis 90) |
| lng | double precision | Längengrad (−180 bis 180) |

**guesses** – die Tipps

| Feld | Typ | Beschreibung |
|---|---|---|
| id | bigint, PK | |
| spot_id | uuid, FK → spots | eindeutig zusammen mit user_id → 1 Tipp pro Foto |
| user_id | uuid, FK → profiles | |
| lat, lng | double precision | getippter Ort |
| distance_m | integer | vom Server berechnet |
| points | integer | vom Server berechnet: 5000 · e^(−km / 2), ab 100 km 0 |
| created_at | timestamptz | |

---

## 6. Selbstdeklaration zur Nutzung von KI

Für dieses Projekt habe ich den KI-Assistenten **Claude** (Anthropic) in der Anwendung *Claude Code* verwendet.

**Wofür die KI eingesetzt wurde**

- Ideenfindung für die App und Ausarbeitung der Spielregeln im Gespräch
- Programmcode: Ein grosser Teil des Codes (Angular-Komponenten, Services, Styles) wurde von der KI geschrieben
  und von mir getestet und angepasst
- Datenbank-Schema mit Row Level Security und Server-Funktionen (`supabase/schema.sql`)
- Design und Überarbeitung der Oberfläche nach meinen Vorgaben (z. B. „wie Instagram/TikTok“, Englisch, ISO 9241)
- Automatisierte Tests, App-Icon, Splashscreen, Storyboard-Skizze und Entwürfe für README und diese Dokumentation

**Eigenleistung**

- App-Idee ausgewählt und die Modul-Anforderungen vorgegeben
- Änderungswünsche formuliert, z. B. Raten erst nach dem eigenen Foto, Standort von Hand auf der Karte wählen,
  Adresssuche, Design im Stil von Instagram/TikTok
- Supabase-Projekt im eigenen Konto bereitgestellt
- App im Browser und im Android-Emulator getestet und Fehler gemeldet, z. B. „Create account“ ohne Rückmeldung
  und die Fehlermeldung „value out of range“ beim Raten
- Umsetzung mit den Anforderungen der Projektarbeit verglichen

**Kontrolle:** Ich habe den Code gelesen, die App getestet und kann die wichtigsten Teile erklären.
