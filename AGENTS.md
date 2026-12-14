# Project continuity

This repository is the QR Generator project. Communicate with the user in Thai unless requested otherwise.

## Start every work session

1. Read `docs/STATUS.md` for the current phase, latest handoff, next actions, and unresolved decisions.
2. Read `docs/PLAN.md` for the goal, authorized scope, phase acceptance criteria, and decision log.
3. Read `docs/TASKS.md` and the latest entry in `docs/WORKLOG.md`.
4. Inspect the actual files and relevant changes before choosing work. Never infer implementation from a task marked done without evidence.
5. Briefly tell the user the current phase and the concrete work proposed for this session. Do not ask them to repeat context already recorded.

## Current authorization

On 2026-12-14 the user authorized publishing this workspace to GitHub with `dev`, `uat`, and `prod` branches. Develop on `dev`, promote changes by merging `dev` into `uat` and then `uat` into `prod`, and return to `dev` after promotion. See `docs/GIT_WORKFLOW.md` and `docs/STATUS.md` for the verified remote. This authorization does not deploy the application or close the code-review findings.

On 2026-11-18 the user authorized local development environment setup and initial application coding. Implement and test the Phase 1 foundation locally, keeping documentation current. Cloud infrastructure, paid services, and deployment are not part of this local task. Latest user instructions take precedence over these files.

## Engineering principles

Confirmed on 2026-11-19 (D-005): support phone, tablet and desktop through responsive, accessible design; prioritize OWASP security guidance; follow Clean Architecture. Read `docs/PLAN.md` quality principles and acceptance criteria before implementation.

Reaffirmed on 2026-11-23 (D-015): Reuse, Clean Architecture and OWASP are required together for every change, not just the current UI task.

- Preserve the accepted visual design when refactoring or extracting shared components (D-016, 2026-11-23). Reuse is not authorization to redesign. Verify the actual affected route, including direct load and client navigation, against the previous design; generic fixtures or unrelated pages alone are insufficient.
- Before adding or changing UI or logic, inspect existing components, use cases and adapters for reuse. Put shared behavior and design in a common owner with explicit props/variants; update all relevant consumers rather than copying implementations or patching each screen. Use `src/components/ui/select.tsx` for dropdowns. Keep abstractions proportional to actual reuse; do not combine unrelated business rules just because they look similar.
- Shared UI belongs in presentation and must not own domain rules, database access or authorization. Reuse domain validation and application contracts across entry points while enforcing trust boundaries and authorization on the server.
- Before handoff, review the changed scope for reuse/duplication, dependency direction and applicable security risks. Record concrete validation and untested items; a reusable component or successful build does not close the architecture/security backlog.

- Verify device/browser support against the recorded matrix; distinguish emulation from real-device checks and record untested coverage.
- Use versioned OWASP ASVS requirements for applicable security checks and OWASP Top 10 for risk review. Never claim certification or compliance from unverified controls or dependency scans alone.
- Keep business rules independent of React, Next.js, DOM and vendor libraries. Isolate rendering/export and future persistence/auth behind appropriate contracts; keep dependencies pointing inward and abstractions proportional to current needs.
- Review input validation, sensitive-data handling, negative cases and dependency risks for each relevant change. Keep secrets and future authorization on the server. Preserve the local-only scope until further authorization.

## During and at the end of work

- Keep stable task IDs. Statuses: TODO, IN_PROGRESS, BLOCKED, DONE, DEFERRED. Use BLOCKED only for a task with an explicit dependency or unresolved decision; keep independent work moving.
- Update `docs/TASKS.md` when a task starts, finishes, or changes state. DONE requires the stated acceptance criteria and concrete evidence.
- Record user decisions in `docs/PLAN.md` with date and rationale. Separate confirmed decisions from proposals and assumptions.
- After a meaningful milestone, before a handoff, and before ending a work session, update `docs/STATUS.md` and append to `docs/WORKLOG.md`: completed work, validation, changed files, unresolved items, and exact next actions.
- Use dates in Asia/Bangkok. A day with no work is not a completed session. Daily plans are provisional work sessions, not promised calendar deadlines.
- Keep `docs/STATUS.md` short. It is the entry point; PLAN owns scope and decisions, TASKS owns task status, WORKLOG owns history. Do not overwrite historical worklog entries to fit a new plan.
- If a linked companion Page is available, read it and its current guidance before editing. Mirror the current phase, completed work, next actions, and unresolved decisions there. Apply the Pages skill. Preserve user edits; reconcile explicit new user decisions before updating local records. If unavailable, finish local updates and record the pending Page synchronization honestly.
- Do not create a second companion Page when one already exists. Its ID and URL belong in `docs/STATUS.md`.
- Summarize what changed and what is next in Thai. Never report unrun tests as passing, estimates as commitments, or plans as implemented features.

## Continuity limits

These records support resuming in this workspace. They do not schedule background work or automatic daily notifications. Do not claim unattended work or automatic Page synchronization is enabled unless an actual automation has been configured and verified.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
