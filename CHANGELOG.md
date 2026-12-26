# Changelog

All notable changes to **HADU** are documented in this file.

This project follows [Semantic Versioning](https://semver.org/):
- **Major (`X.0.0`)** — Big redesigns or breaking changes
- **Minor (`1.X.0`)** — New features (backward-compatible)
- **Patch (`1.0.X`)** — Bug fixes and small tweaks

---

## [1.2.0] - 2026-12-26

*Packaged as `HADU-Store-1.2.0-x64.appx` (`Version="1.2.0.0"`). Includes the unreleased fixes originally planned for `1.1.1`. Because new features were added before publishing, `1.1.1` was never released separately and everything below is bundled together into `1.2.0`.*

### Added
- **Selectable & Copyable PDF Text (`PdfReader.tsx`, `src/index.css`, `TextSelectionPopover.tsx`):** Added a PDF.js v4 `TextLayer` overlay synchronized with `--pdf-zoom` so users can highlight, select, and copy text directly with the mouse, `Ctrl+C`, or page-scoped `Ctrl+A` without affecting smooth zoom or page rendering.
- **Ribbon Amber Selection Theme (`src/index.css`, `EpubReader.tsx`):** Replaced default browser blue text selection with HADU's signature translucent **Ribbon Amber** tint (`#D97706` in light themes, `#F59E0B` in dark themes), keeping selected PDF glyphs transparent so underlying canvas text stays crisp.
- **Enhanced Copy Popover (`TextSelectionPopover.tsx`):** Added an explicit `Copy` label button, keyboard/page `Ctrl+A` trigger support, viewport clamping below the top reader bar, clipboard fallback, selected highlight-color memory when attaching notes, and EPUB iframe selection forwarding.
- **Frosted Delete Confirmation Modal (`ConfirmDialog.tsx`, `App.tsx`):** Replaced the native `window.confirm()` dialog with a themed *Vellum & Smoked Ink* `alertdialog` modal showing the book title and supporting `Escape` to cancel.
- **CBZ Cover Extraction & Reader Parity (`fileParser.ts`, `ComicReader.tsx`):** Added page-1 resized JPEG cover generation and page count detection on `.cbz` import, and connected `ComicReader` to the shared frosted floating dock with theme backdrops, arrow/zoom/`R` shortcuts, clamped pages, layout-box zooming, non-passive `Ctrl+Wheel` zoom, and per-book zoom persistence.

### Fixed *(originally drafted as `1.1.1` + `v1.2.0` quality sweep)*
- **Dynamic Sidebar Version Badge (`Navbar.tsx`, `vite.config.ts`, `vite-env.d.ts`):** Replaced the hardcoded `v1.0` badge with `__APP_VERSION__` injected automatically from `package.json` at build time so the displayed version always stays in sync on every future release.
- **`BookDetailsModal` Hook Order & Stale Form State (`BookDetailsModal.tsx`):** Moved hooks above the early return and synced form state when opening or switching books to eliminate React Rules-of-Hooks crashes and stale values.
- **`BookCard` Context Menu Clipping & List View Parity (`BookCard.tsx`):** Removed outer-card `overflow-hidden` clipping in Grid View, added click-outside and `Escape` dismissal, raised open-card stacking context, and added the same 3-dot action menu (Edit Details, Mark Finished, Export File, Delete) to List View.
- **EPUB Double Bottom Bar & Selection Forwarding (`EpubReader.tsx`, `ReaderContainer.tsx`):** Removed EPUB's duplicate permanent bottom scrub bar and routed `0–100%` scrubbing and prev/next page stepping through the single frosted tap-to-hide dock; forwarded `<iframe>` selections into `TextSelectionPopover`.
- **PDF `Ctrl+Wheel` Zoom & Rotation Sync (`PdfReader.tsx`, `ReaderContainer.tsx`):** Switched `Ctrl+Wheel` zoom to a non-passive native listener so Chromium doesn't also zoom the app shell, unified keyboard `R`/`Shift+R` rotation with the bottom-dock Rotate button, and destroyed unloaded PDF documents on cleanup.
- **Persistent UI Preferences (`App.tsx`, `LibraryView.tsx`):** Persisted dark/light mode, grid/list view mode, and library sort order across restarts via safe `localStorage`.
- **Layered `Escape` Closing & Accurate Shortcuts Modal (`ReaderContainer.tsx`, `ReaderSettingsModal.tsx`, `BookDetailsModal.tsx`, `AddBookModal.tsx`, `ShortcutsModal.tsx`):** Added `Escape` closing across modals and layered `Escape` handling in the reader (Settings → Sidebar → Audio → Library); documented `Ctrl+0` and `R`/`Shift+R` shortcuts.
- **Selection Specificity Conflict (`index.html`, `App.tsx`, `ReaderContainer.tsx`):** Removed solid Tailwind `selection:bg-ribbon-*` overrides so translucent amber `::selection` applies consistently across light, dark, OLED, and PDF views.
- **Storage Copy, File Size & Font Labeling (`AddBookModal.tsx`, `ReaderSidebar.tsx`, `App.tsx`, `ReaderSettingsModal.tsx`):** Made storage descriptions backend-aware (`desktop-fs` vs. IndexedDB), reused `formatFileSize()` in the Stats tab, clarified footer copy as local-first reading, and labeled `OpenDyslexic (System)` transparently until local `.woff2` fonts are bundled.
- **Import Memory Leaks (`fileParser.ts`):** Reused a single parsed PDF/EPUB document for both metadata and cover extraction and explicitly called `.destroy()` in `finally` blocks.

### Removed *(originally drafted as `1.1.1` + dead-code cleanup)*
- **Home Screen Continue Reading Banner (`LibraryView.tsx`):** Removed the spotlight Continue Reading banner above the books grid on the **All** shelf for a cleaner, more minimal home screen.
- **Sidebar Keyboard Shortcuts Button (`Navbar.tsx`):** Removed the **Keyboard Shortcuts** button beneath the dark/light mode toggle in the sidebar.
- **Dead Code & Unused Imports:** Deleted orphaned `CrossPlatformGuideModal.tsx` and unused `sampleBooks.ts`, removed the unused `onOpenShortcutsModal` prop from `Navbar.tsx`, pruned unused imports, and collapsed ~146 stray blank lines in `ReaderContainer.tsx`.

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
