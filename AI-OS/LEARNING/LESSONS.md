# LESSONS — classification and promotion policy

> **Owns:** the correction pipeline, root-cause categories, lesson classification, storage
> destinations, and the controlled promotion policy.
> **Load when:** the Architect corrects the AI, or a lesson is proposed for promotion.
> **Does not contain lessons.** The global register is `LEARNING/GLOBAL_LESSONS.md`. Project
> lessons live in the project, never here.
> **Rule anchor:** `R-18`.

---

## 1. Why learning is constrained

An agent that generalises from every correction converges on whatever it was told most recently,
and carries one project's assumptions into every other project it touches. The damage is silent:
the resulting rule looks like accumulated wisdom and is indistinguishable, later, from a rule that
was actually justified.

Therefore:

> **A correction is evidence. It is not a rule until someone with authority makes it one.**

---

## 2. The pipeline

```text
1  MISTAKE          something the AI did was wrong, or the Architect corrected it
        ↓
2  CORRECTION       what should have happened instead — stated, not inferred
        ↓
3  ROOT CAUSE       why it happened (§ 3) — not "I was careless"
        ↓
4  CLASSIFY         which of the five classes applies (§ 4)
        ↓
5  STORE            in the destination that class dictates (§ 5)
        ↓
6  PROMOTION?       only via § 6, only with explicit Architect authorization
```

Steps 3 and 4 are where the work is. Skipping to step 5 produces a note nobody can act on; jumping
to step 6 is the failure `R-18` exists to prevent.

---

## 3. Root cause categories

A lesson is only useful if the cause is named precisely enough to be avoidable next time.

| Cause | Description | Usual counter |
|---|---|---|
| **RC-1 Misunderstood requirement** | Built the wrong thing correctly. | `R-01` — restate the completion condition first |
| **RC-2 Insufficient inspection** | Acted on assumed rather than observed state. | `R-02` |
| **RC-3 Fabrication** | Asserted something that did not exist. | `R-03`, `R-04` |
| **RC-4 Ignored constraint** | An invariant, decision or convention was not consulted or not respected. | `R-06` |
| **RC-5 Wrong precedence** | A conflict was resolved in favour of the wrong tier. | `CORE/DECISION_POLICY.md` § 2 |
| **RC-6 Insufficient verification** | Claimed a result the evidence did not support. | `R-14`, `R-15` |
| **RC-7 Scope drift** | Did more, less, or other than the task. | `R-05`, `R-11` |
| **RC-8 Missing project knowledge** | The information needed was nowhere in the Project Brain. | **Not primarily an AI defect** — see below |
| **RC-9 Ambiguous instruction** | The instruction genuinely admitted both readings. | **Not primarily an AI defect** — see below |
| **RC-10 Unstated preference** | The Architect had a preference the AI had no way to know. | Record as a preference, not as a mistake |
| **RC-11 Impossible obligation** | The procedure demanded an output the project could not supply, and the demand was met by manufacturing one. | **Not primarily an AI defect** — see below |

**RC-8, RC-9 and RC-10 fix the artifact, not the agent.** When the cause is a gap in the Project
Brain, an ambiguous task, or an unstated preference, the correct output is a change to that
document — plus, for RC-9, the observation that the AI should have stopped and asked (`R-09`)
rather than choosing. Writing a behavioural lesson for what was actually a documentation gap
records the wrong fix and leaves the gap in place.

**RC-11 fixes the procedure — not the agent, and not the project.** A checklist item with no
legitimate empty answer manufactures its own violations. Asked to cite a constraint by ID where the
project declares no IDs, to report a build result where no build exists, or to give `file:line` for
knowledge that came from a person, the response that *looks* compliant is an invented one.

The counter is never "do not fabricate": the agent that fabricated was obeying the gate, and the
gate will demand the same thing again next time. The counter is to give the obligation an honest
discharge — an explicit "none declared", stated as such, must satisfy it.

Distinguish RC-11 from RC-3 by asking what has to change so it does not recur. If the answer is
"the agent should have refused", it is RC-3. If the answer is "the requirement should have accepted
an honest empty", it is RC-11, and recording it as RC-3 leaves the trap armed.

---

## 4. Classification

Exactly one class per lesson. Decide with this test, in order:

```text
Would this still be true on a different project, in a different domain,
with a different stack and a different team?
    │
    ├── YES ──► Is it an engineering necessity, or a personal preference?
    │              ├── necessity   ──►  LC-2  Global engineering rule
    │              └── preference  ──►  LC-1  Global Architect preference
    │
    └── NO ──►  Does it constrain future work on THIS project?
                   ├── YES ──►  LC-3  Project-specific rule
                   └── NO  ──►  Is it relevant beyond this one task?
                                   ├── YES ──►  LC-4  Project-specific lesson
                                   └── NO  ──►  LC-5  Temporary / task-specific
```

| Class | Definition | Authority to create |
|---|---|---|
| **LC-1 — Global Architect preference** | A way of working the Architect wants everywhere, which is a preference rather than an engineering necessity. | Architect only |
| **LC-2 — Global engineering rule** | A constraint that would hold on any project, justified by a principle rather than by taste. | Architect only |
| **LC-3 — Project-specific rule** | Binding within this project: a convention, constraint, or decision that future work must respect. | AI may draft; project owner confirms |
| **LC-4 — Project-specific lesson** | An observation about this project worth remembering, not binding. | AI may record |
| **LC-5 — Temporary / task-specific** | Applies to this task or this moment only. | AI may record; expires |

**Default when uncertain: LC-4.** Never LC-1 or LC-2. Classifying downward costs a re-classification
later; classifying upward corrupts every project silently.

**One correction produces one lesson.** Resist splitting a single correction into a global rule
plus a project rule "to be safe" — that is promotion by the back door.

---

## 5. Storage

| Class | Stored in | Effect on AI-OS version |
|---|---|---|
| **LC-1, LC-2** | `LEARNING/GLOBAL_LESSONS.md` — **only after § 6 authorization** | PATCH (register append) |
| **LC-3** | The project's own rules/conventions document | none |
| **LC-4** | The project's own lessons document | none |
| **LC-5** | The task record or the current report; not persisted beyond it | none |

A lesson in the global register is **not** a rule. It is recorded evidence and guidance. Becoming
a MUST rule requires editing `CORE/RULES.md`, which is a MAJOR or MINOR change
(root `ARCHITECTURE.md` § 5).

### Lesson record format

```text
ID:          L-<YYYYMMDD>-<nn>
Class:       LC-1 | LC-2 | LC-3 | LC-4 | LC-5
Date:        <YYYY-MM-DD>
Trigger:     <what happened — one or two sentences, factual>
Root cause:  <RC-n> — <specific cause>
Correction:  <what should happen instead — stated as observable behaviour>
Scope:       <global | project:<name> | task:<id>>
Status:      active | candidate-for-promotion | promoted (→ target) | retired (reason)
```

IDs are permanent and never reused, so a report or a rule can cite a lesson years later.

---

## 6. Promotion

Promotion means moving a lesson to a higher-authority layer:

```text
LC-5 → LC-4 → LC-3 → LC-1/LC-2 → a MUST rule in CORE/RULES.md
```

### 6.1 Gate

**No promotion happens without explicit Architect authorization.** Not on recurrence, not on
strength of evidence, not on the AI's judgement that it is obviously correct. This is `R-18`, and
it applies to every step in the chain above, including LC-4 → LC-3.

The AI's role is to **propose**, with evidence. The Architect's role is to **decide**.

### 6.2 Preconditions for proposing a global promotion (LC-3/LC-4 → LC-1/LC-2)

All three must hold before the AI raises the proposal at all:

1. **Generality** — the lesson passes the § 4 test with a stated reason, not merely a feeling that
   it is broadly true.
2. **Evidence** — either the same root cause has recurred in **more than one project**, or the
   Architect has stated the preference as universal. A single occurrence in a single project is
   never sufficient.
3. **No conflict** — it does not contradict an existing rule, principle, or higher-tier item. A
   contradiction means one of the two is wrong; resolve that first (CF-5 in
   `CORE/DECISION_POLICY.md` § 3).

### 6.3 Proposal format

```text
Proposing: <lesson ID> from <current class> to <target class>
Evidence:  <occurrences: project, date, what happened — one line each>
Generality: <why it holds outside these projects>
Proposed wording: <the exact text to be added>
Target:    <LEARNING/GLOBAL_LESSONS.md | CORE/RULES.md as R-xx | CORE/PRINCIPLES.md>
Version impact: <PATCH | MINOR | MAJOR, per root ARCHITECTURE.md § 5>
Cost if wrong: <what this would force on projects where it does not apply>
```

The last line is mandatory. A global rule's cost is paid by every project that did not need it,
and that cost is the main argument against most promotions.

### 6.4 On authorization

1. Write the lesson or rule into the authorized target — nothing else, no adjacent improvements.
2. Update the source lesson's `Status` to `promoted (→ target)`.
3. Update `VERSION` and `CHANGELOG.md` if AI-OS changed.
4. If a MUST rule was added, `COMPATIBILITY.md` § 6 applies to consuming projects.

---

## 7. Retirement

Lessons expire. A register that only grows becomes context cost with no signal.

Retire a lesson when: the cause no longer exists, it was superseded by a rule, it contradicts a
higher-authority item (CF-5 in `CORE/DECISION_POLICY.md` § 3), or it never recurred and is no longer
relevant.

Retirement of a **global** lesson requires Architect confirmation, like promotion. Mark it
`retired (<reason>)`; do not delete the entry — the ID must stay resolvable for anything that
cited it.

---

## 8. What learning must never do

```text
- Turn a single correction into a global rule                        (R-18)
- Turn a project's convention into an engineering principle          (AIOS-INV-1)
- Turn a technology preference into a global rule                    (AIOS-INV-2)
- Record a documentation gap as a behavioural lesson                 (§ 3, RC-8)
- Record an impossible obligation as a fabrication lesson            (§ 3, RC-11)
- Rewrite an existing rule while "adding" a lesson
- Record a lesson that cannot be acted on ("be more careful")
```
