# DOCUMENTATION

> **Owns:** the documentation policy, and the **normative vs descriptive** distinction that
> resolves documentation-versus-code conflicts.
> **Load when:** a change affects documented behaviour, documentation appears stale, or
> documentation and code disagree.
> **Defers to:** `CORE/DECISION_POLICY.md` § 3 case CF-6, which applies this file's classification.
> AI-OS does not define which documentation files a project has; that is a project decision.

---

## 1. What documentation is for

Documentation exists so that a person or agent with no access to the original conversation can
make a correct decision. That is the only test that matters. Documentation that restates what the
code already says fails it, and then decays into a false statement.

Three things are worth writing down, because none of them are recoverable from the code:

```text
1  INTENT     what this must achieve, and for whom
2  CONSTRAINT what must remain true, and why it was decided
3  SHAPE      where things live and how they connect, at a level the code cannot show
```

Everything else is usually better read from the source.

---

## 2. Normative vs descriptive

Every document is one or the other. Classifying it is what makes conflicts resolvable.

| | **Normative** | **Descriptive** |
|---|---|---|
| States | what *should* be true | what *is* true |
| Typical content | invariants, locked decisions, requirements, contracts, policies | system map, module map, current state, runbooks, generated references |
| Authority vs code | **higher** — code that disagrees is a bug | **lower** — code that disagrees means the document is stale |
| When code disagrees | report a defect; do not edit the document to match the code | update the document |
| Changing it | requires the owner's decision (usually the Architect) | routine maintenance |

**If a document's class is unclear, treat it as normative and escalate.** The failure of treating
a normative document as descriptive is silent: the AI "fixes" the documentation, the invariant
disappears from the record, and nobody learns the code violated it.

The classification is a property of the document, not of the sentence. A system map that happens
to state a rule does not become normative; that rule belongs in a normative document.

---

## 3. When documentation must be updated

Update in the same change as the code, not afterwards:

| Trigger | Update |
|---|---|
| A published contract changed — API, schema, message, event, config, CLI | The document that defines that contract |
| A component was added, removed, renamed, or its responsibility changed | The map of components |
| A new constraint that future work must respect was established | The normative constraints document |
| A decision was made that closes off alternatives | The decision record |
| Setup, operation or recovery steps changed | The runbook or setup document |
| Documented behaviour became false | That document |

Do **not** update documentation for: internal refactoring with no external effect, changes fully
described by the code, or transient state.

**Deferred updates.** If updating documentation is genuinely out of scope, the staleness is
reported (`R-17`). An undocumented stale document is worse than a missing one, because it is
trusted.

---

## 4. Source of truth

```text
Behaviour now         → the source code
What must be true     → normative documentation
Where things are      → descriptive documentation
What was decided,     → the decision record
  and what was rejected
```

Two consequences that matter in practice:

- **A conversation is not a source of truth.** A decision that exists only in a session is lost at
  the end of it. If it is worth relying on later, it goes into a file (`P-10`).
- **Session or tool memory is not a source of truth either.** It is an accelerator; the file is
  the record.

---

## 5. Avoiding stale documentation

- Prefer fewer documents that are maintained to many that are aspirational.
- Do not duplicate a fact across documents. Reference the owner. Duplicated facts diverge, and the
  reader cannot tell which copy is current.
- Do not copy code into documentation unless it is the contract itself. Copied examples rot
  invisibly.
- Write the *reason*, not the mechanics, where the mechanics are visible in the code. Reasons age
  far more slowly.
- Date and attribute anything time-bound, so a later reader can judge whether it still applies.
- When you find a stale document while doing something else: report it. Fixing it inside an
  unrelated task violates `R-11`; ignoring it violates the spirit of `R-17`.

---

## 6. Writing standard

- State the decision first, then the reasoning. A reader looking for the answer should not have to
  read the argument.
- Prefer a table or list over a paragraph when the content is a set of cases.
- Be specific enough to be falsifiable. "Handles errors gracefully" cannot be checked and cannot
  be wrong; "returns 409 and does not modify state on version mismatch" can be both.
- Record what was rejected and why, alongside what was chosen. That is the part a future reader
  cannot reconstruct.
- Keep it short enough to stay true. Every sentence is a maintenance obligation.
