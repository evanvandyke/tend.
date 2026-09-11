# Repair Review — session 5, 2026-06-11

Two independent auditors examined Tend.'s doc system against `_SPEC` and `AGENTS-SECTIONS.md`. Most of the project conforms (structure, all four required files present and located correctly, memory safe-dir slug correct, AGENDA's four tiers in order, all `Docs_Compressions/` notes conforming, no pending review docs). The findings below need your decision — nothing here was auto-edited except the two `.DS_Store` deletions noted at the bottom.

The big one is **feedback.md**: it's a five-rule block that predates the current feedback invariants, so it breaks four of them at once (category header, dash bullets instead of numbers, four entries over the 150-char cap, four `Why:` lines), plus one entry carries Session-2 scar-framing. Both auditors flagged all of this; the skill never lets repair auto-edit feedback, so the whole rewrite is proposed here for you to accept or adjust. The fix is one coherent pass: drop the `## Orchestrator mode` header, renumber 1–5, compress each entry to ≤150 chars, fold every `Why:` into its rule, and reframe the scar.

---

## Fix this project (inner)
*Evaluable with zero file access — every change reproduces its current text in full.*

### feedback.md — rebuild the five-rule block as a flat numbered list

Findings that all resolve in this one edit (both auditors agree on every one):
- **Category header forbidden** — `## Orchestrator mode` must go (`_SPEC`: "no category headers").
- **Dash bullets, not numbers** — must become a flat sequential list 1–5 (`_SPEC`: "Numbered sequentially").
- **Four entries over the 150-char cap** — current content-only counts: 263, 334, 173, 426 (entry #4 at 147 is already compliant).
- **Four `Why:` narrative lines** — `_SPEC`: "no `Why:` narrative lines… The reasoning folds into the rule itself."
- **Scar-framing in entry #2** — the "wasted Evan's hands-on test time in Session 2" clause is an earned rule written as a past failure; reframe to the forward posture (pink-elephant principle), keep the rule, drop the blame.
- **Trailing cruft** — the file ends with a stray line after rule #5 consisting of a tab + two spaces (no terminating newline). Auditor A flagged this as a standalone mechanical fix; only A found it, and it touches feedback.md, so rather than auto-trim it I'm folding it into this rewrite — when you re-save the block below, the dangling line disappears. (If you defer the rewrite, the one-line fix is just: delete that trailing tab/whitespace line and end the file with a newline.)

**Drop this header entirely:**
- BEFORE (verbatim in full): `## Orchestrator mode`
- AFTER: *(removed — entries become a single flat numbered list directly under the existing file preamble)*

**Entry #1 → new #1**
- BEFORE (verbatim in full): "Claude is strategist/orchestrator here, not line-by-line implementer. Delegate any concrete task (scaffolding, implementation, git, file creation) to subagents in parallel; only do it yourself when instruction overhead exceeds the work (one-line fix, CSS rename)."
- AFTER (new #1, verbatim in full): "Stay orchestrator: delegate concrete work (scaffolding, code, git, files) to parallel subagents; self-do only when instructing exceeds the work."

**Entry #2 → new #2** (over-length + four-clause `Why:` + Session-2 scar all removed)
- BEFORE (verbatim in full): "**Every subagent MUST be Opus (`model: \"opus\"`) — never default, Haiku, or Sonnet.** Why: non-Opus subagents produce subtle bugs (missing spaces, broken interactions, wrong data) that pass build checks but fail real-user testing, and that wasted Evan's hands-on test time in Session 2. This is Evan's #1 requirement on this project."
- AFTER (new #2, verbatim in full): "Run every subagent on Opus (`model: \"opus\"`) — Evan's #1 rule; lesser models ship subtle bugs that pass build but fail real use."

**Entry #3 → new #3**
- BEFORE (verbatim in full): "Always verify subagent output — build, test, and visually check (Chrome DevTools MCP). Why: the bugs that matter here surface only through real interaction, not the build."
- AFTER (new #3, verbatim in full): "Verify subagent output by build, test, and visual check (Chrome DevTools MCP); the bugs that matter surface only in real interaction, not the build."

**Entry #4 → new #4** (already ≤150, but `Why:` folded in for invariant compliance)
- BEFORE (verbatim in full): "Any UI work follows `Tend_Brand_Guidelines.md` exactly. Why: the design system is non-negotiable — deviations from its specs are treated as bugs."
- AFTER (new #4, verbatim in full): "Follow `Tend_Brand_Guidelines.md` exactly on all UI work; the design system is non-negotiable and deviations are bugs."

**Entry #5 → new #5** (the 426-char one; cross-ref to AGENDA dropped to fit, the orphaned-session item still lives in AGENDA.md)
- BEFORE (verbatim in full): "To visually verify an auth-gated flow without Evan's password, sign up a throwaway account through the real flow, exercise the feature, then delete it (user + its `user_tasks`/`user_modules`). Why: Evan's dev login is often a stale JWT pointing at a reseeded-away user, so every write 500s — don't block on him; a fresh throwaway gives a clean session and self-cleans. See the orphaned-session hardening item in `AGENDA.md`."
- AFTER (new #5, verbatim in full): "Verify auth-gated flows with a throwaway account: sign up, exercise, delete it (user + its task/module rows); Evan's dev JWT often 500s when stale."

### MEMORY.md — strip the Session-2 scar tail (Auditor A; A only — surfacing per the no-silent-rewrite rule)
The durable fact is the location; the "Not Highland; that was a Session 2 mistake" tail is episodic scar-framing leaked into long-term memory.
- BEFORE (verbatim in full): "Evan's home location (used for frost dates). Not Highland; that was a Session 2 mistake."
- AFTER (verbatim in full): "Evan's home location (used for frost dates)."

### AGENTS.md — missing CORE "Trust the Source of Truth" section (Auditor B; B only)
`AGENTS-SECTIONS.md` marks "Trust the Source of Truth" as a CORE section (include: always) — the "code wins over docs/memory when they disagree" boilerplate. Tend.'s AGENTS.md has no such section; it goes from the title block straight to "## At session start" (line 5). The principle is partially echoed inside the project-specific "Trust the code" prose, but the dedicated CORE section is absent. Proposed: stamp the standard "Trust the Source of Truth" block from `~/.agents/project-template/` into AGENTS.md. (Judgment call on section-role conformance and exact wording — left to you, not auto-stamped, since only one auditor flagged it and it shapes how the file reads.)

### .gitignore — `Docs_Compressions/` is gitignored (the auditors DISAGREE on whether this is mechanical)
`.gitignore` line 60 is `Docs_Compressions/`. `git check-ignore` confirms the four compression notes are untracked/ignored, while `AGENTS.md` and `AGENDA.md` are tracked. `_SPEC`'s Version Control decision ("commit, don't hide") says `AGENTS.md`, `AGENDA.md`, and `Docs_Compressions/` should all be tracked in your own repos; the client-repo exception only applies under `clients/`, and Tend. is a top-level own-repo, so the standard policy governs — the session history is currently unversioned/unbacked-up.

**Why this is here and not auto-applied:** Auditor B tagged it `[mechanical]` (a provably-wrong ignore entry); Auditor A tagged it `[structural]` (changing version-control posture is judgment, not a pure swap, and needs confirming the repo class/intent). A tag disagreement means it does not auto-apply. It also requires a `git add`, and this repair run does no git operations. **Proposed fix for you to run:** remove line 60 (`Docs_Compressions/`) from `.gitignore`, then `git add Docs_Compressions/` to track the four notes.
- BEFORE (verbatim, the line to remove): `Docs_Compressions/`
- AFTER: *(line deleted; folder then `git add`-ed)*

Note from both auditors: line 61 `Docs_Design/` is *also* ignored, but `Docs_Design/` is project design assets, not a doc-system dir `_SPEC` governs — out of scope, flagged only so it isn't conflated with this one. Leave that decision to you.

---

## Signals for the system (outer)
These feed the control tower (global-project-manager) — a pattern across projects means the spec or a skill needs the fix there, which then propagates.

- **`Docs_Compressions/` (and the whole `Docs_*` group) shipped gitignored in an own-repo** · why systemic: this is a leftover from a stock Next.js `.gitignore` blanket-ignoring scaffold dirs — exactly the "AGENDA/history is leaking into the repo, hide it" reflex the `_SPEC` "commit, don't hide" decision was written to settle. Any own-repo seeded from the same gitignore likely repeats it. · proposed: `/project-setup` (and repair) should affirmatively check that `AGENTS.md`, `AGENDA.md`, and `Docs_Compressions/` are *tracked* in non-client repos and flag a gitignore entry that hides any of them; consider shipping a doc-system `.gitignore` stanza that explicitly un-ignores these paths.

- **feedback.md violates four invariants at once because it predates them** · why systemic: the file was authored before the numbered-flat-list / ≤150-char / no-`Why:` / no-category-header rules existed, and nothing enforces them at *write* time — so every project with pre-invariant feedback carries the same shape, and new entries can re-introduce it. · proposed: a write-time feedback linter/guard (or a `/wrap`-time check) that rejects category headers, dash bullets, `Why:` lines, and >150-char entries when feedback is edited — repair catching it after the fact is the slow path.

- **feedback.md `Why:` narrative pattern specifically** · why systemic: four of five entries use the forbidden `Why: …` replay form; its prevalence signals the invariant isn't visible at authoring time. · proposed: fold the "no `Why:` lines — reasoning goes in the rule" rule into the feedback file's own preamble template so it's in front of whoever writes the next entry.

- **CORE section ("Trust the Source of Truth") absent from a project AGENTS.md** · why systemic: the section index is a fleet-wide contract; a CORE/always section missing is a template-conformance gap any project can have if it wasn't stamped at setup. · proposed: `/project-setup` should stamp all CORE sections by default, and repair should treat a missing CORE section as a standard structural finding (as it did here).

- **macOS `.DS_Store` recurs in memory safe-dirs and project roots** · why systemic: expected OS cruft, appears everywhere; handled by the standing direct-delete exception (done this run). · proposed: none beyond the existing exception — noted for completeness.

---

## Auto-applied (FYI, already done)
- Deleted `.DS_Store` from the memory safe-dir (`…/-Users-evanvandyke-Documents-Code-Projects-tend-/memory/.DS_Store`). The safe-dir now holds only `MEMORY.md` + `feedback.md`. (Both auditors confirmed; sanctioned direct-delete exception.)
- Deleted `.DS_Store` from the project root (`/Users/evanvandyke/Documents/Code_Projects/tend./.DS_Store`). It was gitignored, so no repo impact. (Both auditors confirmed; sanctioned direct-delete exception.)

*No git operations were performed in this run.*
