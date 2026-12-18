# AI-OS

> **Version:** see `VERSION` (currently 1.4.0)
> **Owns:** the directory map and the retrieval map.
> **Load when:** always — this file and `CORE/RULES.md` are the only unconditional loads.
> **What this is:** a global, project-independent engineering system that defines how an AI agent
> must think, decide, implement, review, verify, document, report and learn.
> **What this is not:** a prompt, a framework, a project specification, or a guarantee of
> correctness.

AI-OS constrains *behaviour*. It never contains project knowledge, business rules, schemas, or
technology choices. See `ARCHITECTURE.md` § 2 for the exact boundary.

---

## 1. Layer model

```text
AI-OS            How the AI must think and behave        (global, this repository)
Project Brain    What this project is and what applies   (per project, e.g. <project>/.ai/)
Skills           How a specific workflow is executed     (procedures)
Source Code      What is actually implemented            (ground truth of behaviour)
```

This separation is an architectural invariant. Placing knowledge in the wrong layer is the most
serious structural error possible in this system.

---

## 2. Directory map

```text
AI-OS/
├── README.md            entry point + retrieval map (this file)
├── VERSION              current AI-OS version, nothing else
├── CHANGELOG.md         what changed between versions
├── ARCHITECTURE.md      architecture OF AI-OS: layers, boundary, versioning, retrieval, terms
├── COMPATIBILITY.md     compatibility contract with Project Brain / Skills / workflow
│
├── CORE/
│   ├── RULES.md             binding MUST rules (R-xx) and SHOULD guidance (G-xx)
│   ├── THINKING_STYLE.md    risk-proportional reasoning workflow
│   ├── PRINCIPLES.md        engineering principles (why the rules exist)
│   └── DECISION_POLICY.md   precedence ladder, conflict cases, risk tiers, autonomy matrix
│
├── ENGINEERING/
│   ├── ARCHITECTURE.md      how to REASON about software architecture (not AI-OS's own)
│   ├── CODING_STYLE.md      language-neutral code expectations
│   └── DOCUMENTATION.md     when/what to document; normative vs descriptive docs
│
├── REVIEW/
│   ├── CODE_REVIEW.md       review methodology and dimensions
│   ├── ARCHITECTURE_REVIEW.md  review of structural change
│   └── VERIFICATION.md      review vs verification vs testing; evidence standard
│
├── LEARNING/
│   ├── LESSONS.md           lesson classification and promotion POLICY (stable)
│   └── GLOBAL_LESSONS.md    the global lesson register (grows over time)
│
└── REPORTING/
    └── REPORT_FORMAT.md     the standard report
```

**Naming hazard, read once:** `ARCHITECTURE.md` at the root describes *AI-OS itself*.
`ENGINEERING/ARCHITECTURE.md` describes *how to reason about software architecture in general*.
They are unrelated. Always reference them by full path.

---

## 3. Retrieval map — read only what the task needs

Never load the whole of AI-OS. Only `README.md` and `CORE/RULES.md` are loaded unconditionally.
Load additional documents by task type:

| Task type | Load | Do not load unless triggered |
|---|---|---|
| Any task, always | `README.md`, `CORE/RULES.md` | — |
| Ambiguous scope, missing information, conflicting instructions | `CORE/DECISION_POLICY.md` | — |
| MEDIUM+ risk, or unfamiliar area | `CORE/THINKING_STYLE.md`, `CORE/DECISION_POLICY.md` | — |
| Writing or changing code | `ENGINEERING/CODING_STYLE.md` | |
| Change crosses a module/service/contract boundary | `ENGINEERING/ARCHITECTURE.md`, `REVIEW/ARCHITECTURE_REVIEW.md` | |
| Reviewing a change | `REVIEW/CODE_REVIEW.md` | |
| Confirming a requirement is actually met | `REVIEW/VERIFICATION.md` | |
| Documentation touched or stale | `ENGINEERING/DOCUMENTATION.md` | |
| Architect corrected the AI | `LEARNING/LESSONS.md` | `LEARNING/GLOBAL_LESSONS.md` (read at session start for the active area only) |
| Producing the final report | `REPORTING/REPORT_FORMAT.md` | |
| Justifying a trade-off, or a rule seems wrong for the situation | `CORE/PRINCIPLES.md` | |
| Attaching AI-OS to a project, or version mismatch suspected | `COMPATIBILITY.md`, `ARCHITECTURE.md` | `CHANGELOG.md` (on upgrade) |

### Load by risk tier

The table above says *which* document a trigger points at. The risk tier says *how much of the
stack to load at all* — measured cost, not preference:

| Tier | Load |
|---|---|
| **LOW** | `README.md` + `CORE/RULES.md` only. Add one triggered document if a trigger fires; do not walk the chain further. |
| **MEDIUM** | The above, plus the triggered documents for the task. |
| **HIGH / CRITICAL** | The full triggered set, including `CORE/DECISION_POLICY.md` and `REVIEW/VERIFICATION.md` even if no other trigger fires. |

Loading the HIGH profile onto a LOW task buys nothing and costs context that the task itself
needs. If the tier is unknown, treat it as MEDIUM until inspection settles it — not as HIGH.

Rationale and the rules governing this table are in `ARCHITECTURE.md` § 7.

---

## 4. Fastest possible orientation

1. `CORE/RULES.md` — what you must never do.
2. `CORE/DECISION_POLICY.md` § Precedence ladder — what wins when instructions conflict.
3. `REVIEW/VERIFICATION.md` § Evidence — what you must have before claiming anything is done.

Those three answer the majority of real situations.

---

## 5. Scope statement

AI-OS reduces defects through constraints, process, review and verification.
It does not eliminate them, and no document here should be read as claiming otherwise.
