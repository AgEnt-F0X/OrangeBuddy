<!-- readme-gen:start:intro -->
<div align="center">
  <img src="extension/icon-128.png" width="86" alt="OrangeBuddy mascot">
  <h1>OrangeBuddy</h1>
  <p>Track a study session on AfterBoards, save the questions you missed and come back to them tomorrow.</p>
  <p><strong>V1</strong> &nbsp; · &nbsp; Manifest V3 &nbsp; · &nbsp; Local storage &nbsp; · &nbsp; Independent extension</p>
  <p><a href="#install">Install</a> &nbsp; / &nbsp; <a href="docs/GUIDE.md">Feature guide</a> &nbsp; / &nbsp; <a href="docs/VISUALS.md">Visual changes</a> &nbsp; / &nbsp; <a href="CHANGELOG.md">Release notes</a> &nbsp; / &nbsp; <a href="PRIVACY.md">Privacy</a></p>
</div>

[![OrangeBuddy notebook showing filters, session history and a saved algebra mistake](docs/images/notebook.png)](docs/GUIDE.md)

*Chromium preview with sample questions. [See all 18 screenshots and examples](docs/GUIDE.md).*
<!-- readme-gen:end:intro -->

[![OrangeBuddy V1 narrated demo](docs/images/demo.jpg)](https://github.com/AgEnt-F0X/OrangeBuddy/releases/download/v1.0.0/OrangeBuddy-V1-Alice.mp4)

[Watch the 60-second OrangeBuddy demo with Alice](https://github.com/AgEnt-F0X/OrangeBuddy/releases/download/v1.0.0/OrangeBuddy-V1-Alice.mp4) · [English captions](https://github.com/AgEnt-F0X/OrangeBuddy/releases/download/v1.0.0/OrangeBuddy-V1-Alice.srt)

*Noncommercial demo · Narration generated with [ElevenLabs](https://elevenlabs.io).*

## Install

[Installation website](https://agent-f0x.github.io/OrangeBuddy-install/) · [Firefox listing — awaiting review](https://addons.mozilla.org/firefox/addon/orangebuddy/)

### Chrome, Brave, Edge and Vivaldi

[Download the Chromium ZIP](https://github.com/AgEnt-F0X/OrangeBuddy/releases/download/v1.0.0/OrangeBuddy-V1-Chromium.zip) and extract it to a permanent folder.

1. Open `chrome://extensions`, `brave://extensions`, `edge://extensions` or `vivaldi://extensions`.
2. Enable **Developer mode**, click **Load unpacked**, and select the extracted folder containing `manifest.json`. If you downloaded the whole repository, choose its `extension` subfolder instead.
3. Pin OrangeBuddy and refresh AfterBoards outside any active test.

### Firefox

[OrangeBuddy on Firefox Add-ons](https://addons.mozilla.org/firefox/addon/orangebuddy/) is awaiting review. The page may be unavailable until approval. Once published, choose **Add to Firefox** for a permanent installation.

For temporary desktop testing only, extract the [Firefox ZIP](https://github.com/AgEnt-F0X/OrangeBuddy/releases/download/v1.0.0/OrangeBuddy-V1-Firefox.zip). Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select `manifest.json`. This lasts until Firefox restarts.

> [!IMPORTANT]
> Updating an existing copy? Export your notebook first. Keep the original unpacked folder path, replace its contents and click **Reload**. Refresh AfterBoards outside any active test. A different installation can use separate storage.

## A study session in three steps

| Start | Study | Return |
| --- | --- | --- |
| Click the orange and name a session. Your daily timer keeps running independently. | Check a question, open a supported review or choose **Save question**. | Open **Settings → Study sessions**, choose your session and select **Wrong** to retry mistakes. |

![Selected session with elapsed study time, idle time, question count and subjects](docs/images/session.png)

## What you can do

- **[Measure time](docs/GUIDE.md#study-time)** across Quants, verbal ability, practice, reading and video. See idle time separately.
- **[Browse the last 100 sessions](docs/GUIDE.md#sessions)** and drill into completed questions by source and Topic Test level.
- **[Build a notebook](docs/GUIDE.md#capture)** from supported Topic Tests, mocks, sectionals, video exercises and Daily RC reviews. Edit answers and add your own notes.
- **[Review on a schedule](docs/GUIDE.md#review)** with hidden answers, a due list, mistake retries and pinned topic sets.
- **[Control the interface](docs/VISUALS.md)** with a compact timer, hover mode, native theme controls and clearer answer feedback.
- **[Move a notebook](docs/GUIDE.md#backups)** with a JSON export and a duplicate check before import.

## Where the data goes

```mermaid
flowchart LR
    A[AfterBoards tab] -->|Study activity and questions| B[Extension worker]
    C[Embedded player] -->|Playback state| A
    B --> D[Browser storage]
    D --> E[Notebook and session history]
    E -->|Manual export| F[Local JSON file]
```

No OrangeBuddy account or developer server is required. Browser profiles keep separate records. A shared profile shares the notebook. [Read the privacy details](PRIVACY.md).

## Browser support

| Target | Current distribution |
| --- | --- |
| Chrome, Vivaldi, Edge and other compatible Chromium browsers | Unpacked extension. Browser tests run in Chromium. |
| Firefox | Generated package for testing. Permanent installation in standard Firefox needs signing. |
| Safari | Web extension source for packaging. Apple device testing remains outstanding. |

No store listing or endorsement by AfterBoards is claimed. [Publishing guide](STORES.md).

<details>
<summary><strong>Build, test and inspect the code</strong></summary>

Use Python 3.12 for packaging and Node.js 22 or newer for tests. Run these commands from the repository root.

```sh
python build.py
npm ci
npx playwright install chromium
npm test
```

The build verifies ZIP contents in `dist/`. Chromium uses the source unchanged. Firefox and Safari use event pages and promise APIs. Compare extracted files when verifying the Firefox review package because ZIP timestamps can differ.

Tests use synthetic pages in a disposable profile. Set `CHROME_BIN` to use an existing extension-capable Chromium executable. Run `npm run icons` to regenerate the PNGs from [icon.svg](icon.svg).

| Source | Responsibility |
| --- | --- |
| [Worker](extension/worker.js) | Orders writes, records daily totals and links sessions to questions |
| [Tracker](extension/tracker.js), [statistics](extension/stats.js), [player](extension/player.js) | Activity classification, overlap handling and playback signals |
| [Capture](extension/capture.js), [notebook](extension/notebook.js) | Question extraction, matching, credit and review scheduling |
| [Buddy](extension/buddy.js), [notebook UI](extension/review.js) | In-page controls, popup, settings and question filters |
| [Theme logic](extension/theme.js), [styles](extension/theme.css) | Native theme choices and targeted visual changes |

[Contribution checklist](CONTRIBUTING.md) · [Independent audit prompt](GEMINI-NEON.md) · [Documentation report](docs/REPOSITORY.md)

</details>
