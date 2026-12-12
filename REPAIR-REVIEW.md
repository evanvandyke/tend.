# Repair Review: Tend., 2026-12-11

## Needs your decision
1. **Should Tend. stay a public GitHub repo?** Recommend keeping it public with `Docs_Compressions/` still gitignored, because the notes hold personal details and an old demo password that tracking would publish; making it private would let the notes be tracked like your other repos, and either way an earlier version of this review that quoted a personal memory entry stays in git history.

2. **Reword the "Recurring tasks (no UI yet)" agenda item?** Recommend checking it in the app during the next build, then rewording it and dropping the third task in `Tend_Recurring_Tasks_Plan.md`, because the code already offers a Recurring kind with a days cadence in the edit sheet, and finishing such a task already creates the next one.

3. **Is the IDEAS line "Chicken module (waiting on a friend's confirmation)" a live ask?** Recommend leaving it as background in IDEAS unless you actually sent the ask, because a live wait belongs in FOLLOW-UP with its sent date so HUD shows it, and that would take UP NEXT slot 3.

## Already changed
- **AGENDA.md:** now uses the current template's headings and rules pointer. Old boilerplate and the FOLLOW-UP placeholder are gone, and every item uses the one-line `Why:` shape. The recurring-tasks checklist moved verbatim into the new `Tend_Recurring_Tasks_Plan.md`, leaving a pointer. The cron item's stale "first fire next Friday" is gone, and its time now matches `vercel.json` (23:00 UTC, 4 PM MST). The order, empty slot 3 and empty FOLLOW-UP are kept.
- **AGENTS.md:** added the session-end wrap line and the save-timing line. Step 2 now says to read the memory files directly, replacing a false line saying the harness loads them. A new "Verify before assuming" section names the project's sources of truth, and the compression-notes entry now says when to read them.
- **MEMORY.md:** the header is restamped. Three entries that repeated AGENTS.md are removed (one also wrongly called the README stale). An old session-2 mistake is trimmed from the location entry, described rather than quoted because this repo is public. A "verify visually" clause that global rules already cover is cut.
- **feedback.md:** the header is restamped, and the file is now a numbered list of two rules. The orchestration, verify-output and brand-guidelines rules are removed because global or AGENTS.md already covers them. The Opus-subagent and throwaway-account rules now fit 150 characters with no `Why:` lines. The Opus rule notes that you can set a session's lineup, as you did in session 5.
- **Filed to the Lab inbox:** new evidence under `public-repo-note-privacy`, and a new topic, `agents-md-migration-leftovers`, because 18 projects lack the session-end line. Both global changes remain unapplied; no Tend. memory waits on them. The June review's other system signals are resolved in the current shared files and were dropped.
