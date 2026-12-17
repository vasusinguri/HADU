# HADU — Universal Offline E-Book Reader

A modern, privacy-first **Windows Desktop & Web E-Book Reader** for **PDF, EPUB, TXT, Markdown, and CBZ** formats. Designed with a *Vellum & Smoked Ink* aesthetic, frosted acrylic surfaces, and 100% local offline storage—every book, bookmark, highlight, reading progress, and per-book zoom scale stays on your own device.

---

## Features

### Multi-Format Reading Engine
- **PDF (`.pdf`)**: Powered by Mozilla's `pdfjs-dist` (`pdf.worker.min.mjs`). Includes smooth GPU-interpolated zooming, individual per-book zoom persistence, horizontal panning when zoomed in, outline/TOC page range tracking, rotation, pure-black edge framing, and reading color filters.
- **EPUB (`.epub`)**: Powered by `epubjs`. Supports reflowable paginated or continuous scrolling, dynamic chapter page counts, TOC navigation, and CFI progress persistence.
- **Text (`.txt`) & Markdown (`.md`)**: Reflowable section reader with automatic heading detection and custom typography controls.
- **Comic Archives (`.cbz`)**: Extracts and views image comic archives locally via `jszip`.

### UI & Reading Experience
- **Vellum & Smoked Ink Theme**: Translucent frosted docks, sidebars, spotlight Continue Reading card, and luminous active selectors.
- **Distraction-Free Tap Controls**: Tap anywhere while reading to toggle the ReadEra-style 3-line section header (`Section: <name> - page X / Y`), brightness dimmer, and page scrubber + zoom pill.
- **Customization**: Light, Sepia, Sage, Dark, and OLED reading themes; Merriweather, Inter, JetBrains Mono, and OpenDyslexic fonts; adjustable font size, spacing, and margins.
- **Bookmarks, Highlights & Notes**: Save inline text highlights with personal notes and quick page bookmarks.
- **Offline Audio Narration (TTS)**: Built-in Web Speech narration with adjustable playback speeds and sleep timer.

### Local Offline Storage Architecture
- **Windows Desktop App**: Stores metadata (`metadata.json`) and individual book files inside `%APPDATA%\HADU\library` via [electron/desktopStorage.cjs](electron/desktopStorage.cjs), keeping library startup lightweight and isolated from web browsers.
- **Browser / PWA**: Uses IndexedDB via Dexie (`HADUDatabase` v2) with separate metadata and binary object stores behind the same [HaduStorageAdapter](src/storage/types.ts) contract.
- **Clean Start**: New installations begin with an empty library so users import only their own books.

---

## Building & Running Locally

### Prerequisites
- Node.js v20+ (`npm`)

### 1. Install Dependencies
```powershell
npm install
```

### 2. Build Installable Windows App (`.exe`)
```powershell
npm run build:win
```
Outputs to `release/`:
- `HADU-Setup-1.0.0.exe` — Windows NSIS installer wizard (Desktop & Start Menu shortcuts)
- `HADU-Portable-1.0.0.exe` — Standalone portable executable

### 3. Run in Web Development Mode
```powershell
npm run dev
```
Open http://localhost:3000 in your browser.

---

## Publishing & Releasing on GitHub

This repository includes automated GitHub Actions workflows:
- [`.github/workflows/ci.yml`](.github/workflows/ci.yml): Verifies TypeScript compilation and Vite production builds on pushes/PRs to `main`.
- [`.github/workflows/release-windows.yml`](.github/workflows/release-windows.yml): Automatically compiles and attaches `HADU-Setup-<version>.exe` and `HADU-Portable-<version>.exe` to a GitHub Release whenever a version tag (`v*`) is pushed.

```powershell
# Initialize and push source code to GitHub
git init -b main
git add .
git commit -m "Initial release of HADU v1.0.0"
git remote add origin https://github.com/<your-username>/HADU.git
git push -u origin main

# Trigger automated Windows .exe GitHub Release
git tag v1.0.0
git push origin v1.0.0
```

---

## Project Structure

```text
├── .github/workflows/
│   ├── ci.yml                     # CI TypeScript + Vite build verification
│   └── release-windows.yml        # Automated Windows .exe GitHub Releases workflow
├── electron/
│   ├── main.cjs                   # Electron main window, app:// protocol, single-instance lock
│   ├── preload.cjs                # Secure contextBridge exposing window.__HADU_STORAGE__
│   └── desktopStorage.cjs         # Windows AppData/library file + metadata persistence
├── public/
│   ├── hadu-logo.png              # Brand logo
│   ├── icon-192.png / icon-512.png# PWA icons
│   ├── icon.ico                   # Multi-size Windows desktop & installer icon
│   ├── manifest.json              # PWA configuration
│   ├── sw.js                      # Offline Service Worker
│   └── pdf.worker.min.mjs         # Mozilla PDF.js worker
├── src/
│   ├── storage/                   # Pluggable HaduStorageAdapter & IndexedDB v2 adapter
│   ├── db/database.ts             # Unified storage API & file export helpers
│   ├── components/                # Library UI, frosted modals, navbar, and multi-format readers
│   ├── types/book.ts              # Core data contracts
│   └── utils/                     # File parsers, TOC page ranges, and TTS wrapper
├── electron-builder.json          # Windows NSIS installer & Portable executable config
├── LICENSE                        # MIT License
└── vite.config.ts                 # Vite build & relative asset base config
```

---

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

### Team Roles

- **Authors & Committers:** [vasusinguri](https://github.com/vasusinguri)
- **Reviewers:** [vasusinguri](https://github.com/vasusinguri)
- **Approvers:** [vasusinguri](https://github.com/vasusinguri)

*(Release binaries are built exclusively via GitHub Actions on GitHub-hosted `windows-latest` runners using [`.github/workflows/release-windows.yml`](.github/workflows/release-windows.yml). Note: initial `v1.0.0` baseline builds are unsigned pending SignPath Foundation approval.)*

### Privacy Policy

This program will not transfer any user books, reading data, or personal information to other networked systems unless specifically requested by the user or the person installing or operating it. All libraries, bookmarks, highlights, and reading progress stay locally on the user's device. When online, the UI loads `Inter`, `Merriweather`, and `JetBrains Mono` typography from [Google Fonts](https://policies.google.com/privacy), and optional Read Aloud narration uses the operating system / Chromium `speechSynthesis` voices selected by the user.

---

## License

Released under the [MIT License](LICENSE).
