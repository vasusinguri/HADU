# AGENTS.md — HADU Project Rules

This file is automatically loaded by Antigravity for every conversation inside `HADU`. Keep rules concise, factual, and updated as permanent decisions change.

## Project Overview & Stack

- **App:** HADU — Universal Offline E-Book Reader (`PDF`, `EPUB`, `TXT`, `Markdown`, `CBZ`)
- **Platform:** Windows Desktop (Electron + Microsoft Store `.appx`) & Browser/PWA
- **Stack:** React `18.3.1`, TypeScript `5.7.2`, Vite `6.0.7`, Tailwind CSS `3.4.17`, Electron `35.7.5`, `electron-builder` `25.1.8`
- **Core Libraries:** `pdfjs-dist` (`4.10.38`), `epubjs` (`0.3.93`), `jszip` (`3.10.1`), `dexie` (`4.0.10`), `lucide-react`, `canvas-confetti`
- **Repo:** https://github.com/vasusinguri/HADU (`main`, MIT License)

## Common Commands

- `npm run dev` — Start Vite dev server (browser preview)
- `npm run build` — TypeScript check & production Vite bundle (`tsc -b && vite build`)
- `npm run preview` — Serve production `dist/` locally
- `npm run electron:preview` — Build and launch Electron locally
- `npm run build:win` — Build NSIS installer, Portable `.exe`, and Store `.appx`
- `npm run build:win:store` — Build Microsoft Store `.appx` only

## Architecture & Product Invariants

- **Dual Storage Behind One Contract:** All persistence goes through `HaduStorageAdapter` (`src/storage/types.ts`).
  - **Desktop (`desktop-fs`):** `electron/desktopStorage.cjs` stores `metadata.json` and isolated book files under `app.getPath('userData')/library` (passed from `electron/main.cjs`).
  - **Web/PWA (`indexeddb`):** Dexie stores metadata and binaries separately in IndexedDB.
  - Keep metadata lightweight; never inline large book binaries into metadata listings.
- **Clean Fresh Start:** New installations must start with an empty library (do not re-introduce bundled sample books).
- **Local-First Privacy:** No user accounts, ads, analytics trackers, or remote sync servers. Only online font stylesheets (`Google Fonts` in `index.html`) and optional OS/Chromium `speechSynthesis` TTS interact beyond local files. Keep `PRIVACY.md` accurate if network behavior changes.
- **UI & Reader Behavior:**
  - Preserve the *Vellum & Smoked Ink* translucent frosted aesthetic across docks, sidebars, modals, and active selectors.
  - Keep PDF background edge framing pure black regardless of the active reading theme (only the PDF page color filter changes with theme).
  - Preserve per-book PDF zoom persistence (`updateBookZoom`), smooth zoom transitions, TOC page ranges, and ReadEra-style 3-line section header on tap controls.
  - Keep brand assets consistent (`public/hadu-logo.png`, `public/icon-192.png`, `public/icon-512.png`, `public/icon.ico`, and Store tiles in `build/appx/`).

## Versioning & Microsoft Store Rules (Critical)

- **Always use 3-part SemVer** in `package.json` (e.g., `1.0.0`, `1.0.1`, `1.1.0`, `2.0.0`). Never shorten to `"1.0"`. `electron-builder` converts it to 4-part Store format (`1.0.0.0`) in `AppxManifest.xml`.
- **Single Source of Truth for App Version:** The sidebar version badge (`src/components/Navbar.tsx`) reads `__APP_VERSION__` injected from `package.json` via `vite.config.ts` (`define`). Never hardcode version strings in UI components.
- **Never change existing Git release tags** (e.g., `v1.0.0`). Bump `"version"` for new releases.
- **Never modify these 3 Microsoft Store Identity fields** in `electron-builder.json` (`appx`) for HADU updates:
  - `identityName`: `"VasuSinguri.HADU"`
  - `publisher`: `"CN=AF14E420-1472-4916-BA88-9CC2EAF0543C"`
  - `publisherDisplayName`: `"Vasu Singuri"`
  - Keep `applicationId`: `"HADU"` (Windows requires an ASCII letter first).
- **Store Listing Assets:** Keep Partner Center upload images inside `store-assets/` (outside `dist/` and `build/appx/`) so they never bloat the packaged app.

## Package Size & Build Guardrails

- Keep these optimizations in `electron-builder.json` to hold the `.appx` near `~111 MB` (down from `155.02 MB`):
  - `"compression": "maximum"`
  - `"electronLanguages": ["en-US"]`
  - `"npmRebuild": false`
  - `"!node_modules"` and `"!node_modules/**/*"` inside `"files"`
- **Why:** Vite bundles frontend dependencies into `dist/`, and `electron/*.cjs` only `require()` built-in Node/Electron modules. Do **not** re-bundle `node_modules/` (or optional `@napi-rs/canvas` from `pdfjs-dist`) unless `electron/*.cjs` genuinely imports a package at runtime.
- **Never strip:** `dist/cmaps/` (`169` files), `dist/standard_fonts/` (`16` files), `dist/pdf.worker.min.mjs`, Chromium rendering DLLs (`libGLESv2.dll`, `d3dcompiler_47.dll`, `vk_swiftshader.dll`, `vulkan-1.dll`, `ffmpeg.dll`), or `LICENSES.chromium.html`.

## Verification Checklist

- Run `npm run build` after code changes and confirm zero TypeScript/Vite errors.
- Before adding a new npm dependency, check its bundle impact and verify it does not pull unused native binaries into `release/`.
- **Always rebuild the Store `.appx` after completing a release feature** (bump `"version"` in `package.json` first—Store rejects duplicate version numbers): run `CSC_IDENTITY_AUTO_DISCOVERY=false` and `npx electron-builder --win appx --config electron-builder.json --publish never`, then verify:
  - `AppxManifest.xml` matches `VasuSinguri.HADU`, `CN=AF14E420-1472-4916-BA88-9CC2EAF0543C`, `Vasu Singuri`, and expected 4-part version.
  - `release/win-unpacked/resources/app.asar` has zero `node_modules` entries and contains all `dist/`, `electron/`, `public/icon.ico`, and `package.json` files.
  - `.appx` compressed size stays reasonable (`~111 MB` baseline).
  - Remind the user to upload the new `release/HADU-Store-<version>-x64.appx` to Partner Center as a new submission so the installed Microsoft Store app updates.
- On Windows 11 with Smart App Control enabled, unsigned local `.exe` binaries are blocked—verify packages structurally and test UI via `npm run dev` without disabling or bypassing Smart App Control.

## Git & Workflow Notes

- `.github/workflows/ci.yml` runs `CI Build Check` on pushes/PRs to `main`.
- `.github/workflows/release-windows.yml` builds `.exe` installers and the `hadu-microsoft-store-appx` artifact (`release/*.appx`) on `v*` tags and `workflow_dispatch`.
- Build one feature per branch/chat using `ROADMAP.md` (use `/grill-me` to refine ideas and `/plan` before multi-file edits).
- After finishing a feature or fix batch, **ask the user for confirmation before pushing to GitHub** (never push automatically). Do not commit `store-assets/`.
