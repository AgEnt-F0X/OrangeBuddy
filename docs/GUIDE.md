[OrangeBuddy](../README.md) / Feature guide &nbsp; · &nbsp; [Visual changes](VISUALS.md) &nbsp; · &nbsp; [Version history](../CHANGELOG.md)

# From a study session to a review

These screenshots show OrangeBuddy V1 running in a disposable Chromium profile. The sample notebook has five saved questions. Four count toward today because one was skipped. This is a useful distinction when your notebook total and daily count differ.

[Controls](#controls) · [Time](#study-time) · [Sessions](#sessions) · [Counts](#counts) · [Capture](#capture) · [Review](#review) · [Backups](#backups)

## Controls

| Pinned extension | Expanded Buddy |
| --- | --- |
| ![Toolbar popup with quick switches and daily figures](images/popup.png) | ![Expanded Buddy with session controls, activity bars and subject overrides](images/buddy.png) |
| Open the toolbar icon for quick changes. Start a session while an AfterBoards tab is active. | Click the orange on a study page. Click outside the panel or use its close button to dismiss it. |

**Notebook** opens the question library. **Settings** opens the same full page in a new tab with configuration expanded. Choose **Done** to collapse settings and keep the library open.

![Full settings with eight controls and an explanation of auto-save](images/settings.png)

| Control | Effect |
| --- | --- |
| Extension | Switches the extension’s enhancements and tracking on or off. Keeps stored records. |
| Dark mode | Follow the site setting, request dark mode, or request light mode in this browser. This does not edit your AfterBoards account preference. |
| OrangeBuddy | Hide or restore the floating control. Tracking has a separate switch. |
| Show | Keep orange and time visible, show the orange alone or reveal time on hover. |
| Enhance AfterBoards dark colours | Adjust the native dark palette independently of the mode choice. |
| Track study time | Pause or resume tracking. The expanded Buddy also has a Pause control. |
| Show completed count on Buddy | Hide the question total on the dock without deleting records. |
| Auto-save questions | Enable recognition on supported screens. You can still save a question explicitly with auto-save off. |

## Study time

![Compact OrangeBuddy with 1 hour 13 minutes and four questions](images/dock.png)

The dock shows the day total. Its minus button minimizes the timer. Expand it to see two ways of grouping the same study time.

- **Subject** splits time into Quants, verbal ability and Other. Use **Count this page as** to correct a classification.
- **Activity** separates practice, reading and videos. You can override this classification independently.
- **Attention** depends on a visible, focused tab. Ordinary browsing is excluded. After two minutes without input, time can move to idle. Recognized playback can keep a lesson active while you watch.
- **Playback** depends on signals from the embedded player. Waiting, seeking, stopping and pausing affect credit. If video time is missing, check the player permission and tab focus.
- **Daily totals** are grouped by the browser’s local date. The worker splits samples at midnight and guards against overlapping intervals. Very long or stale samples can be discarded.

A ten-minute algebra video can contribute ten minutes to Quants and ten minutes to Videos while adding only ten minutes to total study. Idle is separate. Estimates depend on page recognition and browser events.

## Sessions

1. Open Buddy or the pinned popup above an AfterBoards tab. Give the session a name, or accept the numbered default. Choose **Start session**.
2. The session starts at zero. Its credited time follows study tracking in that tab. The daily totals remain independent.
3. Stop the session manually or close the tab. A page refresh in the same tab preserves the running session. Closing the browser leaves the last local checkpoint.
4. Use **Settings → Study sessions** to select a name and timestamp. The selection resets previous library filters. Add filters such as **Wrong** or **Video practice** to narrow the set.

![Algebra warm-up with two credited questions and a separate idle total](images/session.png)

The browser keeps the latest **100 session starts**. Session records reference question IDs. Deleting a card can leave a historical count with fewer visible questions. Existing credits from earlier sessions, old reviews, imports and notebook retries do not grant fresh session credit. Earlier versions discarded completed session history, so those sessions cannot be reconstructed.

Use **All sessions** or **Reset** to leave the selected session. Session time is an active-study estimate, so it can be shorter than the wall-clock interval.

## Counts

![Today view with Quants and VA columns, four sources and clickable counts](images/today.png)

Click **completed today** to open the daily summary. Choose a nonzero cell to open the matching questions. The table groups distinct credits by Quants, VA and Other as available. Topic Test levels use Roman numerals. Other sources include video practice, mocks, sectionals and Daily RC. Columns and rows depend on the data present.

An ungraded question appears under All questions. A credit requires a graded or answered record. Skips do not earn credit. Recognized review dates can place a result on an earlier day. Without a reliable date, the first recorded grade supplies the day. Reopening a matched question should not count it twice. Removing a card preserves its prior credit.

## Capture

| Screen | What to expect |
| --- | --- |
| Topic Test attempt | Save the visible question with its topic and level in one click. With auto-save on, Buddy collects the answers and explanations from the completed test and returns to your question. For older tests, open the test once in Review Tests. Leave the review visible until Buddy finishes. With auto-save off, Save question captures only the current question. |
| Mock or sectional | Supported attempts and reviews can save questions. Check the subject when switching between sections. |
| Video practice | Graded questions can save automatically. An ungraded selection alone is insufficient. |
| Daily RC | Review capture keeps the question and recognized choices. The original passage stays on AfterBoards. |
| Other pages | Try **Save question**, highlight relevant text or use **Add question** in the notebook. |

**Save question** saves the visible question directly to your notebook. Open Notebook from Buddy to see it first. The extension does not fetch a hidden test bank. Site changes, image-only questions, complex formulae and missing review labels can limit extraction.

![Edit question dialog with topic, level, subject, source, answer and notes](images/editor.png)

Use **Edit** to correct the prompt, topic, level, result, subject, source, choices, answer or notes. Put each choice on its own line. **Delete** asks for confirmation. Repeated captures try to match existing records and preserve manual corrections.

## Review

![Question notebook with saved questions and the practice sidebar](images/notebook.png)

Search prompts or notes. Combine status, subject, source, topic, level, session and day filters. Use **Reset** to start over. Cards appear in groups of 25 with **Show more** for longer lists.

- **All questions**, **Wrong**, **Due for review** and **Skipped** show different subsets. A mistake without a review date can already be due.
- **Retry mistakes** draws up to five wrong questions from the filtered list, prioritizing due items.
- **Pin topic & level** restores a saved practice set when you return. Choose levels 1–5 when available. Practice runs draw batches from your saved questions. This cannot lower your official level, stop promotion or supply unseen lower-level questions.

![A single-question retry with the answer still hidden](images/retry.png)

Try the question before choosing **Reveal answer**. The notebook can display the answer, explanation and private notes. **Hide answer** conceals them again. The formatter recognizes common exponents, fractions, mathematical symbols, numbered steps and explanation headings. The editor retains editable text.

![Worked algebra answer with powers, two steps, notes and rating controls](images/solution.png)

**Again** resets the streak and schedules tomorrow. **Got it** advances the interval through 3, 7, 14 and 30 days, capped at 30. The retry summary counts remembered items and those to revisit. Ratings change the local review schedule independently of the original test result.

## Backups

Use **Export notebook** to download a plain JSON file. It contains question records, answers, notes, schedules and the pinned selection. Treat it as private.

**Import notebook** validates the file, shows new and duplicate counts, and waits for confirmation. Existing entries, preferences and the current pin stay in place. The importer accepts schema 1, up to 20 MiB and 15,000 entries. Available browser storage can impose a lower limit.

Session history, settings and time totals are separate from this backup. Export before moving profiles, uninstalling or switching from an unpacked copy to a store install. [Privacy and deletion](../PRIVACY.md).
