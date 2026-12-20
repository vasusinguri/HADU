# Privacy Policy — HADU

**Effective Date:** December 20, 2026  
**Publisher:** Vasu Singuri  
**Application:** HADU — Universal Offline E-Book Reader  
**Source Repository:** https://github.com/vasusinguri/HADU

## 1. Local-First Data Storage

HADU is designed as an offline desktop e-book reader. All files and reading data stay directly on your own Windows device:

- Imported e-books (`PDF`, `EPUB`, `TXT`, `Markdown`, and `CBZ` files), library metadata, reading progress, per-book zoom scale, bookmarks, highlights, notes, and theme preferences are saved locally in your Windows application data directory (`app.getPath('userData')/library`).
- HADU does **not** include user accounts, advertising SDKs, analytics trackers, crash telemetry uploads, or remote cloud sync servers.
- We do **not** collect, read, sell, or transmit your personal information, books, or reading habits.

## 2. Optional Network & System Features

- **Typography Assets (When Online):** When an active internet connection is present, the app requests open-source UI font files (`Inter`, `Merriweather`, and `JetBrains Mono`) from Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`), subject to Google’s privacy policy (https://policies.google.com/privacy). When offline, cached or local system fallback fonts are used automatically.
- **Read Aloud Narration (TTS):** Optional text-to-speech playback uses the host operating system / Windows Chromium `speechSynthesis` APIs configured on your device.
- **External Links:** Opening external links (such as repository documentation) opens your default web browser only when clicked.

## 3. Data Deletion & Uninstallation

- Removing a book inside HADU deletes its stored file and reading records from your local library folder.
- Uninstalling HADU via Windows removes the packaged application; Windows Store MSIX/AppX isolated app data can also be cleared via Windows **Settings -> Apps -> Installed apps -> HADU -> Reset / Uninstall**.

## 4. Contact

For questions or privacy requests regarding HADU, please open an issue at https://github.com/vasusinguri/HADU/issues or contact `vasusinguri880@outlook.com`.
