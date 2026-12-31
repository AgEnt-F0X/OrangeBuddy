# Working on OrangeBuddy V1

Start with the [build and test commands](README.md#browser-support). Work on a branch and use a disposable browser profile with invented questions. Keep personal profiles, screenshots of private exams, notebook exports, credentials and generated ZIPs out of Git.

## Before opening a pull request

1. Explain the user-visible problem and the smallest reproduction. Add a regression test for behavior changes.
2. Run `npm test` and `python build.py`. If a browser is unavailable, name the skipped check.
3. For visual changes compare native light, dark and Charcoal at wide and narrow widths. Check keyboard focus and disabled, selected, correct and incorrect states.
4. For tracking changes check idle, playback, tab focus, overlapping time, midnight, refresh and closing the tab. For notebook changes verify duplicate imports, manual edits and deleted credits.
5. Keep host access narrow. Describe changes to data retention or permissions in [PRIVACY.md](PRIVACY.md). Report sensitive issues directly to the repository owner with fabricated data.

The extension is independent of AfterBoards. Do not submit real test attempts, redistribute question banks or include account details in reports.
