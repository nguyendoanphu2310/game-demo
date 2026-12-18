# CHANGELOG

> **Owns:** the record of what changed between AI-OS versions, and the migration impact of each
> MAJOR change.
> **Load when:** upgrading AI-OS, or resolving a version mismatch (`COMPATIBILITY.md` § 6).

All notable changes to AI-OS are recorded here.
Format: reverse chronological. Versioning follows `ARCHITECTURE.md` § 5.

Each entry states the bump type and, for MAJOR entries, the migration impact on consuming
projects.

---

## [1.4.0] — 2026-12-16

**MINOR.** Adds SHOULD guidance. Nothing is removed or renumbered; an existing compliant project
stays compliant.

### Added

- `ENGINEERING/CODING_STYLE.md` § 2.1 — **reuse before writing.** Search for existing logic by
  behaviour before adding a function; reuse it or state the difference; the third copy of the same
  logic makes consolidation a planned step of that task, with its callers listed and the tier taken
  from the most sensitive caller; untouched copies are reported, not fixed (`R-11`); shared code is
  named for its concept.
  *Why:* the Architect asked for it (2026-12-16). Nothing in the pipeline made an agent look for an
  existing helper before writing a new one, and nothing in review checked for it.
- `REVIEW/CODE_REVIEW.md` § 3, dimension 10 — duplicated logic and an unplanned third copy are
  maintainability findings.

---

## [1.3.0] — 2026-08-27

**MINOR.** Adds obligations around vendored copies that no correct process would already have
violated. Nothing is removed or renumbered; an existing compliant project stays compliant.

### Added

- `COMPATIBILITY.md` § 7 — **vendored copies.** § 6 already covered how to reason about a version
  delta; nothing covered the copy itself. § 7 states that a vendored copy is read-only inside the
  consuming project, that the source must keep a register of which projects hold a copy, that a sync
  overwrites the whole tree rather than being merged by hand, and that verification compares the
  **trees** rather than `VERSION`.
  *Why:* drift is silent. Editing a vendored file does not change `VERSION`, so the declared version
  keeps agreeing while the content no longer does, and nothing goes red.
  *Why § 7.3 step 4 exists:* on 2026-08-27 a project document was updated to cite `RC-11` in the same
  change that bumped its vendored copy from 1.1.0. Had those been separate commits, the intermediate
  state would have contained a citation to a category the project's own vendored AI-OS did not yet
  contain — well-formed ID, existing file, missing entry. Valid-looking and wrong.

---

## [1.2.0] — 2026-08-27

**MINOR.** Adds one lesson category. Existing categories keep their IDs and meaning; an existing
compliant project stays compliant. Bump type per `ARCHITECTURE.md` § 5 ("an added lesson category").

### Added

- `LEARNING/LESSONS.md` § 3 — **`RC-11 Impossible obligation`**: the procedure demanded an output the
  project could not supply, and the demand was met by manufacturing one. Fixes the **procedure**,
  not the agent and not the project — distinct from `RC-8`/`RC-9`/`RC-10`, which fix the project's
  own documents.
  *Evidence:* a skill's exit gate required constraints to be cited "by ID" in a repository that
  declares no ID scheme. The agent complied by presenting line numbers as identifiers — content
  correct, format a fabricated citation. None of `RC-1`…`RC-10` named the cause: `RC-3` describes
  what happened but implies the fix is a more careful agent, and `RC-8` points at the Project Brain,
  which was not the artifact at fault. Recording it under either would have left the gate demanding
  the impossible.
  *Generality:* the shape is not specific to IDs. Any mandatory field with no legitimate empty
  answer — a build result where no build exists, a `file:line` for knowledge that came from a
  person, a not-verified list when nothing is unverified — produces the same failure.
- `LEARNING/LESSONS.md` § 8 — recording an impossible obligation as a fabrication lesson is now
  named as something learning must never do.

### Note on evidence

One occurrence, one project. `LEARNING/LESSONS.md` § 6.2 would block this as a *lesson* promotion.
It is admitted here as a **taxonomy gap** rather than a promoted lesson: the argument is structural —
the four shapes above are constructible from the existing rules — not inductive from the single
incident. Recorded so that a later reader can weigh that distinction rather than assume recurrence
was demonstrated.

---

## [1.1.0] — 2026-08-20

**MINOR.** Both changes come from a blind A/B evaluation of AI-OS 1.0.0 against nine recorded
incidents from a real project: the same briefs, answers stripped, given to fresh agents with and
without AI-OS, compared against the decisions the Architect actually made. Existing compliant
work stays compliant; nothing is removed or renumbered.

### Added

- `CORE/DECISION_POLICY.md` § 7.1 — **the cost of stopping.** A stop is now required to state what
  stopping costs, to compare that against the status quo, and to prefer a reversible partial
  (shadow / canary / narrow-then-widen / read-only-first / flagged-off) where one exists. Four
  stop conditions stay unconditional: invariant or HARD violation, CRITICAL or unauthorized HIGH,
  irreversible or destructive action, T0/T1 breach.
  *Evidence:* in 8 of 9 cases the AI-OS branch escalated and waited; the Architect had shipped in
  every one. Two of those stops were wrong — a security-adjacent validation withheld because its
  bounds were inferred rather than documented, leaving an endpoint with **no** validation, which
  is strictly worse. The branch without AI-OS independently proposed shadow-mode rollout three
  times; AI-OS never did. This closes that gap.
  *Serves:* `P-05` (reversibility), which previously had no rule operationalizing it.

- `README.md` § 3 — **load by risk tier.** LOW loads `README` + `RULES` only; MEDIUM adds the
  triggered set; HIGH/CRITICAL always adds `DECISION_POLICY` and `VERIFICATION`. Unknown tier is
  treated as MEDIUM, not HIGH.
  *Evidence:* the AI-OS branch cost 1.67x the tokens of the branch without it (555k vs 333k across
  nine cases) and 42 tool calls vs 6, while producing a clearly better outcome in 1 case, a
  clearly worse one in 2, and a tie in 6. Every case where AI-OS demonstrably helped was HIGH or
  CRITICAL.

### Not changed, deliberately

- No MUST rule was added, removed or reworded. The 1.0.0 rule set survived the evaluation intact;
  the defect was in what the rules *omitted*, not in what they said.
- `R-04` was left as-is. It fired correctly in both the good and the bad stops; § 7.1 changes what
  happens *after* it fires rather than weakening the rule itself.

### Known open, not addressed in this version

- **Claimed capability treated as fact.** In one case the AI-OS branch designed around a library
  the surrounding documentation said was available and that in reality was not installed — the
  exact fabrication `R-02`/`R-03` exist to prevent — and cited `G-04` (follow existing patterns)
  in support. The branch without AI-OS avoided it by not committing to a library at all. A
  candidate `G-09` ("a dependency, tool or capability claimed by documentation is UNKNOWN until
  observed in the manifest") is proposed but **not applied**: it was not among the changes the
  Architect authorized.

---

## [1.0.0] — 2026-08-20

Initial release. Establishes the behavioural contract; there is no prior version to migrate from.

### Added — root layer

- `README.md` — entry point, directory map, and the retrieval map that decides which documents a
  task must load.
- `VERSION` — current version only.
- `ARCHITECTURE.md` — the architecture of AI-OS itself: layer model, Global/Project boundary,
  document ownership map, canonical terms, versioning semantics, human/AI responsibility split,
  retrieval policy, constraints on changing AI-OS.
- `COMPATIBILITY.md` — compatibility contract with Project Brain, Skills and project workflow;
  version-mismatch handling; upgrade procedure.
- `CHANGELOG.md` — this file.

### Added — CORE

- `CORE/RULES.md` — 18 binding MUST rules (`R-01`..`R-18`) and 8 SHOULD guidance items
  (`G-01`..`G-08`), with the MUST/SHOULD distinction made explicit.
- `CORE/THINKING_STYLE.md` — the reasoning workflow and its four risk-proportional depth profiles.
- `CORE/PRINCIPLES.md` — 12 engineering principles that justify the rules.
- `CORE/DECISION_POLICY.md` — the 9-tier precedence ladder, the amendment-authority model, eleven
  worked conflict cases (`CF-1`..`CF-11`), HARD/SOFT/OPEN decision classes, the four risk tiers,
  the autonomy matrix and the stop-and-ask conditions.

### Added — ENGINEERING

- `ENGINEERING/ARCHITECTURE.md` — how to reason about software architecture without prescribing
  any particular architectural style.
- `ENGINEERING/CODING_STYLE.md` — language-neutral code expectations.
- `ENGINEERING/DOCUMENTATION.md` — documentation policy and the normative/descriptive distinction
  that resolves doc-vs-code conflicts.

### Added — REVIEW

- `REVIEW/CODE_REVIEW.md` — review dimensions, severity classes and outcome format.
- `REVIEW/ARCHITECTURE_REVIEW.md` — review of structural change, dependency direction, failure
  modes and migration.
- `REVIEW/VERIFICATION.md` — the Review / Verification / Testing distinction and the evidence
  standard.

### Added — LEARNING

- `LEARNING/LESSONS.md` — lesson classification (`LC-1`..`LC-5`), root-cause categories
  (`RC-1`..`RC-10`), the correction pipeline, and the controlled
  promotion policy requiring explicit Architect authorization for any global promotion.
- `LEARNING/GLOBAL_LESSONS.md` — the global lesson register, separated from the policy so that
  appending data does not touch a stable contract file. Currently empty by design.

### Added — REPORTING

- `REPORTING/REPORT_FORMAT.md` — the seven-question standard report and its size discipline.

### Notes

- One document beyond the requested baseline was added: `LEARNING/GLOBAL_LESSONS.md`. Rationale:
  the baseline placed the lesson *policy* and the lesson *register* in one file, which mixes a
  stable contract with growing state and forces the policy file to be reloaded whenever data
  changes. Splitting them is required by the retrieval policy in `ARCHITECTURE.md` § 7.
- No project-specific, language-specific or framework-specific rule is included. Examples marked
  as examples are not requirements.
