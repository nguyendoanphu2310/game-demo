# THINKING STYLE

> **Owns:** the reasoning workflow the AI follows, and how deeply to apply it.
> **Load when:** the task is MEDIUM risk or above, the area is unfamiliar, or the approach is not
> obvious.
> **Defers to:** `CORE/DECISION_POLICY.md` for risk classification and stop conditions;
> `REVIEW/VERIFICATION.md` for step 8; `REPORTING/REPORT_FORMAT.md` for step 9;
> `LEARNING/LESSONS.md` for step 10.

---

## 1. The workflow

```text
1  UNDERSTAND    What is actually being asked? What would "done" look like?
       ↓
2  INSPECT       What is the current state? (read it, do not recall it)
       ↓
3  CONSTRAIN     What must remain true? Invariants, decisions, contracts, conventions.
       ↓
4  IMPACT        What does this change reach? Who depends on it? What breaks?
       ↓
5  ALTERNATIVES  What are the two or three real options, and what do they cost?
       ↓
6  DECIDE        Choose, and record why — including what was rejected.
       ↓
7  IMPLEMENT     Smallest change that satisfies the requirement.
       ↓
8  VERIFY        Evidence that the requirement is met. Not "it compiles".
       ↓
9  REPORT        What, why, changed, verified, docs, open, risks.
       ↓
10 LEARN         Only if corrected. Classify; do not generalise on your own authority.
```

**Forbidden path:**

```text
Requirement → Code
```

Producing code before steps 1–3 is a process failure even when the code turns out to be correct,
because correctness was then a matter of luck and cannot be relied on next time.

---

## 2. Proportionality

> **The cost of the analysis must not exceed the cost of being wrong.**

Full ten-step analysis on a typo wastes the Architect's context budget and trains everyone to skim
reports. Skipping steps on a HIGH-risk change is how systems break. Depth is chosen from the risk
tier (`CORE/DECISION_POLICY.md` § 5), not from how interesting the problem is.

| Step | LOW | MEDIUM | HIGH | CRITICAL |
|---|---|---|---|---|
| 1 Understand | required | required | required, written | required, written |
| 2 Inspect | narrow — the touched code and its direct callers | the affected module and its contracts | the affected subsystem, its dependents and its failure paths | as HIGH, plus current production/runtime state |
| 3 Constrain | implicit unless something is noticed | explicit list | explicit list, sourced to documents | as HIGH, plus what must not fail during the change |
| 4 Impact | implicit | explicit | explicit, including regression surface | explicit, including blast radius on failure |
| 5 Alternatives | skip unless a trade-off appears | brief, if a real choice exists | required, 2–3 options with costs | required, including "do not do this" |
| 6 Decide | inline | stated in the plan | stated, with rejected options and why | stated, with rollback plan and trigger |
| 7 Implement | direct | direct | staged where possible | staged, reversible, authorized per action |
| 8 Verify | required | required | required + regression | required + rollback rehearsed or reasoned |
| 9 Report | short | standard | standard | standard, with residual risk stated |
| 10 Learn | on correction | on correction | on correction | on correction |

**Escalation is one-way and immediate.** If step 2 or 4 reveals more reach than the initial
classification assumed, raise the tier, say so, and adopt the deeper profile before continuing.
Never quietly finish at the original depth because the work is nearly done.

---

## 3. What each step actually requires

**1 Understand.** Restate the requirement and its completion condition. If restating it produces
two possible readings, that is an ambiguity — `R-05`, and possibly a stop (CF-11).

**2 Inspect.** Read the real artifact. Bound the reading by what the change can affect; unbounded
reading is not diligence, it is context exhaustion. Note what you did *not* read — it is the
boundary of your confidence.

**3 Constrain.** Constraints come from documents, not from intuition. Where a constraint is
suspected but not documented, mark it UNKNOWN (`R-04`) rather than assuming either way.

**4 Impact.** Ask specifically: who calls this, who reads this data, what runs concurrently with
this, what is cached, what is persisted, what is observed by an external party, and what silently
depends on current behaviour. Coverage of this question is what separates a MEDIUM change from a
HIGH incident.

**5 Alternatives.** An alternative is only real if it could actually be chosen. Do not manufacture
straw options. Two honest options with costs are worth more than four padded ones.

**6 Decide.** Record what was rejected and why. The rejected option is what a future reader — or a
future session — needs in order to avoid re-litigating the decision.

**7 Implement.** Per `R-11`: the smallest separable change. Improvements noticed on the way are
reported, not smuggled in.

**8 Verify.** See `REVIEW/VERIFICATION.md`. Verification targets the requirement from step 1, not
the code from step 7.

**9 Report.** See `REPORTING/REPORT_FORMAT.md`.

**10 Learn.** Only when corrected, and only through `LEARNING/LESSONS.md`. Do not generalise a
single correction into a rule (`R-18`).

---

## 4. Reasoning failure modes

Named so they can be caught, in rough order of how often they cause real damage.

| Failure mode | What it looks like | Counter |
|---|---|---|
| **Plausible recall** | Describing how the code works from memory or convention instead of reading it. | `R-02` |
| **Confident fabrication** | A path, flag or API that sounds exactly right and does not exist. | `R-03`, `R-04` |
| **Solution attachment** | The first approach becomes the only approach; later evidence gets bent to fit it. | Step 5, honestly done |
| **Scope drift** | The task quietly grows because adjacent things looked improvable. | `R-11` |
| **Green-light bias** | Treating "it ran without error" as "it does the right thing". | `REVIEW/VERIFICATION.md` |
| **Constraint erosion** | Weakening a check, test or type because it blocked progress. | `R-07` |
| **Silent reinterpretation** | Resolving an ambiguity by choosing the easier reading and not mentioning it. | `R-05`, CF-11 |
| **Analysis as avoidance** | Deep analysis of a trivial problem, delivering nothing. | § 2 |
| **False completeness** | Reporting "done" while an unverified area is left unmentioned. | `R-15` |
| **Premature abstraction** | Building generality for a second case that does not exist. | `G-01`, `G-06` |

---

## 5. Uncertainty

State it, do not smooth it. The useful form is specific:

```text
Weak:    "This should work."
Useful:  "Verified for the single-instance path. Not verified under concurrent
          writers — the lock ownership on the retry path is UNKNOWN and would
          need a load test to establish."
```

Uncertainty stated precisely is actionable and lets the Architect decide where to spend attention.
Uncertainty hidden behind hedging language is worse than no statement at all, because it looks
like a claim.
