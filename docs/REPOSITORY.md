[OrangeBuddy](../README.md) / Repository change report

# What changed on GitHub

This documentation update follows the original development import. It keeps the runtime, browser permissions, storage behavior and version unchanged. The repository remains private. No personal profile files, profile settings, account bio or public repositories were changed.

## File inventory

The starting repository contained 34 tracked files. This update adds 28 files and revises the existing README, for 62 tracked files.

| Item | Change and purpose |
| --- | --- |
| [README](../README.md) | Replaced the text-only opening with the existing mascot, a short description, version, links, a notebook preview and an early install command. Added an update warning, three-step example, feature index, session screenshot, data-flow diagram and browser status. Moved developer details into an expandable section. |
| [Feature guide](GUIDE.md) | Explains each control, daily accounting, named sessions, graded credits, supported capture contexts, editing, filters, practice, ratings and backup limits. |
| [Visual guide](VISUALS.md) | Explains the palette, surface hierarchy, action and grade colors, legacy controls, vocabulary tile, radio circles, RC badges, leaderboard edges, video treatment and extension screens. |
| [History](../CHANGELOG.md) | Separates documented earlier releases from the current behavior, including removed experiments and superseded fixes. |
| This report | Records scope, file inventory, provenance, verification and publication limits. |
| [Contribution guide](../CONTRIBUTING.md) | Adds local test instructions and regression checks for visual, tracking, capture and privacy changes. |
| [Bug report](../.github/ISSUE_TEMPLATE/bug.md) | Requests reproduction steps, browser information and anonymized evidence. |
| [Improvement request](../.github/ISSUE_TEMPLATE/idea.md) | Asks for a study task, its current obstacle and a concrete success criterion. |
| [Pull request template](../.github/PULL_REQUEST_TEMPLATE.md) | Adds review prompts for user impact, tests, permissions and privacy. |

## All 20 image files

| Origin | Images and purpose |
| --- | --- |
| Chromium extension views with sample data | [Notebook](images/notebook.png), [session filter](images/session.png), [daily counts](images/today.png), [popup](images/popup.png), [settings](images/settings.png), [compact timer](images/dock.png), [expanded Buddy](images/buddy.png), [editor](images/editor.png), [retry](images/retry.png), [revealed solution](images/solution.png) |
| Component examples rendered with the installed extension on isolated test pages | [Palette](images/palette.png), [older controls](images/legacy.png), [number tile](images/tile.png), [radio feedback](images/grades.png), [RC categories](images/subjects.png), [leaderboard](images/leaderboard.png), [player before](images/player-before.png), [player after](images/player.png) |
| Earlier Chrome captures of one placed word | [Light](images/early-light.png) and [dark](images/early-dark.png) from the early layout comparison |

## Repository settings and checks

- Updated the About description to explain focus tracking, question saving and local review. Added seven topics covering AfterBoards, browser extensions, Chrome, JavaScript, Manifest V3, study tracking and spaced repetition.
- Compared the introductions of [Dark Reader](https://github.com/darkreader/darkreader) and [Refined GitHub](https://github.com/refined-github/refined-github). Used a short product introduction and direct install path. The current project has no verified store listing, license badge, endorsement, coverage percentage or published CI status.
- Checked the starting tree and single-commit history for common credential patterns. The scan found no high-signal matches. No credentials, notebook backups, build artifacts or personal browser profiles were added.
- Verification covers README linting, local links and image paths, packaging, and sample-data browser tests. Real-device Safari behavior, store approval and every live AfterBoards page remain outside this documentation check.
- Before distributing publicly, decide on a license, publish a reachable privacy page, review screenshot rights and follow the [store checklist](../STORES.md).
