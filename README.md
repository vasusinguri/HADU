# HADU — Universal Offline E-Book Reader

A modern, privacy-first **Windows Desktop & Web E-Book Reader** for **PDF, EPUB, TXT, Markdown, and CBZ** formats. Designed with a *Vellum & Smoked Ink* aesthetic, frosted acrylic surfaces, and 100% local offline storage—every book, bookmark, highlight, reading progress, and per-book zoom scale stays on your own device.

## Download

- **Windows (Recommended — Signed & Auto-Updating):** [Get HADU on the Microsoft Store](https://apps.microsoft.com/detail/9N1M6G6BF91W)
- **GitHub Releases (Source & Unsigned Builds):** [View Releases](https://github.com/vasusinguri/HADU/releases)

---

## Features

### Multi-Format Reading Engine
- **PDF (`.pdf`)**: Powered by Mozilla's `pdfjs-dist` (`pdf.worker.min.mjs`). Includes selectable/copyable text with Ribbon Amber highlighting, smooth GPU-interpolated zooming, individual per-book zoom persistence, expandable multi-level outline/TOC page ranges, rotation, pure-black edge framing, and reading color filters.
- **EPUB (`.epub`)**: Powered by `epubjs`. Supports reflowable paginated or continuous scrolling, dynamic chapter page counts, TOC navigation, and CFI progress persistence.
- **Text (`.txt`) & Markdown (`.md`)**: Reflowable section reader with automatic heading detection and custom typography controls.
- **Comic Archives (`.cbz`)**: Extracts and views image comic archives locally via `jszip`.

### UI & Reading Experience
- **Vellum & Smoked Ink Theme**: Clean, minimal home library with translucent frosted docks, sidebars, delete/edit modals, and luminous active selectors.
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

### 2. Build Installable Windows App (`.exe`) & Store Package (`.appx`)
```powershell
# Build NSIS installer, Portable .exe, and Microsoft Store .appx
npm run build:win

# Build Microsoft Store .appx package only
npm run build:win:store
```
Outputs to `release/`:
- `HADU-Setup-<version>.exe` — Windows NSIS installer wizard (Desktop & Start Menu shortcuts)
- `HADU-Portable-<version>.exe` — Standalone portable executable
- `HADU-Store-<version>-x64.appx` — Microsoft Store AppX/MSIX submission package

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

- **Microsoft Store releases (`.appx`):** Packages uploaded to Microsoft Partner Center (`VasuSinguri.HADU`) are verified, certified, and digitally signed by Microsoft with the official Store signature.
- **GitHub Releases (`.exe`):** Built exclusively via GitHub Actions on GitHub-hosted `windows-latest` runners using [`.github/workflows/release-windows.yml`](.github/workflows/release-windows.yml). Standalone `.exe` builds are currently unsigned baseline builds pending future community-backed signing eligibility.

### Team Roles

- **Authors & Committers:** [vasusinguri](https://github.com/vasusinguri)
- **Reviewers:** [vasusinguri](https://github.com/vasusinguri)
- **Approvers:** [vasusinguri](https://github.com/vasusinguri)

### Privacy Policy

See the full privacy notice in [PRIVACY.md](PRIVACY.md).

---

## License

Released under the [MIT License](LICENSE).
