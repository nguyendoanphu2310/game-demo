# COMPATIBILITY

> **Owns:** the compatibility contract between an AI-OS version and the things that consume it.
> **Load when:** attaching AI-OS to a project, upgrading AI-OS, or when a project's declared
> AI-OS version differs from `VERSION`.
> **Defers to:** `ARCHITECTURE.md` § 5 for what each version bump means.

---

## 1. What AI-OS promises

AI-OS promises a **behavioural contract**, not an API. Concretely, an AI-OS version fixes:

1. The set and numbering of MUST rules (`R-xx`) and SHOULD guidance (`G-xx`).
2. The precedence ladder and the conflict-resolution outcomes.
3. The risk tiers and the human involvement required at each.
4. The definition of Review / Verification / Testing and the evidence standard.
5. The required sections of a report.
6. Document paths and the document ownership map.

Anything a project or skill relies on **outside that list** is relying on prose, and may change in
a PATCH.

---

## 2. What AI-OS does not promise

- It does not promise that an upgrade is safe to adopt without review.
- It does not promise that all projects using it are at the same version.
- It does not promise that project documents remain valid after a MAJOR bump.
- It does not promise correctness of any implementation. It constrains process only.

---

## 3. Declaring the version a project uses

Each project that consumes AI-OS records, in its own Project Brain, a line of the form:

```text
AI-OS: <version>   e.g. AI-OS: 1.0.0
```

Rules:

- If a project has no declared version, treat it as **unknown**, not as current. Do not assume
  compatibility; state the unknown and ask before relying on version-specific behaviour.
- The AI must not silently upgrade a project from one AI-OS version to another. Upgrading is an
  Architect decision.
- Where the project's declared version and the checked-out `VERSION` disagree, § 5 applies.

---

## 4. Compatibility with each consumer

### 4.1 Project Brain

AI-OS defines *that* a project needs its own knowledge layer and *what kind* of knowledge belongs
there (`ARCHITECTURE.md` § 2). It does **not** define the Project Brain's file names, directory
layout, or format — those belong to the project, and different projects may legitimately differ.

Consequence: a Project Brain restructure does not require an AI-OS change, and an AI-OS MINOR bump
does not require a Project Brain restructure.

A Project Brain is compatible with an AI-OS version when it can answer, in some file, every
question the precedence ladder asks of it: what is invariant, what is a locked decision, what is a
convention, and what the current state is. How it answers them is the project's choice.

### 4.2 Skills

Skills are procedures that execute under AI-OS, and they cite AI-OS by path and rule ID.
Therefore:

- A skill is compatible with the AI-OS MAJOR version it was written against.
- A MINOR bump may add obligations a skill does not yet mention; the skill remains valid, but is
  incomplete and should be revisited.
- A MAJOR bump invalidates any skill that cites a moved path, a removed rule ID, or a changed
  approval requirement. Such skills must be reviewed before use.

Skills must not restate AI-OS rules; they reference them. A skill that copies rule text will
silently diverge on the next AI-OS change, and is a defect regardless of version.

### 4.3 Project workflow

A project's workflow may sit at a lower autonomy level than AI-OS permits. That is allowed and
common: AI-OS defines the *ceiling* of autonomy policy, the project defines the *current* level.

A project may never grant itself more autonomy than AI-OS permits for a risk tier.

---

## 5. Version mismatch handling

| Situation | Required behaviour |
|---|---|
| Project declares the same MAJOR.MINOR as `VERSION` | Proceed. |
| Project declares an older PATCH | Proceed. Note it in the report if a cited clarification is involved. |
| Project declares an older MINOR | Proceed under the newer AI-OS, but do not treat newly added obligations as if the project had already agreed to them. Report the delta. |
| Project declares an older MAJOR | **Stop.** Report the delta and the migration impact from `CHANGELOG.md`. Do not upgrade the project unilaterally. |
| Project declares a newer version than `VERSION` | **Stop.** The checkout is stale. Do not guess the missing rules. |
| No declared version | Treat as unknown. Proceed only for LOW-risk work, and say in the report that the AI-OS version binding is unverified. |

---

## 6. Upgrade procedure

1. Read `CHANGELOG.md` from the project's declared version to the target version.
2. List every MAJOR entry and its migration impact.
3. For each, identify what in the project (documents, skills, workflow, autonomy level) is
   affected. Where nothing is affected, say so explicitly rather than omitting it.
4. Present the list to the Architect. Do not apply it first.
5. On approval, apply changes, then update the project's declared version in the same change.

An upgrade is a MEDIUM-risk change at minimum, and HIGH when it alters an approval requirement.

---

## 7. Vendored copies

A project may hold AI-OS as a **vendored copy** — the files physically present inside the project,
rather than referenced. § 6 says what to reason about when the version moves. This section says what
must be true of the copy itself.

### 7.1 A copy, never a fork

The vendored copy is **read-only inside the consuming project**. A change made there is a fork: it
applies to one project, is invisible to every other, and is lost at the next sync. Changes go to the
source, come back as a version bump, and arrive everywhere.

**Drift is silent.** An edited vendored file does not change `VERSION`, so the number still agrees
while the content no longer does. Nothing goes red. This is why the check below compares the tree
and not the version.

### 7.2 The source must know its consumers

A version bump has to reach every project holding a copy. "Every project" is not a list anyone can
reconstruct from the source repository — so the source keeps a **register** of which projects vendor
AI-OS, and at which version.

Without it, "update the consumers" depends on someone remembering, which is not a procedure. The
register lives in the source repository, not in `AI-OS/` — which projects consume AI-OS is a fact
about a particular deployment, not part of the portable artifact.

### 7.3 Syncing

```text
1  The source repository is the only place AI-OS is edited.
2  Copy the whole AI-OS tree into the consumer, overwriting. Do not merge by hand.
3  Verify the copy is byte-identical to the source — not that VERSION matches (§ 7.1).
4  Project documents that cite newly added material go in the SAME commit as the sync.
5  Update the register.
```

Step 4 is the one that bites. A project document citing a rule, category or path that its own
vendored copy does not yet contain is a dangling reference that looks valid: the ID is well-formed,
the file exists, and the entry simply is not there. Splitting the sync and the citation across two
commits leaves that state in history, and a reader who lands on the middle commit finds nothing
wrong except that the thing cited does not exist.

### 7.4 Verifying

Comparing `VERSION` proves only that someone wrote a number. Compare the trees:

```text
Any file present in one tree and not the other, or differing in content, is drift.
Report it — do not silently overwrite it, because a local edit is evidence somebody
needed something, and that need belongs in the source.
```

Do this before trusting a consumer's declared version, and after every sync.
