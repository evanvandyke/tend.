# AGENDA — Tend.

Before editing, read `~/.agents/project-template/_SPEC.md`, section "AGENDA.md".

## ACTIVE (one deliverable)

- **Tasks page sorting + sort toggle.** Tasks render in random order; sort by due date ascending within each section. Add a "By Category" vs "By Date" toggle (By Date = flat chronological, all kinds mixed, inline colored dot + kind label); default to By Date. Why: random order makes the list untrustworthy and By Date matches how most people think.

## UP NEXT (three slots total, including FOLLOW-UP)

1. **Header layout rebalance.** Move date + season (day, month/day, 🌿 Spring) to the LEFT under the "Tend." wordmark; keep weather + lunar on the RIGHT. Why: everything is crammed right now, lopsided on mobile — this distributes visual weight.
2. **Garden page: can't add new plants.** PlantPicker button/modal exists but the add flow may not complete. Why: a visibly broken core action in the Garden module.
3. **Auth.js security update.** `npm audit` reports critical advisories in `@auth/core` (via `next-auth` 5.0.0-beta.31 and `@auth/drizzle-adapter`), plus high-severity ones in build-time packages; `npm audit fix` is offered. Why: sign-in runs on this library, and the Next.js patch on 2026-12-11 did not cover it. Take the update, then re-verify sign-in, sign-up and change-password on production.

### FOLLOW-UP

## FOR SURE (committed, unscheduled)

- **Recurring tasks: finish the UI.** The edit sheet already offers a Recurring kind with an every-N-days cadence, and completing such a task creates the next one; the FAB quick-add has no recurrence choice, there are no daily/weekly/yearly presets, and `cadenceYears` is never set or used. Why: recurrence is a core almanac concept that is only half reachable. Plan: `Tend_Recurring_Tasks_Plan.md`

- **Task/project creation UX.** Add a "Notes" field to task create + edit (FAB quick-add + edit sheet). When "Kind" switches to "project," change the form/sheet title from "Task" to "Project." Why: notes are missing and the mislabeled title is confusing mid-create.

- **Weather goes stale without a hard refresh.** Weather is server-rendered in the app layout (runs once on load); client-side tab navigation reuses the layout so it never updates. Refactor weather into a client fetch in TopBar with periodic polling (every 5–10 min via `useEffect` interval) hitting `/api/weather`. Why: also fixes new users not seeing weather until a force-refresh after onboarding sets their ZIP.

- **Notification opt-in: real-device PWA testing.** Push opt-in works in the flow but the permission prompt is untested end-to-end from an installed standalone PWA. Why: iOS only allows push from standalone, so the in-browser path proves nothing.

- **Weekend briefing cron: verify in production.** The Friday briefing cron (`vercel.json`, 23:00 UTC: 5 PM MDT, 4 PM MST) is untested live. Why: the whole notification strategy now rides on this single cron.

- **Onboarding doesn't pre-populate ZIP from signup.** User must re-enter ZIP manually in setup. Why: avoidable friction in the first-run flow.

- **Harden auth against orphaned sessions.** A persisted JWT can point at a user id that no longer exists in the DB (e.g. after a reseed), yet still passes auth — so every FK-constrained write (task create, etc.) 500s with no clue, looking like an app bug. The auth layer should validate the session user still exists and force re-login if not. Why: surfaced during the projects-on-Now work — a stale dev login silently broke all task creation. (Day-to-day fix is just signing out/in; this is the durable guard.)

- **Onboarding catch-up: day boundary and done-marking.** The catch-up list computes "today" in UTC on Vercel (`app/api/onboarding/catch-up/route.ts`), so in the Utah evening a window that closed 30 days ago drops off a few hours early; unchecked items are not recorded as done, so the Lawn month view still shows them open; recurring templates can be offered as one-off tasks. Why: found by the pre-merge review on 2026-12-11, none blocking, all visible to a new user.

## IDEAS (maybe / someday)

- **Multi-region content engine (big vision).** Make modules location-aware (USDA zone / climate / ZIP) and database-backed instead of code-defined for Northern Utah. Includes a grass-type module (cool- vs warm-season) and full regional garden calendars extending the existing frost-date-by-ZIP data.

- **AI features (freemium model).** Photo-based plant/lawn health analysis (disease, deficiency, pests → treatment) as the premium upgrade path; natural-language task entry, weekly briefing, "ask Tend." chat.

- **Dashboard / almanac redesign.** Now page becomes "today's almanac page" with weather + at-a-glance summary. Parked — current Now feed works.

- **Garden plot layout / spatial drag-and-drop view.**

- **Chicken module** (waiting on a friend's confirmation).

- **Dark mode** — a "midnight ledger" theme designed from scratch (parchment is the default brand).

- **Task completion celebration** — confetti / animation / dopamine hit.

- **Swipe gestures on task rows** — nice-to-have.

- **Email notifications via Resend** — intentionally skipped in v1; push is primary.
