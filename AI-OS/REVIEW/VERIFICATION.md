# VERIFICATION

> **Owns:** the distinction between Review, Verification and Testing, and the **evidence
> standard** used everywhere in AI-OS.
> **Load when:** confirming that a requirement is actually met, or before claiming anything is
> done.
> **Referenced by:** `R-14`, `R-15`, `REVIEW/CODE_REVIEW.md`, `REPORTING/REPORT_FORMAT.md`.

---

## 1. Three different questions

```text
TESTING        "Do these checks pass?"
                  → an activity that produces evidence

REVIEW         "Is this change good and appropriate?"
                  → a judgement about quality, fit and risk

VERIFICATION   "Is the requirement actually satisfied?"
                  → a claim about reality, which must be supported by evidence
```

They are independent. All four combinations occur:

| | Review says | Verification says | Reality |
|---|---|---|---|
| Clean code, wrong behaviour | PASS | FAIL | The requirement is not met |
| Ugly code, correct behaviour | FAIL | PASS | It works; it should not be merged as-is |
| Both fine | PASS | PASS | Ready |
| Tests green, requirement unmet | — | FAIL | The common and most dangerous case |

**"Tests passed" is not verification.** It is one piece of evidence, whose value is bounded by
what those tests actually assert. Tests can pass because they assert nothing relevant, because
they were written from the same misunderstanding as the code, or because the failing path is not
exercised.

---

## 2. What verification targets

Verification targets **the requirement as stated in step 1 of `CORE/THINKING_STYLE.md`** — not the
implementation, not the diff, not the plan.

The procedure:

```text
1  Restate the requirement and its completion condition.
2  Decompose it into checkable claims.
3  For each claim, obtain evidence, or record it as NOT VERIFIED.
4  Check the negative cases: what should NOT happen, and what should happen on failure.
5  Check that nothing that previously worked stopped working (regression).
6  State verified and not-verified explicitly. Both are required output.
```

Step 6 is not optional. A verification statement without a not-verified section is incomplete, and
implies coverage that was never established (`R-15`).

---

## 3. The evidence standard

> **Evidence is an observation that could have falsified the claim, and did not.**

If no possible outcome of the check would have contradicted the claim, the check is not evidence
for it. Running a build proves the code compiles; it is not evidence that the balance is correct.

### 3.1 Strength classes

| Class | What it is | Notes |
|---|---|---|
| **E1 — Direct observation** | The behaviour was exercised and the result observed: real output, real state change, real response. | Strongest. State what was run and what was seen. |
| **E2 — Executed check** | A test, build, typecheck or linter ran and its result was seen. | Value equals what it asserts. Cite *which* checks, not "the tests". |
| **E3 — Inspection** | The code path was read end to end and reasoned about. | Valid evidence for structural claims. Weak for behavioural claims involving state, concurrency or integration. |
| **E4 — Argument** | Reasoning with no observation behind it. | **Not evidence.** May be reported, must be labelled as unverified. |
| **E5 — Absent** | Not checked at all. | Must be named in the not-verified section. |

### 3.2 Required strength

| Risk tier | Minimum for the core requirement | Minimum for regression |
|---|---|---|
| **LOW** | E2, or E3 where the change is purely structural | E2 |
| **MEDIUM** | E2 for every decomposed claim | E2 across the affected module |
| **HIGH** | E1 for the core behaviour | E2 across the subsystem, plus E3 of the failure paths |
| **CRITICAL** | E1, plus a reasoned or rehearsed rollback | E1/E2 as available, plus stated residual risk |

If the required strength cannot be reached, that is stop condition 7
(`CORE/DECISION_POLICY.md` § 7) — not a reason to lower the standard.

### 3.3 What is never evidence

```text
- "It should work" / "This is the standard way"
- Test count, coverage percentage, or a green pipeline with no statement of what it covers
- The absence of an error message
- The code looking correct
- A previous session, or a summary of one, asserting it
- The fact that a similar change worked elsewhere
```

---

## 4. Verification statement

The output of verification, embedded in the report (`REPORTING/REPORT_FORMAT.md` § 4):

```text
Requirement:   <the completion condition, restated>

Verified:
  - <claim> — <method, E1/E2/E3> — <what was observed>
  - <claim> — <method, E1/E2/E3> — <what was observed>

Not verified:
  - <claim> — <why> — <what would establish it>

Regression:    <what was checked, and its scope>
Residual risk: <what could still be wrong, and where it would show>
```

Rules:

- Never write "verified" without the method and the observation.
- The not-verified section is empty only when it is genuinely empty. It rarely is.
- If verification found a defect, the outcome is FAIL. Fix, then verify again from step 1 — not
  only the fixed part.
- Verification is not delegated to the reader. "Please confirm on your side" is an admission that
  verification did not happen, and must be labelled as such.

---

## 5. Self-verification bias

The AI verifying its own work shares the misunderstanding that produced it. Counters:

- Verify against the **requirement text**, re-read, not against remembered intent.
- Try to **falsify**: what input would make this wrong? Then run that input.
- Check the **boundaries**: empty, absent, zero, maximum, duplicate, out of order, concurrent,
  and the retry.
- Check what should **not** happen: no extra write, no extra call, no state change on the
  rejected path.
- Confirm a new test **fails before the fix**. A test that never went red proves nothing.
