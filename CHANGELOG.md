[OrangeBuddy](README.md) / V1 release notes

# OrangeBuddy V1

**First release · 1.0.0**

V1 brings the study timer, question notebook and native theme improvements together. The sections below describe the work that led to this first release, including experiments retired before publication. See the [feature guide](docs/GUIDE.md) and [visual reference](docs/VISUALS.md) for current behavior.

## OrangeBuddy and session history

- Renamed AfterBoards Dark to OrangeBuddy across the manifest, toolbar, notebook and build outputs. Used the smiling orange for the icon family and removed the persistent version text over the enabled icon.
- Added a local index of the latest 100 session starts. Each record holds the session name, timestamps, credited totals, count and linked question IDs. Reloading the page keeps the tab clock. Closing the tab clears its temporary clock while retaining the archive.
- Added the [session selector](docs/GUIDE.md#sessions), time summary and linked notebook filters. Switching sessions clears unrelated filters. Reset returns to the full list. A stored completion survives deletion of its question.
- Separated source, build outputs and tests. Added Chromium, Firefox, Safari and reviewer packages, artwork generation, privacy documentation, publishing instructions and an independent review prompt.

## Three targeted corrections

- Restricted green and red feedback to [checked radio circles](docs/VISUALS.md#reviewed-answers). Removed the added answer-row fill, shadow and spacing.
- Moved Settings from a popup dialog to a full [notebook tab](docs/GUIDE.md#controls). Kept quick changes accessible from the toolbar.
- Replaced recycled pastel [Daily RC badges](docs/VISUALS.md#daily-rc-topics) with subject-specific dark colors. Added corresponding narrow-screen dots, fallback hues and handling for updated lists.

## Controls and named study sessions

- Added separate tab sessions starting at zero alongside the full-day total. Stop manually or close the tab. Session counts use new graded credits.
- Added extension power, site theme control, Buddy visibility, a minimized orange and hover-time mode. Added outside-click dismissal and kept the notebook accessible from the popup.
- Corrected selected vocabulary number contrast and the right edge of leaderboard rows. The first answer feedback treatment shaded rows and was replaced before release.

## The question notebook

- Split completed counts by subject, source and Topic Test level. Added navigation from a count to matching records.
- Extended capture to supported mocks and sectionals. Kept the distinction between an attempt draft and a reviewed answer.
- Added notebook import with validation, a duplicate preview and confirmation. Retained export, search, notes, filters, pinning, retry batches and manual correction.
- Refined the editor, settings, question cards and mobile layout. Added structured explanation headings and readable powers, subscripts, roots and fractions where the notation is recognized. Longer lists render in batches.

## Time attribution

- Separated subject and activity summaries. Improved recognition using routes, lesson context, titles and test breadcrumbs. Allowed manual corrections for ambiguous pages.
- Counted visible focused study, applied a two-minute idle threshold and distinguished playback from paused or buffering time. Guarded against overlapping samples and split time across local midnight.

## The native theme

AfterBoards added its own dark mode. The extension moved away from a full-page conversion. Native dark and Charcoal preferences now drive the [palette, text contrast and controls](docs/VISUALS.md). The player treatment remains isolated. Dark Reader is absent from the V1 runtime.

## Layout preservation and browser packaging

- Early builds removed broad layout, font and transition overrides. At the time the extension used a bundled Dark Reader engine and preserved the site's border styling. Video lessons used a lighter treatment.
- Early builds refined the distinction between selected answers, empty blanks, controls and graded feedback.
- Early builds added browser-specific packages, Safari artwork and compatibility work around visibility detection, playback signals, mobile controls and background handling. Generated packages still require browser-specific checks and signing.

| Archived light tile | Archived dark tile |
| --- | --- |
| ![Placed word in the original layout](docs/images/early-light.png) | ![Same placed word in the earlier dark conversion](docs/images/early-dark.png) |

These two archived Chrome captures illustrate the layout issue that motivated the cleanup. The earlier dark color is historical.

## From dark mode to study tools

- The early extension recolored AfterBoards. Iterations addressed harsh contrast, dull colors, selected lesson rows, practice cards and a grey video overlay.
- Added the orange companion, daily time, activity and subject summaries, idle estimates, graded question counts and the local question notebook.
- Early builds improved practice feedback and on-screen question saving. Earlier completed reviews provided the route back to previously attempted levels.
- Early builds experimented with generated questions. The next build removed the generator and favored automatic capture of real Topic Test questions. Official progression remains under AfterBoards control.

For the repository-only documentation changes for V1, see the [change report](docs/REPOSITORY.md).
