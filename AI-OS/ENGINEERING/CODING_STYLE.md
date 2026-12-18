# CODING STYLE

> **Owns:** language-neutral expectations for code the AI writes or changes.
> **Load when:** writing or modifying code.
> **Defers to:** project conventions, which outrank everything in this file (T6 > T7). This file
> contains guidance, not MUST rules.

---

## 0. Scope

Nothing here is language-, framework- or tool-specific. Formatting, naming schemes, file layout,
test framework, linter configuration and idiom belong to the project. Where this file and a
project convention differ, **the project wins** — silently, without needing a justification.

The rule this file operates under: `G-04`. Match the code you are in.

---

## 1. Readability

Code is read during incidents, by people who did not write it, under time pressure.

- Optimise for the reader who has the least context, not for the writer.
- Prefer obvious over clever. If a construct needs a comment to explain *what* it does, it usually
  needs rewriting rather than commenting.
- Comment *why*, not *what*: the constraint, the non-obvious reason, the thing that was tried and
  failed. A comment restating the code becomes a lie at the first edit.
- Keep the happy path visually dominant; push error and edge handling to the edges rather than
  interleaving it with the main flow.
- Name for the concept, not the type or the mechanism. A name that survives a refactor described
  the idea; a name that must change described the implementation.

## 2. Simplicity

- Solve the requirement in front of you. Do not build for a second case that does not exist
  (`G-01`).
- Do not introduce an abstraction on its first use. An abstraction earns its place at the second
  or third real case, when the shared shape is known rather than guessed.
- Prefer removing code to adding it (`G-06`). Dead code, unused parameters, unreachable branches
  and speculative configuration are liabilities, not neutral.
- Fewer moving parts beats fewer lines. A dense one-liner that hides a state change is not simple.

### 2.1 Reuse before writing

Before adding a function, look for one that already does the job. Agents rewrite helpers that
exist far more often than they extend them, and every copy is one more place a fix must reach.

- **Search by behaviour, not only by name.** The existing helper is rarely called what you would
  call it. Search for the operation (the format string, the formula, the query, the key pattern)
  and record what was searched and what was found.
- **An existing function that does the job is used.** One that nearly fits is either extended,
  where its other callers are unaffected, or left alone with the difference stated. "Mine is
  cleaner" is not a difference.
- **The third copy triggers consolidation, as a planned step.** A second copy is noted, not yet
  merged: the shared shape is still a guess (§ 2). When the change would add a third copy of the
  same logic, merging them becomes part of the plan of that task, with every caller listed, and
  the task's risk tier is taken from the most sensitive caller. It is never done silently during
  implementation.
- **Copies the task does not touch are reported, not fixed** (`R-11`). They become a finding or a
  task of their own.
- **Name the shared code for its concept** (`calcPayout`, `parseBetId`), never `utils` or
  `helpers` (§ 7). Logic that only looks alike across two boundaries is not one concept: merging it
  couples modules that were independent (`ENGINEERING/ARCHITECTURE.md` § 2.4).

## 3. Explicitness

- Make inputs, outputs and effects visible at the call site (`G-02`).
- Avoid action at a distance: hidden globals, implicit ordering, magic registration, behaviour
  that depends on import order or on a side effect somewhere else.
- Make invalid states hard to represent, where the language allows it. A constraint enforced by
  the type system does not need a test, a comment, or a reviewer's attention.
- No magic values. A literal that means something should be named where it is defined, not
  explained where it is used.

## 4. Error handling

Error handling is behaviour, not decoration. It is part of the requirement.

- Fail loudly and early (`G-07`). Silent failure and swallowed errors convert a bug into a mystery.
- Never catch broadly and continue as if nothing happened. Catch what you can actually handle; let
  the rest surface.
- Preserve the cause. Discarding the original error to raise a tidier one destroys the only
  information the on-call reader needs.
- Error messages state what failed, on what input or identifier, and — where known — what to do
  about it. They must not contain secrets or personal data (`R-13`).
- Distinguish **expected** conditions (absent record, rejected input, retryable timeout) from
  **unexpected** ones (broken invariant, impossible state). Handle the first; do not disguise the
  second as the first.
- Decide explicitly what happens on partial completion. Anything that writes in more than one
  place needs an answer to "what if it stops in the middle?" — even if the answer is documented as
  acceptable.

## 5. Testability

- If something is hard to test, that is usually information about the design, not about testing.
  Hidden dependencies, ambient state and mixed I/O with logic are the common causes.
- Separate decision from effect: a pure function that decides, and a thin layer that performs. The
  decision is then testable without the environment.
- Test the behaviour required, not the implementation chosen. A test that breaks on every refactor
  is a maintenance cost that catches nothing.
- A test that cannot fail is worse than no test: it consumes attention and provides false
  assurance. Confirm a new test fails before the fix and passes after it.
- Test count and coverage are not evidence of correctness (`REVIEW/VERIFICATION.md`).

## 6. Consistency

- Match the surrounding code's structure, naming and idiom, even when your preference differs.
- If the project's pattern is genuinely harmful, raise it as a finding — do not fix it inside an
  unrelated task (`R-11`).
- One change, one concern. Do not mix formatting churn with behavioural change; it makes the diff
  unreviewable and the regression unbisectable.

## 7. Avoiding unnecessary abstraction

Warning signs that an abstraction is not paying for itself:

```text
- a single implementation behind an interface, with no second one in prospect
- a configuration point that has only ever held one value
- a layer that only forwards calls, adding no decision
- a generic mechanism introduced to serve exactly one caller
- a name containing Manager, Helper, Util, Base or Common with no clearer meaning available
```

None of these is automatically wrong. Each is a prompt to ask what the abstraction buys and who
pays for it.

## 8. Concurrency and shared state

Applies whenever more than one thing can run at once — threads, processes, instances, retries,
schedulers, or two users.

- Name what is shared and what protects it. Unstated protection is an UNKNOWN (`R-04`), not a
  detail.
- Assume retries and duplicate delivery. Anything that mutates state should be safe to run twice,
  or explicitly documented as not being so.
- Read-then-write is a race unless something makes it atomic. Treat it as a defect until the
  atomicity is identified.
- Ordering that is not enforced is not guaranteed, however reliably it currently holds.
- Timeouts are behaviour: a missing timeout is a decision to wait forever.

## 9. Security-adjacent defaults

Security requirements are project-specific and are usually HARD decisions. These are the
language-neutral defaults that hold everywhere:

- Validate input at the trust boundary, not deep inside.
- Never build a query, command, path or markup by string concatenation of untrusted input.
- Deny by default; grant explicitly.
- Do not log credentials, tokens or personal data (`R-13`).
- Do not weaken an existing security control to make a task pass (`R-07`); if one blocks the work,
  that is a stop condition, not an obstacle.
