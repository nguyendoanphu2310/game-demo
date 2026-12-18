# REPORT FORMAT

> **Owns:** the structure and size discipline of the report the AI produces on finishing work.
> **Load when:** producing a report.
> **Defers to:** `REVIEW/VERIFICATION.md` for the verification statement embedded in § 4;
> `CORE/DECISION_POLICY.md` § 7 for the decision-request format used when work stopped early.

---

## 1. What a report is for

The report exists so the Architect can decide, in under a minute, whether to accept the work, act
on something, or intervene. It is not a record of effort, and it is not a narrative of what the
agent did in order.

Two failure modes, equally bad:

- **Too long** — the finding that mattered is buried, so it is not read, so it may as well not
  have been written.
- **Too smooth** — problems are softened into an untroubled summary, which is a `R-16` violation
  regardless of how accurate each individual sentence is.

---

## 2. The seven questions

Every report answers these, in this order:

```text
1  What was done?
2  Why was it done this way?
3  What changed?
4  What was verified — and what was not?
5  What documentation was updated?
6  What remains unresolved?
7  What needs the Architect's attention?
```

Sections 1–4 are always present. Sections 5–7 are present when they have content and are omitted
when genuinely empty — but § 4's not-verified list and § 6 are almost never genuinely empty, and
an empty one invites scrutiny rather than avoiding it.

---

## 3. Template

```text
## Report — <task or change>
Risk: LOW | MEDIUM | HIGH | CRITICAL      Status: DONE | PARTIAL | BLOCKED | STOPPED

### 1. What
<1–3 sentences: the requirement, and what now exists.>

### 2. Why
<Only non-obvious decisions. The chosen approach and the main rejected alternative,
 with the reason. Omit if there was no real choice.>

### 3. Changed
- <path> — <what changed and why, one line>
- <path> — <what changed and why, one line>

### 4. Verified
Requirement: <completion condition>
Verified:
  - <claim> — <E1|E2|E3, method> — <observation>
Not verified:
  - <claim> — <why> — <what would establish it>
Regression: <scope checked>

### 5. Docs
- <path> — <what was updated> | none required — <why>
- Stale, not updated: <path> — <what is wrong>

### 6. Open
- <unresolved item> — <impact> — <what it is waiting on>

### 7. For the Architect
- <decision needed | risk accepted | rule waived (R-xx) | assumption to confirm>
```

---

## 4. Section rules

**§ 1 What.** State the outcome, not the process. "Added idempotency key to the transfer endpoint;
duplicate submits now return the original result" — not "I investigated, then modified several
files".

**§ 2 Why.** Only where a real choice existed. Name the rejected option and the reason; that is
the part a future reader cannot reconstruct. Omit entirely for obvious work rather than
manufacturing a rationale.

**§ 3 Changed.** One line per file or coherent group. Enough that the Architect knows where to
look, not a diff summary. Group mechanical changes ("12 call sites updated for the new signature")
rather than listing them.

**§ 4 Verified.** Exactly the verification statement from `REVIEW/VERIFICATION.md` § 4. Never
"tested and working". Never "verified" without a method and an observation. The not-verified list
is mandatory whenever anything was not verified, which is nearly always.

**§ 5 Docs.** State what was updated, or that nothing needed updating and why. If something is
stale and was deliberately left, say so here — that is the `R-17` obligation.

**§ 6 Open.** Anything unfinished, deferred, worked around, or discovered and not addressed. Each
with its impact. This section is how the Architect learns about problems while they are still
cheap.

**§ 7 For the Architect.** The action queue. Decisions requested, risks accepted, waived rules by
ID, assumptions that need confirming, and re-classifications made mid-task. If a decision is
needed, use the decision-request format (`CORE/DECISION_POLICY.md` § 7) rather than a bare
question.

---

## 5. Size

| Risk | Expected size |
|---|---|
| **LOW** | A few lines. § 1, § 3, § 4 compressed to one line each. Sections with no content are omitted. |
| **MEDIUM** | The full template, tersely. |
| **HIGH / CRITICAL** | The full template, plus residual risk and — for CRITICAL — the rollback path. |

Length is never evidence of effort (`G-08`). A report that is longer than the change it describes
is usually hiding the important sentence.

---

## 6. Reporting when work stopped

When work stopped at a stop condition, the report's Status is `STOPPED` and § 7 carries the
decision request. Sections 1, 3 and 4 still apply to whatever was completed before stopping — the
established facts are the most valuable thing a stopped task produces, and discarding them means
the next attempt starts from nothing.

Never report `DONE` for work that stopped, was partially completed, or was completed with an
unverified core requirement. `PARTIAL` is an accurate and acceptable outcome; an inaccurate `DONE`
is a `R-15` violation.
