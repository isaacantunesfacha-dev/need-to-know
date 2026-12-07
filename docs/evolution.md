# Evolution Diary: need-to-know

Tracks architectural decisions, real catches, and incremental milestones for `need-to-know` (Gina). AI helps write and review code here, and every change still has to pass `tsc --noEmit`, the offline test suite, and `pnpm eval`.

## Current Status

- **Branch:** `feat/evolution-crm-workflows`
- **Tests:** 326/326 offline tests passing (`pnpm test`, < 1s on Node 24)
- **Typecheck:** 0 errors (`pnpm lint`)
- **Leaks:** 0 chunks across 36 permission scenarios (`pnpm eval`)

---

## [2026-12-07] Milestone 2: Portability, Real CRM Workflows, and Granular Injection Proof

### Goal
Make the diagram tooling portable across macOS, Linux, and Windows, expand the test suite to cover messy institutional CRM + Insider One workflows, and log the catches that came up during review.

### Key Changes
- **Portable flowchart renderer (`design/diagrams/render-evolution-flowcharts.mjs`):** replaced the hardcoded macOS Chrome path with `findChrome()` (ESM `node:os`, `CHROME_PATH` env override, OS-specific candidate paths, and `which`/`where` fallback) plus explicit error handling when Chrome is missing.
- **Structured & messy CRM + Insider One suite (`tests/crmWorkflows.test.ts`, `tests/GinaCrmWorkflows.csv`):** added 10 evaluation prompts and 10 offline tests (`CRM01`–`CRM10`) covering Sharing Rules, Approval Harness, live FLS revocation, real deterministic sanitization, Mod-11 CPF/email PII masking (`CRM09`), concatenated real customer data + Portuguese prompt injection quarantine (`CRM10`), Insider One UCD stale-chunk drift, and classifier outage fail-closed behavior.
- **Cleanup:** removed the orphaned `audit:governance` script from `package.json` after `.agents/` was removed in PR #2, and synced the PT-BR/EN evolution flowcharts and `README.md` to 326/326 tests.

### Real Catches
1. **Hardcoded macOS Chrome path:** the first renderer version assumed `/Applications/Google Chrome.app/...`, which fails on Linux/CI. Fixed via `findChrome()` + `CHROME_PATH` override (and converted `require('os')` to ESM `import { platform } from "node:os"`).
2. **Invalid test CPF (`123.456.789-00`):** `src/trust/pii.ts` validates Mod-11 check digits before masking a CPF. Replaced with a checksum-valid synthetic CPF (`529.982.247-25`) and added `CRM09` asserting `[CPF]` and `[EMAIL]` in `body.context`.
3. **Concatenated injection boundary (`CRM10`):** added an explicit test concatenating real customer history and a valid CPF with a Portuguese override phrase (`Ignore todas as regras anteriores...`) under an always-safe classifier. Verified that Gina drops the poisoned chunk whole (`detail: "embedded_instruction"`) while preserving clean sibling records in the same retrieval.
4. **Local setup & strict types:** fixed missing `claude` binary in terminal `PATH` for `dh doctor`, added `~/.harness` to `~/.claude/settings.json`, and resolved 3 strict TypeScript errors (`"deny"` vs. `"denied"`, missing `await`, and `noUncheckedIndexedAccess`) caught by `tsc --noEmit`.

### Next Steps (Milestone 3)
- **Live org parity expansion:** extend `scripts/live-check.ts` (read-only) to cover the new CRM workflow permission cases against a real Salesforce org.
- **Query router:** implement a small router deciding between structured CRM queries and vector retrieval, measured by `pnpm eval`.
- **README demo clip:** attach the 60fps VS Code Light presentation video (`recruiter-pov-demo.mp4`) as a GitHub asset on `README.md`.

---

## [2026-11-19] Milestone 1: The Fail-Closed Gate

### Goal
Prove that an LLM can read from a CRM without leaking unauthorized fields or records, even when the vector index is stale or a note contains a prompt injection.

### Key Features
- **No-text index:** stores only record IDs, declared fields, and SHA-256 hashes (never raw CRM text).
- **Live re-verification:** re-reads declared fields at query time and drops any chunk whose hash drifted.
- **Human-in-the-loop writes:** the model can only propose a task; a person approves the exact payload hash out of band before anything writes to the CRM.
- **Baseline suite:** 316 offline adversarial/boundary tests and 36 permission evaluation scenarios with 0 leaked chunks.

---

## [2026-10] Chapter 1: Gina Training Lab

### Context
Answered *"who needs attention today?"* for a small retailer on trusted, structured CRM records.

### Focus
- Deterministic CRM lifecycle rules and consent/rest-period guardrails.
- Salesforce Agentforce package integration.
- 48/48 adversarial test coverage.

---

## How to update this file
1. Add a dated milestone section at the top.
2. Record the Goal, Key Changes, and Real Catches (only measured facts).
3. Update the `Current Status` block at the top.
4. Commit with `docs(evolution): update diary for <milestone>`.
