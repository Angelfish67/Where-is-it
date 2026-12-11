# Daily Spot

Ein Foto pro Tag. Die Freunde raten auf einer Karte, wo es aufgenommen wurde. Jedes Foto hat seine eigene Rangliste.
Projekt im Modul 335 (Mobile-Applikation realisieren) von Samira Tesan, Klasse 24-28E.

**Technik:** Ionic 9 · Angular 22 (Standalone, Signals) · Capacitor 9 · Supabase (Auth, Postgres, RLS, Storage, Realtime) · Leaflet/OpenStreetMap

Läuft im Browser, als installierbare **PWA** und als **Android-App**.

## Inhalt
- [Voraussetzungen](#voraussetzungen)
- [Schnellstart](#schnellstart)
- [Supabase einrichten](#supabase-einrichten)
- [Alle Befehle](#alle-befehle)
- [Als PWA starten](#als-pwa-starten)
- [Android-App starten und APK bauen](#android-app-starten-und-apk-bauen)
- [Tests](#tests)
- [Häufige Probleme](#häufige-probleme)
- [So funktioniert die App](#so-funktioniert-die-app)
- [Geräteschnittstellen](#geräteschnittstellen)
- [Datenmodell](#datenmodell)
- [Sicherheit (RLS)](#sicherheit-rls)
- [Projektstruktur](#projektstruktur)
- [Abgabe (Modul 335)](#abgabe-modul-335)

---

## Voraussetzungen

| Was | Wofür | Hinweis |
|---|---|---|
| **Node.js** 22.22.3+, 24.15+ oder 26+ (inkl. npm) | alles | `node --version` prüfen. Angular 22 läuft nicht mit älteren Versionen |
| **Git** | Projekt klonen | |
| **Supabase-Projekt** (URL und Publishable Key) | Login und Daten | siehe [Supabase einrichten](#supabase-einrichten) |
| **Chrome oder Edge** | App im Browser, End-to-End-Tests | Kamera und Standort brauchen `localhost` oder HTTPS |
| **Android Studio** (bringt JDK und Android SDK mit) | nur für die Android-App | Android 8.0 (API 26) oder neuer, kompiliert mit API 37 |

Ionic CLI und Capacitor CLI muss man nicht global installieren, sie kommen mit `npm install` und laufen über `npx`.

## Schnellstart

```powershell
git clone https://github.com/Angelfish67/Where-is-it.git
cd Where-is-it
npm install
Copy-Item .env.example .env
```

In `.env` die Supabase-URL und den Key eintragen (siehe nächster Abschnitt), dann:

```powershell
npm start
```

http://localhost:4200 öffnen. Für die Handy-Ansicht in den Entwicklertools (F12) die Geräte-Ansicht einschalten.

Zum Ausprobieren zwei Konten registrieren (z. B. in einem zweiten Browser oder einem privaten Fenster) und sich gegenseitig als Freunde hinzufügen.
Jedes Konto postet ein Foto, danach kann man das Foto des anderen raten.

> Auf macOS oder Linux statt `Copy-Item` den Befehl `cp .env.example .env` verwenden.

## Supabase einrichten

Die App braucht eine Supabase-Datenbank. Es gibt zwei Wege:

### A) Bestehendes Projekt verwenden (Lehrperson)
Die Lehrperson ist als **Developer** in das Supabase-Projekt eingeladen.
Unter **Project Settings → API** die **Project URL** und den **Publishable (anon) Key** kopieren und in `.env` eintragen.
Die Datenbank ist schon fertig eingerichtet.

### B) Eigenes Projekt anlegen
1. Auf [supabase.com](https://supabase.com) ein neues Projekt anlegen.
2. Den **SQL Editor** öffnen, den ganzen Inhalt von [`supabase/schema.sql`](supabase/schema.sql) einfügen und **Run** klicken.
   Das legt Tabellen, RLS-Regeln, Funktionen, Speicher-Buckets und Realtime an. Das Skript kann mehrmals ausgeführt werden.
3. Unter **Authentication → Sign In / Providers → Email** die Option **„Confirm email“ ausschalten**, damit man sich ohne Bestätigungsmail registrieren kann.
4. Unter **Project Settings → API** die **Project URL** und den **Publishable (anon) Key** kopieren und in `.env` eintragen.

### Die Datei `.env`
```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=sb_publishable_...
```
Die Datei steht in `.gitignore` und wird nie committet.
Bei `npm start` und `npm run build` schreibt `scripts/set-env.mjs` die Werte automatisch nach `src/environments/supabase.config.ts`.
Fehlt die Datei, zeigt die Login-Seite den Hinweis *„The app is not connected to Supabase yet“*.
Nach einer Änderung an `.env` die App neu starten.

## Alle Befehle

| Befehl | Was er macht |
|---|---|
| `npm install` | Abhängigkeiten installieren (einmal nach dem Klonen) |
| `npm start` | Entwicklungsserver auf http://localhost:4200, lädt bei Änderungen neu |
| `npm run build` | Produktions-Build nach `www/` |
| `npm test` | alle Tests: Unit, Datenbank und End-to-End |
| `npm run test:unit` | Unit-Tests (Vitest) |
| `npm run test:db` | Datenbank-Tests (PGlite) |
| `npm run test:e2e` | End-to-End-Tests (Playwright), startet den Server selbst |
| `npm run lint` | ESLint, TypeScript-Prüfung der Tests und Prettier |
| `npm run lint:fix` | Lint- und Formatierungsfehler automatisch beheben |
| `npx cap sync android` | Build ins Android-Projekt kopieren |
| `npx cap open android` | Android-Projekt in Android Studio öffnen |

## Als PWA starten
```powershell
npm run build
npx http-server www -p 8080
```
http://localhost:8080 öffnen und die App über das Browser-Menü installieren (*App installieren*).
Der Service Worker ist nur im Produktions-Build im Browser aktiv.
In der Android-App ist er ausgeschaltet: Die Dateien liegen dort schon auf dem Handy, und eine zwischengespeicherte Kopie würde nach einem Update weiter die alte Version zeigen.

## Android-App starten und APK bauen
```powershell
npm run build
npx cap sync android
npx cap open android
```
In Android Studio einen Emulator oder ein angeschlossenes Handy wählen und ▶ drücken.

Die **APK** erstellt man in Android Studio mit *Build → Build App Bundle(s) / APK(s) → Build APK(s)* oder auf der Kommandozeile:
```powershell
cd android
.\gradlew.bat assembleDebug
```
Die APK liegt danach unter `android/app/build/outputs/apk/debug/app-debug.apk`.
Installieren auf einem Handy mit USB-Debugging: `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`.

> **Tipps zum Emulator**
> - Standort: Der Emulator hat einen festen Standort (Mountain View, Kalifornien). Ändern unter *⋯ (Extended Controls) → Location* oder den Ort über die Adresssuche wählen.
> - Kamera: Standardmässig zeigt der Emulator eine virtuelle Szene. Für die Laptop-Webcam im Device Manager *Front/Back camera* auf *Webcam0* stellen.
> - Schütteln: *⋯ → Virtual sensors → Device Pose → Move* und das Handy schnell hin und her ziehen, oder
>   `adb emu sensor set acceleration 25:8:9.8` ein paarmal mit verschiedenen Werten ausführen.
> - Benachrichtigungen: Beim ersten Einschalten der Erinnerung in Settings fragt Android nach der Erlaubnis.

### App-Icon und Splashscreen
Die Grafiken liegen in `assets/` (Icon und Splashscreen als PNG). Nach einer Änderung alle Grössen neu erzeugen:
```powershell
npx capacitor-assets generate --android --pwa --pwaManifestPath public/manifest.webmanifest
```
Danach die erzeugten `icons/*.webp` nach `public/icons/` verschieben und die Pfade im Manifest auf `icons/…` anpassen.

## So funktioniert die App

| Ansicht | Was sie macht |
|---|---|
| **Play** | Die Fotos der Freunde, eines pro Bildschirm (nach oben wischen für das nächste). Gesperrt, bis man heute selbst ein Foto gepostet hat |
| **+ (Post)** | Ein Foto pro Tag. Die Lösung ist der aktuelle Standort (GPS) oder ein Ort, den man auf der Karte wählt |
| **Guess** | Auf die Karte tippen, wo das Foto aufgenommen wurde. Ein Tipp pro Foto |
| **Result** | Lösung, alle Tipps auf der Karte, eigener Platz und Punkte, Rangliste live |
| **Profile** | Profilbild (antippen zum Ändern), Statistik, Freundescode, Reihe mit allen Freunden (Profilbild und Name, «See all» öffnet Friends), Raster der eigenen Fotos, Menü mit Settings, Hilfe und Abmelden |
| **Friends** | Geöffnet aus Play oder Profile: Liste aller Freunde, per Benutzername oder Code hinzufügen, Anfragen annehmen, Freunde entfernen |
| **Discover** | Geöffnet über das Noten-Icon in Play oder durch Schütteln auf Play / Profile: schlägt einen Artist vor. Ein einmaliger Hinweis in Play erklärt das Schütteln |
| **Settings** | Geöffnet aus dem Profilmenü: Dark-Mode an/aus, Schütteln an/aus, tägliche Erinnerung, Verbindungsstatus |

## Geräteschnittstellen

| Schnittstelle | Plugin | Wofür |
|---|---|---|
| Kamera | `@capacitor/camera` | Tagesfoto und Profilbild aufnehmen oder auswählen |
| Standort | `@capacitor/geolocation` | Ort des Fotos (die Lösung); Ratekarte auf den eigenen Standort zentrieren |
| Bewegungssensor | `@capacitor/motion` | Handy schütteln, um Discover zu öffnen / einen neuen Vorschlag zu bekommen |
| Benachrichtigungen | `@capacitor/local-notifications` | Tägliche Erinnerung um 18 Uhr, falls man noch nicht gepostet hat |
| Netzwerk | `@capacitor/network` | Offline-Hinweis, Verbindungsart in Settings |
| Vibration | `@capacitor/haptics` | Vibration beim Absenden eines Tipps und beim Schütteln |
| Lokale Speicherung | `@capacitor/preferences` | Dark-Mode, Schütteln und Erinnerung bleiben nach einem Neustart erhalten |

Ausserdem: Teilen, Splashscreen, Statusleiste.

**Adresssuche:** Beide Karten haben ein Suchfeld. Es nutzt [Photon](https://photon.komoot.io), einen kostenlosen Geocoder
auf Basis von OpenStreetMap-Daten (ohne API-Key). Treffer nahe der Kartenmitte kommen zuerst.

**Die Tagesregel:** Raten kann man erst, wenn man am selben Tag selbst ein Foto gepostet hat. Der Server prüft das in `submit_guess()`.

**Punkte:** `5000 × e^(−Distanz in km / 2)`: 0 m = 5'000, 500 m ≈ 3'900, 2 km ≈ 1'840, 10 km ≈ 34. Ab 100 km gibt es 0.

**Discover:** Der vorgeschlagene Artist ist fest in der App hinterlegt (`SUGGESTED_ARTIST` in `pages/discover/discover.page.ts`), nicht in der Datenbank.

## Datenmodell

```
profiles        id, username, friend_code, avatar_path
friendships     requester_id, addressee_id, status (pending/accepted)
spots           creator_id, photo_path, hint, post_date, expires_at   (1 pro Tag)
spot_solutions  spot_id, lat, lng                                     (geheim)
guesses         spot_id, user_id, lat, lng, distance_m, points        (1 pro Foto)
```

### CRUD

| | Wo in der App |
|---|---|
| **Create** | Registrieren (Profil), Foto posten (Spot + Lösung), Tipp abgeben, Freundschaftsanfrage senden, Profilbild hochladen |
| **Read** | Feed, Rangliste, Profilstatistik und Foto-Raster, Freundesliste |
| **Update** | Freundschaftsanfrage annehmen, Profilbild ändern |
| **Delete** | Eigenes Foto löschen (Ansicht Result), Freund entfernen / Anfrage ablehnen, Profilbild entfernen |

## Sicherheit (RLS)
- **Die Lösung liegt in einer eigenen Tabelle** und ist erst nach dem eigenen Tipp lesbar. Sonst könnte man die Koordinaten über die API abfragen.
- **Der Server berechnet Distanz und Punkte** in `submit_guess()`. Niemand kann sich selbst Punkte geben.
- **Fotos werden vor dem Hochladen neu als JPEG gespeichert.** Dabei gehen die EXIF-Daten mit den GPS-Koordinaten verloren.
- Fotos und Spots sehen nur die Person, die gepostet hat, und ihre Freunde (`are_friends()`); der Foto-Bucket ist privat.
- Profilbilder liegen im öffentlichen Bucket `avatars`. Hochladen und löschen kann jede Person nur im eigenen Ordner `<user-id>/`, und `avatar_path` muss in diesen Ordner zeigen.
- Spots und Tipps lassen sich nur über Funktionen anlegen, nicht durch direkte Inserts.
- Raten ist erst möglich, nachdem man am selben Tag ein eigenes Foto gepostet hat (Prüfung auf dem Server).

## Projektstruktur
```
src/app/
  core/         Supabase-Client, Modelle, Formatierung, Fehlerbehandlung
  services/     Auth (inkl. Profilbild), Spot, Friend, Photo, Geocode, Settings (Theme),
                Reminder (Benachrichtigungen), Network, Shake (Bewegungssensor), Guards
  components/   avatar, map-picker, result-map, empty-state, how-it-works
  pages/        login, feed, post, guess, result, profile, friends, discover, settings
  tabs/         Tab-Navigation
src/theme/      Design-Tokens (helle und dunkle Farbpalette)
public/         PWA-Manifest und Icons
assets/         Ausgangsgrafiken für App-Icon und Splashscreen
supabase/schema.sql   vollständiges Datenbankschema
supabase/tests/       Datenbank-Tests (PGlite)
e2e/                  End-to-End-Tests (Playwright)
scripts/              Einrichtung der Umgebung und Abgabe-Skript
docs/                 Projektdokumentation (Word)
```

## Tests
```powershell
npm test
```
- **Unit-Tests** (`npm run test:unit`, Vitest): Formatierung (Distanz, Punkte, Countdown, Datum in Zürich), Fehlermeldungen, Fehler-Toast, Adresssuche, Freundesliste und Freundschaftsanfragen, Einstellungen (Theme, Schütteln, Erinnerung), Route-Guards und Profilbild.
- **Datenbank-Tests** (`npm run test:db`, `supabase/tests/`): Führen `supabase/schema.sql` in PGlite (Postgres in Node) aus, ohne echtes Supabase. Geprüft werden Freundschaften, Tagesregel (ein Foto pro Tag, erst posten, dann raten), Zeilenrechte (Lösung geheim bis zum eigenen Tipp, nur Freunde sehen Fotos), Punkte und Rangliste, Statistik, Speicher-Ordner und Profilbilder.
- **End-to-End-Tests** (`npm run test:e2e`, Playwright): Login-Pflicht für alle Seiten, Prüfung der Felder bei Login und Registrierung, Passwort anzeigen, PWA-Manifest und Bilder.
  Beim ersten Mal den Browser installieren: `npx playwright install chromium`. Alternativ in `playwright.config.ts` bei `use` den Eintrag `channel: 'msedge'` ergänzen, dann wird das installierte Edge verwendet.

Unit- und Datenbank-Tests brauchen keine `.env` und keine Internetverbindung.

## Häufige Probleme

| Problem | Lösung |
|---|---|
| Login-Seite zeigt *„The app is not connected to Supabase yet“* | `.env` fehlt oder ist leer. Anlegen wie oben beschrieben und `npm start` neu starten |
| `npm install` oder `ng` meldet eine falsche Node-Version | Node.js auf 22.22.3+, 24.15+ oder 26+ aktualisieren |
| Registrieren klappt, Anmelden nicht (*Email not confirmed*) | In Supabase *Confirm email* ausschalten (siehe oben) oder die Bestätigungsmail öffnen |
| Port 4200 ist besetzt | `npm start -- --port 4300` |
| Kamera oder Standort gehen im Browser nicht | Über `localhost` öffnen (nicht über die IP-Adresse) und die Erlaubnis im Browser geben |
| Play ist gesperrt | Das ist die Tagesregel: zuerst heute selbst ein Foto posten |
| Keine Fotos im Feed | Nur Fotos von Freunden erscheinen. Zuerst unter Friends jemanden hinzufügen |
| `gradlew` findet kein Java | `JAVA_HOME` auf das JDK von Android Studio setzen, z. B. `$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'` |
| Android zeigt noch die alte Version | Nach jeder Änderung `npm run build` und `npx cap sync android` ausführen, dann neu starten |

## Abgabe (Modul 335)
```powershell
powershell -ExecutionPolicy Bypass -File scripts/make-submission.ps1
```
Erstellt `samira-tesan-m335.zip` im Ordner `abgabe` neben dem Projekt: einen frischen Git-Klon (gezippt, mit `.git`,
ohne `node_modules`), die APK und die Dokumentation (`docs/dokumentation_app.pdf`, falls vorhanden, sonst die Word-Datei).
Mit `-BuildApk` wird die APK vorher gebaut. In die ZIP kommen nur committete Änderungen.
