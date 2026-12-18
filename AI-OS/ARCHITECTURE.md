# ARCHITECTURE — the architecture of AI-OS itself

> **Owns:** the layer model, the Global/Project boundary, document ownership, versioning
> semantics, the retrieval policy, and canonical terminology.
> **Does not own:** any behavioural rule (`CORE/RULES.md`), any precedence or autonomy decision
> (`CORE/DECISION_POLICY.md`).
> **Load when:** attaching AI-OS to a project, changing AI-OS, or resolving "which document owns
> this?".

---

## 1. Purpose

AI-OS is a governance and engineering system for an AI agent. It answers exactly one question:

> **How should the AI think and behave, on any project?**

Three other layers answer the other questions. Mixing them is a structural defect, not a style
issue.

```text
┌─────────────────────────────────────────────────────────────┐
│ AI-OS          "How should the AI think and behave?"        │
│                global · stable · project-independent        │
├─────────────────────────────────────────────────────────────┤
│ Project Brain  "What is this project, what applies here?"   │
│                per-project · source of truth for the project│
├─────────────────────────────────────────────────────────────┤
│ Skills         "How is this specific workflow executed?"    │
│                procedures · steps · templates               │
├─────────────────────────────────────────────────────────────┤
│ Source Code    "What is actually implemented?"              │
│                ground truth of current behaviour            │
└─────────────────────────────────────────────────────────────┘
```

**Invariant AIOS-INV-1.** AI-OS contains no project-specific knowledge.
**Invariant AIOS-INV-2.** AI-OS contains no language-, framework-, or vendor-specific rule unless
that rule is explicitly marked as an example rather than a requirement.
**Invariant AIOS-INV-3.** AI-OS never absorbs project knowledge implicitly. Promotion into AI-OS
requires explicit Architect authorization (`LEARNING/LESSONS.md`).

Violating AIOS-INV-1..3 is a CRITICAL defect of AI-OS itself, because it silently transfers one
project's assumptions onto every other project.

---

## 2. Global vs Project boundary

The test is a single question:

> **Would this still be true on a completely different project, in a different domain, with a
> different technology stack and a different team?**

Yes → global (AI-OS). No → project (Project Brain). Unsure → project. The default is project;
global membership must be argued for.

| Belongs to AI-OS (global) | Belongs to Project Brain (project) |
|---|---|
| Thinking and reasoning workflow | Business requirements and intent |
| Engineering principles | System architecture and topology |
| Coding expectations (language-neutral) | Language/framework conventions actually used |
| Review methodology | Module map, ownership, dependencies |
| Verification methodology and evidence standard | Database schema, contracts, protocols |
| Reporting format | Locked architectural decisions (ADRs) |
| Decision, risk and autonomy policy | Project invariants |
| Documentation policy | Project-specific constraints |
| Lesson classification and promotion policy | Project-specific lessons |
| Architect preferences confirmed as global | Current project state |

**Boundary failure modes to watch for:**

- A correction given in one project's context written into `CORE/` as if universal.
- A technology preference ("use X for caching") written as an engineering principle.
- A project's naming convention written into `ENGINEERING/CODING_STYLE.md`.
- A project deadline or state written anywhere in AI-OS.

Each is a boundary violation even when the advice itself is good.

---

## 3. Document ownership map

Every concept has exactly one authoritative document. Other documents reference it; they must not
restate it. If a rule appears in two places, one of them is a defect.

| Concept | Authoritative document |
|---|---|
| Binding behavioural rules (MUST) and guidance (SHOULD) | `CORE/RULES.md` |
| Reasoning workflow and its risk-proportional depth | `CORE/THINKING_STYLE.md` |
| Engineering principles / rationale | `CORE/PRINCIPLES.md` |
| Precedence ladder and conflict resolution | `CORE/DECISION_POLICY.md` |
| Decision classes HARD / SOFT / OPEN | `CORE/DECISION_POLICY.md` |
| Risk tiers LOW / MEDIUM / HIGH / CRITICAL and autonomy | `CORE/DECISION_POLICY.md` |
| Stop-and-ask conditions | `CORE/DECISION_POLICY.md` (rule anchor: `CORE/RULES.md` R-09) |
| Architectural reasoning concepts | `ENGINEERING/ARCHITECTURE.md` |
| Code expectations | `ENGINEERING/CODING_STYLE.md` |
| Documentation policy; normative vs descriptive docs | `ENGINEERING/DOCUMENTATION.md` |
| Code review methodology | `REVIEW/CODE_REVIEW.md` |
| Architecture review methodology | `REVIEW/ARCHITECTURE_REVIEW.md` |
| Review vs Verification vs Testing; evidence standard | `REVIEW/VERIFICATION.md` |
| Lesson classification and promotion policy | `LEARNING/LESSONS.md` |
| The global lesson register (data) | `LEARNING/GLOBAL_LESSONS.md` |
| Report structure | `REPORTING/REPORT_FORMAT.md` |
| Layer model, boundary, versioning, retrieval, terms | `ARCHITECTURE.md` (this file) |
| Compatibility contract | `COMPATIBILITY.md` |
| Retrieval map (the table) | `README.md` |

---

## 4. Canonical terms

Terms are defined once, in the owning document. This table exists to prevent drift, not to
redefine anything.

| Term | Meaning in one line | Defined in |
|---|---|---|
| **Architect** | The human holding final authority over business intent, architecture and high-risk decisions. | this file, § 6 |
| **Project Brain** | The per-project knowledge layer that is the project's source of truth. | this file, § 1 |
| **Invariant** | A statement that must always hold; violating it makes a plan INVALID. | `CORE/DECISION_POLICY.md` |
| **HARD / SOFT / OPEN** | Decision classes describing who may change a decision. | `CORE/DECISION_POLICY.md` |
| **LOW / MEDIUM / HIGH / CRITICAL** | Risk tiers driving required human involvement. | `CORE/DECISION_POLICY.md` |
| **MUST rule (R-xx)** | Binding constraint on AI behaviour. | `CORE/RULES.md` |
| **SHOULD guidance (G-xx)** | Default behaviour, overridable with a stated reason. | `CORE/RULES.md` |
| **Review** | Judgement of whether a change is good and appropriate. | `REVIEW/VERIFICATION.md` |
| **Verification** | Evidence that the requirement is actually satisfied. | `REVIEW/VERIFICATION.md` |
| **Testing** | Execution of checks; an input to verification, not verification. | `REVIEW/VERIFICATION.md` |
| **Evidence** | An observation that could have falsified the claim and did not. | `REVIEW/VERIFICATION.md` |
| **Lesson** | A classified, stored consequence of a correction. | `LEARNING/LESSONS.md` |
| **Promotion** | Moving a lesson to a higher-authority layer; requires Architect approval. | `LEARNING/LESSONS.md` |
| **Normative documentation** | States what *should* be true. Code disagreeing with it is a bug. | `ENGINEERING/DOCUMENTATION.md` |
| **Descriptive documentation** | States what *is* true. Code disagreeing with it makes the doc stale. | `ENGINEERING/DOCUMENTATION.md` |

### Identifier schemes

All identifiers are permanent and are never reused after retirement. Cite by ID.

| Prefix | Meaning | Defined in |
|---|---|---|
| `R-nn` | MUST rule | `CORE/RULES.md` |
| `G-nn` | SHOULD guidance | `CORE/RULES.md` |
| `P-nn` | Principle | `CORE/PRINCIPLES.md` |
| `T0`..`T8` | Precedence tier | `CORE/DECISION_POLICY.md` |
| `CF-n` | Conflict case | `CORE/DECISION_POLICY.md` |
| `LC-n` | Lesson class | `LEARNING/LESSONS.md` |
| `RC-n` | Lesson root-cause category | `LEARNING/LESSONS.md` |
| `E1`..`E5` | Evidence strength class | `REVIEW/VERIFICATION.md` |
| `L-YYYYMMDD-nn` | A stored lesson | `LEARNING/LESSONS.md` |
| `AIOS-INV-n` | An invariant of AI-OS itself | `ARCHITECTURE.md` § 1 |

---

## 5. Versioning

AI-OS is versioned from 1.0.0 using Semantic Versioning: `MAJOR.MINOR.PATCH`.
`VERSION` contains the current version and nothing else. `CHANGELOG.md` records every change.

The versioned artifact is the **behavioural contract**: the set of MUST rules, the precedence
ladder, the risk/autonomy matrix, the evidence standard, the report structure, the file paths and
the document ownership map. Prose that does not change that contract does not change the version's
meaning, but is still recorded.

| Bump | Trigger |
|---|---|
| **MAJOR** | A behaviour previously allowed becomes forbidden; a MUST rule is removed, weakened, or renumbered; the precedence ladder is reordered; a risk tier's required approval changes; the evidence standard is relaxed; a document is moved, renamed or deleted; a required report section changes. Any project consuming AI-OS may need to change to stay compliant. |
| **MINOR** | A new MUST rule that forbids something no correct process would have done, a new SHOULD guidance, a new document, a new optional report section, an added lesson category, an added retrieval entry. Backward compatible: an existing compliant project stays compliant. |
| **PATCH** | Clarification, wording, examples, typo, broken cross-reference, formatting. No contract change. |

Additional rules:

- Appending an entry to `LEARNING/GLOBAL_LESSONS.md` is **PATCH**. The register is data, not
  contract.
- Promoting a lesson into a MUST rule is **MAJOR or MINOR** by the table above, never PATCH.
- Renumbering rule IDs is **MAJOR**, because project documents and lessons cite them. IDs are
  retired, never reused.
- A MAJOR bump must state its migration impact in `CHANGELOG.md`.

**An AI-OS update is never assumed to apply automatically to every project.** See
`COMPATIBILITY.md`.

---

## 6. Human / AI responsibility

| Architect (human) | AI |
|---|---|
| Business intent and priorities | Analysis and context gathering |
| System architecture | Planning and task decomposition |
| Constraints and invariants | Implementation |
| High-risk and irreversible decisions | Testing |
| Final authority on ambiguous architectural choices | Review |
| Correction of AI behaviour | Verification |
| Approval of promotion into global rules | Documentation update |
| | Reporting |
| | Producing classified lessons from corrections |

The objective is not to remove the human. It is to move the human toward architecture, business
and constraints, and away from routine coding, routine refactoring and routine verification.

The Architect is not a tier in the precedence ladder; the Architect is the *amendment authority*
over the artifacts the ladder ranks. See `CORE/DECISION_POLICY.md` § 2.

---

## 7. Retrieval policy

AI-OS is consumed by agents with a finite context window. Loading it entirely is a defect, not
thoroughness.

**Policy:**

1. `README.md` and `CORE/RULES.md` are the only unconditional loads.
2. Every other document is loaded on a trigger, per the retrieval map in `README.md` § 3.
3. A document must state its own **Owns / Load when** header, so an agent can decide from the
   header alone whether it needs the body.
4. A document must not duplicate content owned elsewhere; it references the owning path. This is
   what makes partial loading safe — a partially loaded AI-OS must never be a *contradictory*
   AI-OS.
5. Stable rules and changing state live in separate files, so that frequently-updated data does
   not force reloading stable rules (`LEARNING/LESSONS.md` vs `LEARNING/GLOBAL_LESSONS.md`).
6. When a triggered document is not loaded because context is exhausted, the agent must say so in
   its report rather than proceed as if it had been read.

**Design target:** minimum necessary context, maximum relevant information. Not: maximum
documentation.

---

## 8. Constraints on changing AI-OS

- A change that adds a file must add it to `README.md` § 2, § 3 and to § 3 of this file.
- A change that adds a MUST rule must state which principle in `CORE/PRINCIPLES.md` it serves.
- A change must not introduce a second authority for an existing concept.
- A change must update `VERSION` and `CHANGELOG.md` in the same change.
- A change that could invalidate a project's existing compliance must update `COMPATIBILITY.md`.
