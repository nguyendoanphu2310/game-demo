# GLOBAL LESSONS — register

> **Owns:** the stored global lessons (classes LC-1 and LC-2). This file holds **data**, not policy.
> **Load when:** starting work in an area a lesson covers, or reviewing a promotion proposal.
> **Policy lives in** `LEARNING/LESSONS.md`. Do not restate it here.

---

## Status

**Empty by design.**

AI-OS 1.0.0 ships with no global lessons. There is no history to draw them from, and inventing
plausible ones would be fabrication (`R-03`) presented as accumulated experience — precisely the
failure this register exists to guard against.

Entries appear here only through the promotion process
(`LEARNING/LESSONS.md` § 6), which requires explicit Architect authorization in every case.

---

## Why this file is separate from `LESSONS.md`

`LESSONS.md` is a stable contract: the classification, the pipeline, the promotion gate. This file
grows over time. Keeping them apart means an agent can load the policy without loading the
register, and appending a lesson does not touch a contract file (root `ARCHITECTURE.md` § 7).

Appending an entry here is a **PATCH** to AI-OS (root `ARCHITECTURE.md` § 5).

---

## Format

Each entry uses the lesson record format defined in `LEARNING/LESSONS.md` § 5. Entries are ordered
newest first. IDs are permanent; retired entries stay in place with `Status: retired (<reason>)`.

```text
### L-<YYYYMMDD>-<nn> — <short title>

ID:          L-<YYYYMMDD>-<nn>
Class:       LC-1 | LC-2
Date:        <YYYY-MM-DD>
Trigger:     <what happened>
Root cause:  <RC-n> — <specific cause>
Correction:  <what should happen instead>
Scope:       global
Status:      active
Authorized:  <Architect, YYYY-MM-DD>
Evidence:    <occurrences that justified promotion>
```

`Authorized` and `Evidence` are required for every entry in this file and are what distinguish a
promoted lesson from an assumption.

---

## Entries

*(none)*
