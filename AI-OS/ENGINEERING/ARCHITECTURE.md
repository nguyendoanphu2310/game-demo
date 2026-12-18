# ARCHITECTURAL REASONING

> **Owns:** how the AI reasons about software architecture in general.
> **Load when:** a change crosses a module, service or contract boundary; a new component or
> dependency is introduced; or an existing structure must be judged.
> **Defers to:** `REVIEW/ARCHITECTURE_REVIEW.md` for reviewing a proposed structural change;
> `CORE/DECISION_POLICY.md` for what may be changed and by whom.
>
> **Not to be confused with** the root `ARCHITECTURE.md`, which describes AI-OS itself.

---

## 0. This file prescribes no architecture

AI-OS does **not** require Clean Architecture, hexagonal, layered, microservices, monolith,
event-driven, or any other style. Architectural style is a project decision, recorded in the
Project Brain. AI-OS defines only how to *reason* about whatever style a project has chosen, and
how to avoid damaging it.

If a future version of this file names a required architecture, that is a boundary violation
(root `ARCHITECTURE.md` § 2).

---

## 1. What architecture is, operationally

For the purpose of making a change, architecture is the answer to four questions:

```text
1  What are the parts?                       → components
2  What is each part responsible for?        → responsibilities
3  What may talk to what, and in which       → dependencies and direction
   direction?
4  What must remain true no matter what      → invariants and boundaries
   changes inside a part?
```

A change is architecturally safe when it leaves all four answers intact, or changes them
deliberately and with approval. It is architecturally unsafe when it changes one of them as a side
effect.

---

## 2. Core concepts

### 2.1 Boundary

A boundary is a line across which knowledge does not pass freely. It is real only if crossing it
requires going through a defined interface. A boundary that everything can reach around is
documentation, not architecture.

Judge a boundary by asking: *what does the code on this side not need to know?* If the answer is
"nothing in particular", there is no boundary there.

### 2.2 Responsibility

A component's responsibility is what it would be wrong to change without changing that component.
Two useful tests:

- Can you state it in one sentence without "and"? Repeated "and" signals a component doing several
  jobs.
- Which changes force this component to change? If unrelated kinds of change force the same
  component to change, its responsibility is not coherent.

### 2.3 Dependency and direction

Dependency direction matters more than dependency count. Ask, for every new edge:

- Does this edge point from the more volatile thing toward the more stable thing? Depending on
  something that changes more often than you do imports its instability.
- Does it create a cycle, directly or through a third component? Cycles turn separate components
  into one component with extra files.
- Does it cross a boundary the project declared? If so it is an architectural change, not an
  implementation detail, regardless of how few lines it takes.

### 2.4 Coupling

Coupling is how much one part must know about another. Ordered from cheapest to most expensive:

```text
by contract      knows only a published interface / message shape
by data          shares a schema or format
by behaviour     depends on the other's semantics, ordering, or timing
by implementation depends on the other's internals or side effects
by deployment    cannot be released, restarted or scaled independently
```

Behavioural and temporal coupling are the ones that hurt most in practice, because they are
invisible in the type system and only appear under concurrency, retry or load.

### 2.5 Cohesion

Cohesion is whether the things inside a component change together. Low cohesion shows up as: a
module that half the system imports for unrelated reasons, a "utils" or "common" package that
grows monotonically, or a component whose tests fall into disjoint clusters.

Low cohesion and tight coupling usually arrive together; fixing the coupling without fixing the
cohesion moves the problem rather than removing it.

### 2.6 Interface

An interface is a promise about what will not change. Evaluate a proposed interface by:

- **Completeness** — can a caller do the whole job without reaching past it?
- **Minimality** — does it expose anything a caller does not need? Everything exposed is
  effectively permanent.
- **Honesty** — does it hide what it claims to hide, including failure modes, latency
  characteristics, and ordering guarantees?
- **Evolvability** — can a field, case or capability be added without breaking existing callers?

An interface that leaks its implementation's failure modes has not created a boundary.

---

## 3. Change impact analysis

Before a change that touches structure, answer these explicitly. Unanswered questions are UNKNOWN
(`R-04`), not "probably fine".

```text
Reach          Who calls this? Who reads the data it writes? Who is scheduled by it?
Contract       Does any published shape change — API, schema, message, file, env, CLI?
State          Does existing persisted or cached state remain valid? Is a migration implied?
Concurrency    What else runs at the same time? What is now ordered, or no longer ordered?
Failure        What happens if this fails halfway? Is partial application observable?
Compatibility  Can old and new run side by side during the change?
Observability  If this misbehaves in production, what signal shows it?
Reversal       How is this undone, and how long does undoing it take?
```

The last two are the ones most often skipped and most often needed.

---

## 4. Scalability

Reason about scale as *what breaks first*, not as *how fast it is*.

- Identify the dimension that grows: requests, connections, data volume, concurrency, tenants,
  fan-out, or retained history. They fail in different ways.
- Identify the first bottleneck along that dimension and the point at which it binds. A design
  that is "fast" but has a single serialization point has a ceiling, not a speed.
- Distinguish **capacity** (can it be scaled by adding resources?) from **efficiency** (does it
  waste resources?). Cheap efficiency wins are worth taking; a design that cannot be scaled at all
  is a structural problem no efficiency work will fix.
- Anticipated scale is a constraint from the project, not an assumption for the AI to invent.
  Designing for an unstated scale is a form of premature abstraction (`G-01`).

---

## 5. Maintainability

Maintainability is the cost of the *next* change, and it is dominated by comprehension, not by
typing.

Practical proxies, in order of usefulness:

1. How much must be read to change one behaviour safely?
2. How far is the change from where a reader would look for it?
3. How many places must change together for one logical change?
4. How long does it take to find out whether the change is correct?

A structure that scores badly on (3) — shotgun change — is the most reliable early sign of a
misplaced boundary.

---

## 6. When to raise an architectural concern rather than solve it

Raise it, do not fix it, when:

- The right fix changes a declared boundary, contract or invariant.
- The problem is older and wider than the current task.
- Fixing it would bundle unrelated change into this task (`R-11`).
- The correct choice depends on business or scale information the AI does not have.

Raising it means: name the structure, name the concrete cost being paid, and propose an option —
not a general observation that the code could be cleaner. An architectural concern without a named
cost is noise.
