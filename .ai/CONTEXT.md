# CONTEXT — router for game-demo

> Answers: where do I start, and what do I read for this task?
> Written by: `bootstrap-project`; then whoever changes the `.ai/` layout or the routing.
> Written when: at bootstrap, and in the same commit as any change to the `.ai/` layout or routing.
> Routed from: `CLAUDE.md` (first line), `docs/HOW_TO_USE.md`.

## 0. Load order — the only one in this repository

Read sections, not files: `grep -n '^#' <file>`, then read the line range. Never read a whole file a
route does not name.

| Mode | Load |
|---|---|
| Answer-only | `AI-OS/README.md`, `AI-OS/CORE/RULES.md`, this file § 0–1, then only what the question needs. |
| Spec-only (`create-task`) | The above, plus `CURRENT.md`, `INVARIANTS.md`, `DECISIONS.md`, `BOUNDARIES.md`, plus the AI-OS documents the risk tier calls for (`AI-OS/README.md` § 3). |
| Implementation | Spec-only set, plus the approved task file in `docs/tasks/`. |

§ 2 onward is read only when its trigger applies. § 4 only when the `.ai/` layout itself changes.

## 1. Classification gate

Say the mode out loud before the first tool call.

| What the human said | Mode |
|---|---|
| An explicit instruction to implement | Implementation |
| An explicit instruction to write a task or a plan | Spec-only |
| **Anything else** | **Spec-only** |

A request that only *sounds* like implementation ("fix this", "add X") is not permission to edit a
file: write the plan, stop, ask. Already editing with no matching instruction → stop, say so.

Anything touching money, identity, authorization, personal data or irreversible state: risk floor
HIGH. Absent documentation raises risk; it never lowers it.

## 2. Routing — by kind of work

| Work | Also read |
|---|---|
| Any plan | `INVARIANTS.md`, `DECISIONS.md` |
| Crosses a module boundary | `BOUNDARIES.md`, `AI-OS/ENGINEERING/ARCHITECTURE.md` |
| Human-facing docs (`docs/`) | `docs/HOW_TO_USE.md` |
| Correction from the Architect | `AI-OS/LEARNING/LESSONS.md` (via `capture-lesson`) |

## 3. Unknowns (open questions for the Architect, 2026-12-18)

No code exists yet, so none of these can be answered by inspection. Each one, once answered, moves
into `DECISIONS.md` (if locked) and its row here is deleted.

| # | Question | What settles it |
|---|---|---|
| U-1 | Stack: backend runtime, DB, cache, queue, transport; client engine (Cocos / Unity / web). | Architect decision → `DECISIONS.md`, then `BOUNDARIES.md`. |
| U-2 | Verification gate: the command that proves a change works, and its expected result. | First code commit + Architect confirmation. Until then every report states "not verified: no gate". |
| U-3 | Scope of the "demo system": which game(s), which BE features (auth, matchmaking, leaderboard, realtime…). | Architect, as `docs/00_Sources/` plan or `.ai/REQUIREMENTS.md`. |
| U-4 | Is the showcase page part of this repo or separate? | Architect decision. |
| U-5 | Branching model beyond "PRs into `main`" (`main` created 2026-12-18 on the Architect's request). | Architect. |

## 4. Layout — which `.ai/` documents exist (read only when changing the layout)

| Document | Status |
|---|---|
| `CONTEXT.md` | This file. |
| `CURRENT.md` | Exists — "no code yet". |
| `INVARIANTS.md`, `DECISIONS.md`, `BOUNDARIES.md` | Exist as dated declared-empty lines (`project-structure.md` § 2). |
| `ARCHITECTURE.md`, `SYSTEM_MAP.md`, `PROJECT_MAP.md`, `CONSTRAINTS.md` | Absent: no code to describe. Created when the first code lands and something verified fills them. |
| `REQUIREMENTS.md` | Absent: product intent not stated yet (U-3). Architect writes it. |
| `LESSONS.md` | Absent: created by `capture-lesson` on the first project-specific correction. |

Filenames follow the AI_OS source's `skills/bootstrap-project/references/ai-layout.md`.
