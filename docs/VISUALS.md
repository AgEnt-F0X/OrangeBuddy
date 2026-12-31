[OrangeBuddy V1](../README.md) / Visual changes &nbsp; · &nbsp; [Feature guide](GUIDE.md) &nbsp; · &nbsp; [History](../CHANGELOG.md)

# What changed on screen

The extension screens below use sample records. The site and video examples use isolated test pages in Chromium, with the actual extension styles and scripts applied. The examples reproduce individual controls without showing a student's account. They do not establish that every current AfterBoards route has been tested.

## Native dark mode

![Charcoal card with the four button states and five chart colors](images/palette.png)

The original extension attempted to convert an entire light site. AfterBoards now supplies its own themes. OrangeBuddy follows the selected theme by default. Its optional colour layer targets dark pages and respects pages marked to stay light. The colour rules also step aside in forced-colours mode.

| Element | Current treatment | Reason |
| --- | --- | --- |
| Charcoal surfaces | Sidebar `#171719`, page `#1b1b1d`, card `#252528`, raised greys `#303033` and `#3b3b40` | Separate cards from the page while preserving the deeper black theme. |
| Main actions | Orange `#ff994f` with dark ink, lighter hover and warm sidebar selection | Keep the primary action visible and stop selected links blending into navigation. |
| Selection and focus | Sky blue `#80c5ff` with navy ink, a brighter focus ring and a separate information tint | Distinguish an active choice from its grade. |
| Results | Soft green and red backgrounds with paired light text on supported status controls | Preserve feedback when the same control also carries an action class. |
| Charts and secondary text | Orange, blue, mint, lilac and coral series with lighter muted labels | Help distinguish neighboring bars and supporting text. |

### Older controls and tables

![Examples of orange, blue and violet controls and a legible muted table value](images/legacy.png)

Some older controls on Videos, Past Year Questions, analysis and testimonials use hard-coded bright fills. The extension switches matching white text to dark ink. Faint centered table values receive a lighter grey. In Charcoal, selected action classes that previously fell back to literal white use the action or brand palette. Disabled controls and protected light content have exclusions.

### Vocabulary and filled blanks

![Selected vocabulary answer with a white 3 on a dark navy number tile](images/tile.png)

The selected answer once left a dark number inside a dark tile. On vocabulary, idiom and phrasal-verb routes, the leading number gets its own navy background and pale text. The option keeps the site’s selected state. Fill-in-the-blank tiles, placeholder positions and matching layouts stay under site control. The extension does not rebuild or reposition those exercises.

### Reviewed answers

![Green correct radio, red incorrect radio and unselected neutral radio on identical rows](images/grades.png)

A previous version tinted the entire selected row. The current rule draws a **13-pixel circle** with a colored ring and center on the checked, disabled radio. Correct uses mint `#50e0a4` and incorrect uses red `#ff797e`. Siblings keep their native appearance. An ungraded selection is not evidence of correctness.

### Daily RC topics

![Thirteen distinct dark category badges from History through Health](images/subjects.png)

AfterBoards reused light inline fills for several subjects. The extension reads the displayed topic, assigns a stable hue and pairs a dark pill with light text. A narrow layout uses the corresponding dot. History is rose, Economy green, Politics violet, Culture teal, Business gold and Science blue. Technology, Philosophy, Psychology, Environment, Education, Society and Health have their own entries. Unrecognized names use a deterministic fallback hue that can coincide with another category.

The observer runs on the Daily RC list while the enhancement is active. Updates are batched to an animation frame. Difficulty badges are outside the topic selector.

### Leaderboard

![Rounded leaderboard row showing padding after the score](images/leaderboard.png)

Eligible clickable rows use a 10-pixel corner radius at both ends. A 12-pixel inset gives the last right-aligned number room. This adjustment also applies in light mode when enhancements are enabled.

### Lesson player

**Before** — the controls gradient covers the lower part of the lesson.

![Synthetic algebra lesson under a full-width grey controls gradient](images/player-before.png)

**After** — the dark strip stays behind the controls.

![Same lesson with the gradient removed and a compact dark toolbar](images/player.png)

The separate [player script](../extension/player.js) recognizes broad dark gradients, including pseudo-elements, and gives a detected bottom toolbar a translucent background. A shadow helps controls remain visible. Playback events are used for study tracking. The script does not read lesson pixels, captions or media URLs. Player changes can affect detection. This treatment is separate from the AfterBoards colour switch.

## Extension screens

| Screen | Visible changes |
| --- | --- |
| [Brand and dock](GUIDE.md#study-time) | The orange mascot replaces the version badge as the ordinary toolbar icon. An off indicator remains. The compact timer supports a count, minimized and hover states. |
| [Expanded Buddy](GUIDE.md#controls) | Subject and activity bars, an idle explanation, corrections, question totals, a session starter and close-on-outside-click. |
| [Toolbar and settings](GUIDE.md#controls) | Everyday switches stay in the popup. Settings opens a full notebook tab with grouped controls and an expandable explanation. |
| [Daily summary](GUIDE.md#counts) | Clickable counts connect sources and subjects to a filtered list. Topic Test rows show their levels. |
| [Session selector](GUIDE.md#sessions) | Name, local start time and question count distinguish sessions. The time breakdown sits under the selector. |
| [Notebook](GUIDE.md#review) | Sidebar filters, practice levels, backups, search and source selectors surround cards with status, answer choices and review dates. Narrow layouts stack content. |
| [Question editor](GUIDE.md#capture) | Prompt, metadata, answer and notes are editable together. Notes stay hidden in practice until reveal. |
| [Answer and retry](GUIDE.md#review) | Structured steps, math formatting, explicit answer and note headings, a progress label, hidden solutions and two review ratings. |

See the exact [CSS rules](../extension/theme.css), [topic mapping](../extension/theme.js) and [notebook styles](../extension/review.css).
