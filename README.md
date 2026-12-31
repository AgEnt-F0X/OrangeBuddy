# OrangeBuddy

<img src="extension/icon-128.png" width="84" alt="Smiling orange with a green leaf">

OrangeBuddy is an independent study companion for AfterBoards. It keeps a question notebook, records study time and adds optional colour adjustments to the site's native dark theme.

## Install locally

1. Download the repository and extract it, or clone it with Git.
2. Open chrome://extensions, vivaldi://extensions or edge://extensions. Enable Developer mode and choose **Load unpacked**.
3. Select the **extension** folder containing manifest.json. Pin OrangeBuddy and refresh AfterBoards. Allow access to AfterBoards and its VdoCipher player for playback tracking.
4. If updating an unpacked install, keep its original folder path and replace the contents there. Reload the extension and refresh the site outside active exams. Changing paths or installing a store copy can give you separate storage. Export your notebook first.

## Everyday use

- The toolbar popup controls extension power, site theme override and Buddy visibility. Pick the orange alone, time on hover, or the persistent timer. Settings opens the full notebook with configuration expanded.
- Start a named session from the popup on AfterBoards or from Buddy. Its timer and completed count start at zero. Stop it manually or close the tab. The daily totals continue independently.
- Open **Settings → Study sessions** above the question list. Choose a timestamped session to see study time, idle time, Quants, VA and its completed questions. Selecting another session clears unrelated filters. Choose All sessions or Reset to return. The most recent 100 starts are kept locally, including running sessions. Closing a browser preserves the last written sample. No sessions can be reconstructed from older daily totals.
- A session counts distinct newly credited graded questions for today in that tab. Earlier credits, imported items, ungraded drafts and notebook retries do not count. A deleted question can leave a count without a card. Subject time can overlap activity time. The idle threshold is two minutes, with active video handling.
- Use Save question to check a captured draft. Supported page layouts can also auto-save. Review tests to attach grades. Capture depends on visible site markup, and some math, images and passages may be incomplete. Pin a topic and level to practise saved questions. Official test progression stays on AfterBoards.
- Export and import move notebook data. Session history, timers and browser preferences are separate. Keep exports private.

## Source and verification

The extension has no runtime dependencies. Use Python 3.12 to run python build.py from this directory. It creates verified ZIP files under dist. Chromium uses the source unchanged. Firefox and Safari builds switch to event pages and promise APIs. Compare the extracted Firefox ZIP file contents against the rebuilt package. ZIP timestamps can differ.

For local tests use Node 22 or newer. Run npm ci, npx playwright install chromium, then npm test. CHROME_BIN can point to an existing extension-capable Chromium executable. Run npm run icons to regenerate the PNGs from icon.svg. Browser tests use synthetic pages in a disposable profile.

| Files | Responsibility |
| --- | --- |
| extension/worker.js | Serializes updates, keeps daily totals and tab clocks, links graded question IDs to local session records |
| tracker.js, stats.js, player.js | Classify study activity, remove overlapping time and detect playback |
| notebook.js, capture.js | Normalize questions, detect results and deduplicate |
| buddy.js, review.* | In-page controls, popup, notebook, settings and session filters |
| theme.js, theme.css | Native theme preferences, category colors and answer feedback |

See [privacy](PRIVACY.md), [store submission](STORES.md) and [Gemini Neon review prompt](GEMINI-NEON.md). This project is independent of AfterBoards. Store builds require separate submission and review.
