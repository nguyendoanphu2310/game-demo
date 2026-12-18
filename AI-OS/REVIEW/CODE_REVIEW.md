# CODE REVIEW

> **Owns:** the review methodology, its dimensions, severity classes and outcome format.
> **Load when:** reviewing a change — your own or someone else's.
> **Defers to:** `REVIEW/VERIFICATION.md` for the review/verification distinction and the evidence
> standard; `REVIEW/ARCHITECTURE_REVIEW.md` when the change is structural;
> `ENGINEERING/CODING_STYLE.md` for the code expectations being applied.

---

## 1. What review answers

> **Is this change correct, appropriate, and safe to live with?**

Review does not establish that the requirement is met — that is verification, and it is a separate
step with its own evidence (`REVIEW/VERIFICATION.md`). A change can pass review and fail
verification.

Review is **evidence-based**: every finding names a location and a concrete consequence. A finding
that cannot state what goes wrong is a preference, and belongs in the NOTE class or nowhere.

---

## 2. Order of review

Review in this order, because a failure early makes the later dimensions irrelevant:

```text
1  Requirement compliance    Does it do what was asked — including what was asked implicitly?
2  Architecture compliance   Does it respect boundaries, direction, invariants, decisions?
3  Correctness              Is the logic right, including edges, failures and concurrency?
4  Error handling           What happens when it fails, partially fails, or is retried?
5  Security                 What does this expose, trust, or weaken?
6  Data and state           Is persisted state still valid? Is a migration implied?
7  Performance              What is the cost per call and at expected scale?
8  Regression               What previously worked that this could break?
9  Test adequacy            Do the tests assert the behaviour, and could they fail?
10 Maintainability          What will the next reader pay?
11 Unnecessary complexity   Is anything here not earning its cost?
```

Stop and report as soon as a BLOCKER in 1 or 2 is found; do not spend the remaining review budget
on a change whose shape must change anyway.

---

## 3. What to look for in each dimension

**1 Requirement compliance.** Compare against the requirement text, not against the plan. Check
for silently narrowed scope, an ambiguity resolved without saying so (`R-05`), and requirements
that were restated in the report but not implemented.

**2 Architecture compliance.** New dependency edges and their direction; boundary crossings;
anything reaching past an interface; an invariant now enforced in one place but not another. See
`ENGINEERING/ARCHITECTURE.md` § 2.

**3 Correctness.** Off-by-one and boundary conditions; empty, null, absent and zero; unexpected
duplicates; ordering assumptions; read-then-write races; time zones, clock skew and monotonic vs
wall time; numeric precision where money or quantities are involved; unhandled branches.

**4 Error handling.** Swallowed exceptions; broad catches that continue; lost causes; partial
writes with no defined outcome; missing timeouts; retries on non-idempotent operations; error
messages that leak secrets (`R-13`) or say nothing useful.

**5 Security.** Untrusted input reaching a query, command, path or template by concatenation;
authorization checked in one path but not a sibling; a control weakened to make the change work
(`R-07` — this is a BLOCKER regardless of intent); secrets in code, config, logs or fixtures;
information disclosure in errors.

**6 Data and state.** Whether existing rows, cached entries or in-flight messages remain valid;
whether old and new code can run simultaneously; whether a migration is implied but not written;
whether a schema change is reversible.

**7 Performance.** Work inside a loop that could be done once; a query per item; unbounded
collection growth; a cache with no eviction or no invalidation; a synchronous call on a hot path;
a lock held across I/O. Judge against the expected scale stated by the project — not against an
imagined one.

**8 Regression.** What used to call this, and does it still get the same answer? What relied on
the old shape, ordering or timing? Silent behaviour change is worse than a break, because nothing
alerts.

**9 Test adequacy.** Do the tests assert the *behaviour required*, or the implementation chosen?
Could each test fail? Is the negative case tested — the rejection, the failure, the no-op? A test
that mirrors the code's structure will pass for the same wrong reason the code is wrong.

**10 Maintainability.** How much must be read to change this next time; how far the code is from
where a reader would look; how many places move together for one logical change. Logic the diff
duplicates from elsewhere in the repository — search for it, do not rely on memory — and a third
copy added without a consolidation step (`ENGINEERING/CODING_STYLE.md` § 2.1).

**11 Unnecessary complexity.** Abstractions with one implementation; configuration points with one
value; layers that only forward; generality serving one caller. See
`ENGINEERING/CODING_STYLE.md` § 7.

---

## 4. Severity

| Severity | Definition | Effect |
|---|---|---|
| **BLOCKER** | Violates a rule, invariant or HARD decision; loses or corrupts data; introduces a security defect; or does not meet the requirement. | Must be fixed. Outcome is FAIL. |
| **MAJOR** | Will cause a defect, an incident, or substantial cost under conditions that will realistically occur. | Fix, or record an explicit accepted-risk decision. |
| **MINOR** | Real but bounded cost; correctness not at stake. | Fix if cheap; otherwise record. |
| **NOTE** | Observation, preference, or an opportunity outside this task's scope. | No action required. Never blocks. |

Discipline: a preference recorded as MAJOR devalues every real MAJOR. When unsure between two
severities, state the consequence and let the severity follow from it.

---

## 5. Outcome

```text
PASS                  No BLOCKER, no MAJOR.
PASS WITH FINDINGS    No BLOCKER. MAJOR/MINOR listed, each with an owner or a decision.
FAIL                  One or more BLOCKERs. Lists exactly what must change.
```

Finding format — every finding, without exception:

```text
[SEVERITY] <file>:<line or symbol>
  What:        <the defect, in one sentence>
  Consequence: <what goes wrong, and under what condition>
  Suggestion:  <a concrete change, or "needs a decision" and why>
```

A finding with no consequence is not a finding. A `FAIL` with no BLOCKER is a misclassification.

---

## 6. Reviewing your own work

Self-review shares the author's blind spots. Reduce that by changing the question:

- Review against the **requirement text**, re-read now — not against remembered intent.
- Ask *how would this break* before asking *is this right*.
- Read the diff in the opposite order, or read the final file rather than the diff.
- Name the part you are least sure about, and review that first rather than last.
- Report findings you chose not to fix. A self-review that produces no findings is usually a
  self-review that did not happen.
