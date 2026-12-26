# HADU — Product Roadmap & Feature Notebook

Use this file to capture ideas, think through goals *before* coding, and track what ships in each version. Start a fresh chat for each major feature and reference `@ROADMAP.md`.

---

## Feature Card Template *(Copy for Every New Idea)*

```markdown
### [Feature Name]
- **Target Version:** `v1.1.0` (patch = bug fix `1.0.x`, minor = feature `1.x.0`, major = overhaul `2.0.0`)
- **Problem:** What feels annoying, slow, or missing right now?
- **Goal:** What should feel better once this is done?
- **In Scope:** The 1–3 concrete behaviors to build now.
- **Out of Scope:** What we are intentionally NOT building yet.
- **Edge Cases:** (e.g., empty library, missing TOC, offline, per-book vs. global setting)
- **Must Not Break:** Existing behaviors that must stay untouched.
```

---

## Shipped

### `v1.0.0` — Initial Public Release *(Dec 2026)*
- Multi-format offline reader: `PDF`, `EPUB`, `TXT`, `Markdown`, and `CBZ`
- *Vellum & Smoked Ink* frosted UI theme with dark/light/reading themes
- PDF pure-black edge framing, smooth zooming, individual per-book zoom persistence, and TOC page ranges
- ReadEra-style 3-line section header on tap controls, brightness dimmer, and bottom zoom/scrubber dock
- Bookmarks, inline highlights, notes, and offline Web Speech narration (TTS)
- Dual local storage architecture (`HaduStorageAdapter`: Windows `desktop-fs` + browser `IndexedDB`), clean empty fresh start
- Brand, Privacy & Docs: Custom logo across app/PWA/Windows/Store tiles (`build/appx/`), `PRIVACY.md`, `README.md`, `AGENTS.md`, `ROADMAP.md`, and `CHANGELOG.md`
- GitHub Actions CI & Windows release workflows (`v1.0.0` live on GitHub)
- Package-size optimization: Microsoft Store `.appx` trimmed from `155.02 MB` -> **`111.30 MB`** (`402.85 MB` -> `248.70 MB` uncompressed)
- **Live on Microsoft Store (`v1.0.0.0`):** Passed Microsoft certification and launched publicly (`VasuSinguri.HADU`).

### `v1.1.0` — Expandable Nested PDF Table of Contents *(Dec 2026)*
- Fixed `PdfReader.tsx` to preserve nested PDF outline chapters & topics from `pdfjs-dist` (`node.items`)
- Added collapsible chevron expand/collapse tree UI in `ReaderSidebar.tsx` with aligned page ranges, direct jump navigation on Parts/Chapters/Topics, auto-expanding active branch, and recursive search
- Packaged into `release/HADU-Store-1.1.0-x64.appx` (`Version="1.1.0.0"`)

---

## In Progress

- **Microsoft Store Update (`v1.1.0.0`):** Certification in progress (submitted Dec 23, 2026).
- **`v1.2.0` Local Working Build:** Tier 1 bug/polish sweep (12 items) + PDF selectable/copyable text + minimal home screen/sidebar fixes complete and build-verified; ready for feature selection, version bump (`1.2.0`), and Store `.appx` rebuild.

---

## Next *(Queued Feature Tiers)*

### Core Reading Value *(formerly Tier 1 features)*
- [ ] **In-Book Full-Text Search (`Ctrl+F`):** Search inside PDF, EPUB, and TXT/MD with match counts and prev/next navigation.
- [ ] **Clickable, Persistent Inline Highlights:** Jump from Notes cards directly to their page/CFI and paint saved highlights back onto PDF/EPUB pages.
- [ ] **Library Backup & Restore (Export / Import):** Surface UI for `exportLibraryMetadata()` + full restore so progress, bookmarks, and notes stay portable.

### Power-Reader Polish *(Tier 2)*
- [ ] **Windows File Associations (`.pdf`, `.epub`, `.cbz`, `.md`, `.txt`):** Open books straight into HADU from File Explorer.
- [ ] **Fast Navigation Pack:** `Ctrl+G` jump-to-page input, Expand/Collapse All TOC button, editable Tags/Collections in `BookDetailsModal`, double-click zoom toggle + drag-to-pan.
- [ ] **True 100% Offline Typography:** Bundle subsetted `.woff2` fonts (`Inter`, `Merriweather`, `JetBrains Mono`, `OpenDyslexic`) in `public/fonts/`.

### Housekeeping
- [ ] Add Microsoft Store link/badge to `README.md` once Store badge/link is ready.
- [ ] Optional: add `name: HADU ${{ github.ref_name }}` in `.github/workflows/release-windows.yml` if you want automated release titles prefixed with `HADU`.

---

## Ideas / Backlog *(Tier 3 — Architecture & Future Scale)*

*(Refine with `/grill-me` before moving to **Next**.)*

- [ ] Split `PdfReader.tsx` and `ReaderContainer.tsx` into focused modules before adding search and inline highlights.
- [ ] Two-page spread mode for landscape PDFs and wide desktop displays.
- [ ] Reading goals & subtle session streak stats on the Stats tab.
