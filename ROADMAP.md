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
- Custom brand logo, `PRIVACY.md`, GitHub Actions CI & Windows release workflows (`v1.0.0` live on GitHub)
- Package-size optimization: Microsoft Store `.appx` trimmed from `155.02 MB` -> **`111.30 MB`** (`402.85 MB` -> `248.70 MB` uncompressed)

---

## In Progress

- **Microsoft Store Certification (`Submission 1` — `v1.0.0.0`):** Submitted on Partner Center (`VasuSinguri.HADU`); waiting for certification & publishing completion.
  - Once live, add the Microsoft Store download link (`https://apps.microsoft.com/detail/...`) to `README.md`.

---

## Next (`v1.0.1` / `v1.1.0`)

*(Move 1–3 prioritized items here from `Ideas`, filled out with the Feature Card Template above.)*

- [ ] Add Microsoft Store link/badge to `README.md` once `v1.0.0.0` goes live.
- [ ] Optional: add `name: HADU ${{ github.ref_name }}` in `.github/workflows/release-windows.yml` if you want automated release titles prefixed with `HADU`.

---

## Ideas / Backlog

*(Write rough ideas here first — refine them with `/grill-me` before moving them to **Next**.)*

- [ ] *(Add your next feature idea here using the template above)*
