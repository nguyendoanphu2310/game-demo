# LESSONS — project-specific lessons (LC-4)

> Answers: what has this project already taught the AI, so the same mistake is not made twice?
> Written by: `capture-lesson`. Not binding (LC-4); a binding rule goes to the Architect as LC-3.
> Routed from: `.ai/CONTEXT.md` § 2 (correction from the Architect).

```text
ID:          L-20261218-02
Class:       LC-4
Date:        2026-12-18
Trigger:     Task 2026121801 (API Gateway skeleton) was classified MEDIUM, then marked APPROVED by
             the AI itself, citing the Architect's "Làm API Gateway trước đi, làm cái khung trước".
             The plan was implemented and PR #3 opened before the Architect had seen the task file.
             Architect: "Anh chưa duyệt task, chưa thấy mặt mà em tự duyệt luôn à".
Root cause:  RC-4 — the autonomy matrix (AI-OS/CORE/DECISION_POLICY.md § 6: MEDIUM = Architect
             approves the plan before implementation) was read and then overridden by treating an
             instruction to build something as approval of a plan the Architect had not seen.
Correction:  An instruction to build X is the requirement, not plan approval. At MEDIUM and above the
             task file is shown to the Architect (link + AC list + key decisions) and stays PLANNED;
             status becomes APPROVED only after the Architect's reply to that shown plan. Only at LOW
             may the AI set APPROVED itself, and it says so.
Scope:       project:game-demo
Status:      active
```
