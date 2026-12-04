# Where's That?

One photo a day. Your friends guess on a map where it was taken. Every photo has its own ranking.

**Stack:** Ionic 9 · Angular 22 (standalone, signals) · Capacitor 9 · Supabase (Auth, Postgres, RLS, Storage, Realtime) · Leaflet/OpenStreetMap

Runs as a **PWA** (manifest + service worker) and as an **Android app**.

Project documentation for the submission (German): [docs/dokumentation.md](docs/dokumentation.md)

Usability follows ISO 9241-110/-112/-171. See [docs/usability-iso9241.md](docs/usability-iso9241.md).

---

## Setup

### 1. Supabase project
1. Create a new project on [supabase.com](https://supabase.com).
2. Open the **SQL Editor**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   This creates the tables, RLS policies, functions, the storage bucket and realtime. The script can be run more than once.
3. For development, turn **off "Confirm email"** under **Authentication → Sign In / Providers → Email** so you can sign up without a confirmation email.
4. Copy the **Project URL** and the **publishable (anon) key** from **Project Settings → API**.
5. Invite the instructor: **Project Settings → Team → Invite** with the role **Developer**.

### 2. Credentials
```powershell
Copy-Item .env.example .env
```
Enter the URL and key in `.env`. The file is in `.gitignore` and never committed.
On start, `scripts/set-env.mjs` writes the values to `src/environments/supabase.config.ts` automatically.

### 3. Run
Requires Node.js 22 or newer.
```powershell
npm install
npm start
```
Open http://localhost:4200.
To test, register two accounts (e.g. in a second browser or a private window) and add each other as friends.

### 4. PWA
```powershell
npm run build
npx http-server www -p 8080
```
The service worker is only active in the production build. Open http://localhost:8080 and install the app from the browser menu.

### 5. Android
Requires Android Studio (JDK and Android SDK).
```powershell
npm run build
npx cap sync android
npx cap open android
```
In Android Studio, pick the emulator and press ▶. Build the **.apk** with *Build → Build App Bundle(s) / APK(s) → Build APK(s)*,
or on the command line:
```powershell
cd android
.\gradlew.bat assembleDebug
```
The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

> The emulator has a fixed location (Mountain View, California). Change it under *⋯ (Extended Controls) → Location*,
> or pick the place with the address search.

### App icon and splash screen
The artwork is in `assets/` (icon and splash as PNG). After changing it, regenerate all sizes:
```powershell
npx capacitor-assets generate --android --pwa --pwaManifestPath public/manifest.webmanifest
```
Then move the generated `icons/*.webp` into `public/icons/` and fix the paths in the manifest to `icons/…`.

---

## How it works

| Tab | What it does |
|---|---|
| **Play** | Your friends' photos, one per screen (swipe up for the next). Locked until you have posted your own photo today |
| **+ (Post)** | One photo per day. The answer is your current location (GPS) or a place you pick on the map |
| **Profile** | Your stats and a grid of your photos (tap one for its ranking), friend code, menu with settings, help and log out |
| **Friends** | Opened from Play or Profile: add by username or code, accept requests, remove friends |
| **Settings** | Opened from the Profile menu: dark mode on/off, daily reminder, connection status |

## Device features

| Feature | Plugin | Used for |
|---|---|---|
| Camera | `@capacitor/camera` | Take or choose the daily photo |
| Geolocation | `@capacitor/geolocation` | The photo's location (the answer); centring the guess map |
| Notifications | `@capacitor/local-notifications` | Daily reminder at 6 pm if you haven't posted yet |
| Network | `@capacitor/network` | Offline banner, connection type in Settings |
| Local storage | `@capacitor/preferences` | Dark mode and reminder setting survive restarts |

Also: haptics, share, splash screen, status bar.

**Address search:** both maps have a search field. It uses [Photon](https://photon.komoot.io), a free geocoder
built on OpenStreetMap data (no API key). Results near the map centre come first.

**The daily rule:** you can only guess after you have posted your own photo that day. The server enforces this in `submit_guess()`.

**Points:** `5000 × e^(−distance in km / 2)`: 0 m = 5,000, 500 m ≈ 3,900, 2 km ≈ 1,840, 10 km ≈ 34. From 100 km on it is 0.

## Data model

```
profiles        id, username, friend_code
friendships     requester_id, addressee_id, status (pending/accepted)
spots           creator_id, photo_path, hint, post_date, expires_at   (1 per day)
spot_solutions  spot_id, lat, lng                                     (secret)
guesses         spot_id, user_id, lat, lng, distance_m, points        (1 per photo)
```

## Security (RLS)
- **The solution lives in its own table** and is readable only after your own guess. Otherwise the coordinates could be queried through the API.
- **The server calculates distance and points** in `submit_guess()`. No one can give themselves points.
- **Photos are re-encoded as JPEG before upload.** This strips the EXIF data with the GPS coordinates.
- Photos and spots are visible only to the creator and their friends (`are_friends()`); the storage bucket is private.
- Spots and guesses can only be created through functions, not by direct inserts.
- Guessing is only possible after posting your own photo that day (checked on the server).

## Project structure
```
src/app/
  core/         Supabase client, models, formatting
  services/     Auth, Spot, Friend, Photo, Settings (theme), Reminder (notifications), Network, guards
  components/   map-picker, result-map, empty-state, how-it-works
  pages/        login, feed, post, profile, friends, settings, guess, result
  tabs/         tab navigation
src/theme/      design tokens (light and dark palette)
public/         PWA manifest and icons
assets/         source artwork for app icon and splash screen
supabase/schema.sql   complete database schema
docs/                 usability documentation (ISO 9241)
```

## Submission (module 335)
```powershell
powershell -ExecutionPolicy Bypass -File scripts/make-submission.ps1
```
Builds `samira-tesan-m335.zip` in the folder `abgabe` next to the project: a fresh git clone (zipped, with `.git`,
without `node_modules`), the APK and the documentation (`docs/dokumentation.pdf` if it exists, otherwise the Markdown file).
Add `-BuildApk` to build the APK first. Only committed changes end up in the ZIP.
