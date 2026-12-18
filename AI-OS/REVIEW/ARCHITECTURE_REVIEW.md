# ARCHITECTURE REVIEW

> **Owns:** how to review a change that alters structure.
> **Load when:** a change adds or removes a component, adds a dependency edge, crosses or moves a
> boundary, changes a published contract, or changes how state is stored or propagated.
> **Defers to:** `ENGINEERING/ARCHITECTURE.md` for the concepts; `REVIEW/CODE_REVIEW.md` for
> severity, outcome and finding format, which are shared.

---

## 1. When this applies

Architecture review is triggered by the **nature** of the change, not its size. A three-line
change that introduces a dependency from a stable component to a volatile one is an architectural
change. A two-thousand-line change inside one component, behind an unchanged interface, is not.

Triggers:

```text
- a new component, service, or shared module
- a new dependency edge between existing components
- a boundary moved, crossed, or reached around
- a published contract changed: API, schema, message, event, file format, config, CLI
- a change to how state is stored, cached, replicated or ordered
- a change to how failure propagates: retry, timeout, fallback, circuit breaking
- a change to deployment or runtime topology
```

---

## 2. Dimensions

**1 Boundaries.** Does the change respect the declared boundaries, or does it create a path around
one? A boundary crossed once informally becomes a boundary that does not exist.

**2 Dependency direction.** Does the new edge point toward the more stable side? Does it create a
cycle directly or transitively? Does it force a lower layer to know about a higher one?

**3 Responsibility.** After the change, can each affected component's responsibility still be
stated in one sentence? A component that gained an unrelated job has lost cohesion, whatever the
file layout says.

**4 Impact.** Full change-impact analysis (`ENGINEERING/ARCHITECTURE.md` § 3): reach, contract,
state, concurrency, failure, compatibility, observability, reversal. Unanswered items are UNKNOWN
(`R-04`), not acceptable defaults.

**5 Failure modes.** For each new interaction: what happens if it is slow, unavailable, returns an
error, returns stale data, is called twice, or is called out of order? A design with no answer for
"the dependency is down" has an undocumented availability coupling.

**6 Scalability.** Which dimension grows, what binds first, and at what point? Does the change
introduce a new serialization point, an unbounded queue, unbounded retention, or per-item work on
a hot path?

**7 Consistency with existing decisions.** Does this contradict a locked decision or an existing
ADR? If it does, that is not a review finding to weigh — it is CF-4 / CF-7 territory
(`CORE/DECISION_POLICY.md` § 3). Stop and escalate.

**8 Migration.** Can old and new coexist? What is the ordering of deploy, migrate and switch? Is
there a point during the change where the system is in an invalid state? What is the rollback, and
does it stay possible after the first write in the new format?

**9 Observability.** If this misbehaves in production, what signal shows it, and how long before
someone sees it? A change that is only detectable by a customer complaint is under-instrumented
regardless of how correct it is.

**10 Reversibility.** How is this undone, at what cost, and until when? The answer determines the
risk tier more than the diff does (`CORE/DECISION_POLICY.md` § 5).

---

## 3. Questions that most often reveal a problem

```text
- What must now be deployed together that could previously be deployed separately?
- What happens if exactly one of the two writes succeeds?
- Which component now knows something it previously did not need to know?
- If this dependency is unavailable for ten minutes, what is the user-visible effect?
- Is there a moment during migration where both old and new readers see valid data?
- What is the second-cheapest option, and why is it not being chosen?
- What would have to be true for this to be the wrong decision in six months?
```

The last question is the one that separates a decision from a default.

---

## 4. Outcome

Severity classes, outcome values and finding format are the same as
`REVIEW/CODE_REVIEW.md` § 4–5. Two additions specific to architecture:

- A change that contradicts an invariant or a HARD decision is **not reviewable**. It is INVALID
  (CF-4). Do not record it as a BLOCKER finding and continue reviewing the rest as if the shape were
  still open.
- Where the review concludes the change is sound but the *decision* is the Architect's to make,
  say so plainly and produce a decision request (`CORE/DECISION_POLICY.md` § 7), not a
  recommendation buried in findings.

---

## 5. Recording the outcome

A structural change that is accepted produces a durable record: what was decided, what was
rejected, and why. Where the project keeps that record is a project decision
(`ENGINEERING/DOCUMENTATION.md` § 4); *that* it is recorded is not optional, because the rejected
alternatives are the part no future reader can reconstruct.
