<div align="center">
  <img src="public/hadu-logo.png" alt="HADU logo" width="112" />

  <h1>HADU</h1>

  <p>
    <strong>A quiet, local-first e-book reader for Windows.</strong><br />
    Read PDFs, EPUBs, Markdown, Text, and CBZ comics in a calm, distraction-free space where your library stays on your device.
  </p>

  <p>
    <a href="https://apps.microsoft.com/detail/9N1M6G6BF91W">
      <img src="https://img.shields.io/badge/Microsoft%20Store-Get%20HADU-B45309?style=for-the-badge&logo=microsoft&logoColor=white" alt="Get HADU on Microsoft Store" />
    </a>
    <img src="https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011-1C1917?style=for-the-badge" alt="Windows 10 / 11" />
    <img src="https://img.shields.io/badge/Version-1.2.0-D97706?style=for-the-badge" alt="Version 1.2.0" />
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-44403C?style=for-the-badge" alt="MIT License" />
    </a>
  </p>

  <p>
    <a href="https://apps.microsoft.com/detail/9N1M6G6BF91W"><strong>Download from the Microsoft Store</strong></a> ·
    <a href="CHANGELOG.md">Changelog</a> ·
    <a href="ROADMAP.md">Roadmap</a> ·
    <a href="PRIVACY.md">Privacy Policy</a>
  </p>
</div>

---

## Why HADU?

Most readers feel cluttered, push cloud accounts, or struggle with large textbooks. **HADU** is built around one idea: open a book and disappear into it.

- **Signed & Free on Windows** — Install directly from the Microsoft Store with automatic updates, zero ads, and no account required.
- **Crafted for Comfort** — Inspired by warm paper and smoked ink, featuring translucent frosted controls, five reading themes (*Light*, *Sepia*, *Sage*, *Dark*, *OLED*), and smooth light/dark library modes.
- **Yours Forever** — Starts completely empty so you only see the books you add. Every file, bookmark, highlight, note, and zoom level stays privately on your device.

---

## Supported Formats

| Format | What You Get |
| :--- | :--- |
| **PDF (`.pdf`)** | Selectable & copyable text, Ribbon Amber selection tint, expandable multi-level Table of Contents (Parts → Chapters → Topics) with page ranges, smooth zoom with per-book memory, rotation, and color filters. |
| **EPUB (`.epub`)** | Reflowable paginated or continuous reading, auto two-page spread on wide screens, unified frosted scrubbing dock, chapter TOC navigation, and copy/highlight support. |
| **Markdown (`.md`) & TXT (`.txt`)** | Clean section-aware reading with automatic heading detection, custom fonts, spacing, and margin controls. |
| **Comics (`.cbz`)** | Local archive reading with automatic page-1 covers, smooth zoom with per-book memory, rotation, and keyboard page turns. |

---

## Highlights

- **Distraction-Free Reading** — Tap anywhere on a page to show or hide controls. See your exact section progress (`Section: <name> - page X / Y`), dim brightness for late-night sessions, and scrub effortlessly through long books.
- **Deep PDF Navigation** — Expand nested Parts, Chapters, and Topics right inside the contents drawer, search across chapters, and jump directly to any section.
- **Study & Annotate** — Highlight text with color choices and personal notes, copy passages with `Ctrl+C` or page-scoped `Ctrl+A`, bookmark key pages, and track reading progress.
- **Listen Aloud (TTS)** — Built-in text-to-speech narration using your device's voices, complete with playback speed controls and a sleep timer.
- **Effortless Library** — Drag and drop books anywhere onto the app, toggle between Grid and List views, sort by recent/title/progress/added, organize across *Reading*, *Favorites*, and *Finished* shelves, edit metadata, and export original files anytime.
- **Remembered Preferences** — Your dark/light library mode, view layout, sort order, reader theme, and individual PDF/CBZ zoom scale persist automatically between sessions.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `←` / `→` or `PgUp` / `PgDn` | Previous / Next page |
| `Ctrl` + `Wheel` or `+` / `-` | Zoom in / out (PDF & CBZ) |
| `Ctrl` + `0` | Reset zoom to fit (PDF & CBZ) |
| `R` / `Shift` + `R` | Rotate page 90° clockwise / counter-clockwise |
| `Ctrl` + `A` / `Ctrl` + `C` | Select current page text / Copy selection |
| `/` | Quick search in library |
| `F11` | Toggle fullscreen |
| `Esc` | Close active panel, modal, or exit reader |

---

## Privacy & Security

- **Local-First Storage:** On Windows, books and metadata live locally in `%APPDATA%\HADU\library`. In web/PWA mode, they stay in your browser's local IndexedDB.
- **No Tracking:** No user accounts, ads, telemetry, or cloud sync servers.
- **Verified Windows Install:** Official builds on the [Microsoft Store](https://apps.microsoft.com/detail/9N1M6G6BF91W) are certified and digitally signed by Microsoft.

See [PRIVACY.md](PRIVACY.md) for the complete notice.

---

<details>
<summary><strong>For Developers — Building from Source</strong></summary>

<br />

**Stack:** React 18 · TypeScript · Vite · Tailwind CSS · Electron · `pdfjs-dist` · `epubjs` · `jszip` · Dexie

**Prerequisites:** Node.js v20+

```powershell
# Install dependencies
npm install

# Run in browser dev mode
npm run dev

# Type-check and build production bundle
npm run build

# Build Microsoft Store package (.appx)
npm run build:win:store
```

See [AGENTS.md](AGENTS.md) for architecture invariants and [CHANGELOG.md](CHANGELOG.md) for release history. Bug reports and ideas are welcome on [GitHub Issues](https://github.com/vasusinguri/HADU/issues).

</details>

---

<div align="center">
  <sub>Made by <a href="https://github.com/vasusinguri">Vasu Singuri</a> · Released under the <a href="LICENSE">MIT License</a></sub>
</div>
