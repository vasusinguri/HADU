# Changelog

All notable changes to **HADU** are documented in this file.

This project follows [Semantic Versioning](https://semver.org/):
- **Major (`X.0.0`)** — Big redesigns or breaking changes
- **Minor (`1.X.0`)** — New features (backward-compatible)
- **Patch (`1.0.X`)** — Bug fixes and small tweaks

---

## [1.1.0] - 2026-12-23

*First feature release after the `v1.0.0` Microsoft Store launch (`HADU-Store-1.1.0-x64.appx` / `Version="1.1.0.0"`).*

### Added
- **Expandable Multi-Level Table of Contents (`ReaderSidebar.tsx`):** Added collapsible down/up arrow toggles (`ChevronDown`) on Parts and Chapters that contain nested items, with aligned right-hand page ranges, independent title/page-range navigation, deterministic unique tree keys, auto-expanding active reading branch on open, and recursive search across nested chapters and topics.

### Fixed
- **Nested PDF Outline Extraction (`PdfReader.tsx`):** Fixed `enrichOutline` to read `node.items` (returned by `pdfjs-dist` `doc.getOutline()`) instead of only `node.subitems`, preserving nested chapters and topics inside PDF Parts along with recursive TOC page ranges and deeper active section headers.

---

## [1.0.0] - 2026-12-17

*Initial public release of HADU for Windows Desktop (GitHub & Microsoft Store) and Web/PWA.*

### Added
- **Multi-Format Offline Reader:** `PDF` (`pdfjs-dist`), `EPUB` (`epubjs`), `TXT`, `Markdown`, and `CBZ` (`jszip`).
- **UI & Reading Experience:** *Vellum & Smoked Ink* translucent frosted aesthetic; Light, Sepia, Sage, Dark, and OLED reading themes; custom fonts, font size, spacing, and margins; distraction-free tap controls with ReadEra-style 3-line section header, brightness dimmer, and page scrubber/zoom dock.
- **PDF Features:** Pure-black background edge framing across all themes, smooth zooming, individual per-book zoom persistence (`updateBookZoom`), horizontal panning when zoomed, rotation, and right-aligned TOC page ranges.
- **Annotations & Audio:** Bookmarks, inline text highlights, personal notes, and offline Web Speech narration (TTS) with speed controls and sleep timer.
- **Dual Local Storage (`HaduStorageAdapter`):** Windows desktop filesystem backend (`electron/desktopStorage.cjs` under `app.getPath('userData')/library`) and browser `IndexedDB` (Dexie), with a clean empty library on fresh installs.
- **Brand, Privacy & Docs:** Custom HADU logo across app/PWA/Windows/Store tiles (`build/appx/`), `PRIVACY.md`, `README.md`, `AGENTS.md`, and `ROADMAP.md`.
- **Packaging & CI/CD:** GitHub Actions workflows for CI build checks (`ci.yml`) and Windows releases (`release-windows.yml`) producing NSIS installer, portable `.exe`, and Microsoft Store `.appx` (`VasuSinguri.HADU`).
- **Microsoft Store Package Optimization:** Trimmed `.appx` from `155.02 MB` down to **`111.30 MB`** (`402.85 MB` -> `248.70 MB` uncompressed) by excluding unused `node_modules/` (including optional `@napi-rs/canvas`) and keeping only `en-US` Chromium locale resources.
