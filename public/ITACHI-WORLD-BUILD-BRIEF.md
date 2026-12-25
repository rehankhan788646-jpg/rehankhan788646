# ITACHI WORLD — Complete Source Code & APK Handoff Spec

Is package (`ITACHI-WORLD-FULL-SOURCE-CODE.zip`) me **ITACHI WORLD** ka poora exact source code aur ready-to-build **Android Studio WebView project** (`android-app/`) shamil hai.

## App Details
- **App Name:** ITACHI WORLD
- **Package ID:** `com.itachiworld.app`
- **Final APK Name:** `MyApplication.apk`
- **Live Server URL:** `https://ais-pre-zb4z2zwor5dg4m6vavw3qw-1030838681567.asia-northeast1.run.app`
- **Stack:** React + TypeScript + Vite + Tailwind CSS v4 + Express (`server.ts`) + WebSocket (`ws`) + Firebase Auth & Firestore

## What Is Included
- `src/` — Complete frontend (Games, Live Voice Rooms, Chats, Discover, Me, Shop, Wedding Rings & Tokens, Inventory, Official Account Panel, Profile DP upload, Gift Picker, Auth Gate)
- `server.ts` — Full Express + WebSocket realtime server (rooms, seats, lock/mute/invite seat management, PK, music, red packets, permanent Advance Rooms, APK/project download APIs)
- `public/` — App icons (`icon.svg`, `pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`)
- `firestore.rules`, `firebase-applet-config.json`, `firebase-blueprint.json` — Firebase setup & security rules
- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.env.example`
- `android-app/` — Complete Android Studio Kotlin WebView project configured with:
  - App name `ITACHI WORLD` & real launcher icons
  - Internet, Microphone (`RECORD_AUDIO`), Gallery/Image upload (`READ_MEDIA_IMAGES`), Wake Lock & Notifications permissions
  - WebView support for Google/Facebook Firebase OAuth popups, cookies, offline retry screen, hardware back button, and live voice room mic bridging
  - Gradle output filename strictly set to **`MyApplication.apk`**
  - 1-click scripts: `build-apk.bat` (Windows), `build-apk.sh` (Mac/Linux), and `.github/workflows/build-apk.yml` (Free GitHub Actions cloud APK build)

## Core Features (Exact Same-to-Same)
1. **Authentication:** Google, Facebook (with setup guide), Email/Password login via Firebase Auth.
2. **Voice Rooms:**
   - 10-seat stage (normal/games/auction/video modes), fixed Owner seat #1 & Admin partner seat #2, pulse connectors & bond cards (`Apprentice LV1` / `CP` / `Bro`).
   - Owner/Admin empty-seat management sheet: **Close/Open seat**, **Mute/Unmute**, **Invite**, **Take seat**, **Cancel**.
   - In-app **Invite Friends** sheet sending live DM Voice Room invites (no forced link copy).
   - Room ID / UID search pill (`I...`, UID, owner name, title) with live suggestions & instant open.
   - Permanent 1,000 Gold Advance Rooms persisted on server (`data/permanent_rooms.json`).
   - Clean outside directory cards (`Open` / `Offline`), full in-room closed overlay with recommended rooms.
3. **Gifts & Tier-Scaled Gold Returns:**
   - No free gifts.
   - Gifts `<= 99` Gold give **Charm only** (0 Gold return).
   - Gifts `> 99` Gold return **scaled Gold based on gift price tier** (`100–299`: +5–30, `300–999`: +15–90, `1,000–2,999`: +50–300, `3,000–7,999`: +150–850, `8,000+` / `9,000`: +5%–18% + rare ~35% jackpot).
4. **Shop, Inventory & Profile:**
   - WePlay-style Shop (29 Wedding Rings + Tokens) & My Inventory with Equip toggle showing equipped ring beside player name in Voice Rooms.
   - Instant Profile **DP Change / Remove** from phone gallery (Me page camera button + Customize Profile).
5. **Social Games & Chats:** 8 party games (including Who's the Spy), real-time DM chats, Official Account (`🥷💠🌀SAANU🪽`), Guard Ranking, Intimate Space, Visitors, VIP Center.

## How to Run the Web App Locally
```bash
npm install
npm run dev
# Production build:
npm run build
NODE_ENV=production node server.ts
```

## How to Build `MyApplication.apk`
### Option A: Android Studio (Recommended)
1. Extract `android-app/` folder.
2. Open it in **Android Studio** and wait for Gradle Sync.
3. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. Output APK: `android-app/app/build/outputs/apk/debug/MyApplication.apk`.

### Option B: One-Click Script
- Windows: run `android-app/build-apk.bat`
- Mac/Linux: run `./android-app/build-apk.sh`

### Option C: Free Cloud Build (No PC / Android Studio)
- Upload `android-app/` to a GitHub repository and run **Actions → Build ITACHI WORLD APK → Run workflow**.
- Download **`MyApplication.apk`** from the completed workflow artifacts.
