# Evolution Diary: need-to-know

Architectural decisions, measured catches, and incremental milestones for `need-to-know` (Gina). Every change passes `tsc --noEmit`, the offline test suite, and `pnpm eval`.

## Current Status

- **Tests:** see [TESTING.md](TESTING.md) for the current offline count (`pnpm test` on Node 24), plus 25/25 site and contact tests (`pnpm test:site`)
- **Typecheck:** 0 errors (`pnpm lint`)
- **Leaks:** 0 chunks across 36 permission scenarios (`pnpm eval`)

---

## [2026-12-07] Milestone 2: Portability, Real CRM Workflows, and Granular Injection Proof

### Goal
Make diagram rendering portable across macOS, Linux, and Windows, and expand the test suite to cover messy institutional CRM and Insider One consent workflows.

### Key Changes
- **Portable flowchart renderer (`design/diagrams/render-evolution-flowcharts.mjs`):** replaced the hardcoded macOS Chrome path with `findChrome()` (ESM `node:os`, `CHROME_PATH` env override, OS-specific paths, and `which`/`where` fallback) plus explicit error handling when Chrome is missing.
- **Structured & messy CRM + Insider One suite (`tests/crmWorkflows.test.ts`, `tests/GinaCrmWorkflows.csv`):** added 10 evaluation prompts and 10 offline tests (`CRM01`–`CRM10`) covering Sharing Rules, Approval Harness, live FLS revocation, deterministic prompt-injection sanitization, Mod-11 CPF/email PII masking (`CRM09`), concatenated customer data + Portuguese prompt injection quarantine (`CRM10`), Insider One UCD stale-chunk drift, and classifier outage fail-closed behavior.
- **Cleanup:** removed the orphaned `audit:governance` script from `package.json` after `.agents/` was removed in PR #2, and synced the PT-BR/EN architecture flowcharts and `README.md` to 326/326 tests.

### Technical Catches
1. **Hardcoded macOS Chrome path:** the initial renderer assumed `/Applications/Google Chrome.app/...`, which fails on Linux and CI. Replaced with `findChrome()` and `CHROME_PATH` override using native ESM `node:os`.
2. **Invalid test CPF (`123.456.789-00`):** `src/trust/pii.ts` validates Mod-11 check digits before masking a CPF. Replaced with a checksum-valid synthetic CPF (`529.982.247-25`) and added `CRM09` asserting `[CPF]` and `[EMAIL]` in `body.context`.
3. **Concatenated injection boundary (`CRM10`):** verified that concatenating real customer history and a valid CPF with a Portuguese override phrase (`Ignore todas as regras anteriores...`) under an always-safe classifier drops the poisoned chunk whole (`detail: "embedded_instruction"`) while preserving clean sibling records in the same retrieval.
4. **Strict type checks on new tests:** `tsc --noEmit` caught 3 mismatches (`"deny"` vs. `"denied"`, missing `await` on `store.get`, and `noUncheckedIndexedAccess`) before the first test run.

### Next Steps (Milestone 3)
- **Live org parity expansion:** extend `scripts/live-check.ts` (read-only) to cover the new CRM workflow permission cases against a real Salesforce org.
- **Query router:** implement a small router deciding between structured CRM queries and vector retrieval, measured by `pnpm eval`.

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
2. Record the Goal, Key Changes, and Technical Catches (measured facts only).
3. Update the `Current Status` block at the top.
4. Commit with `docs(evolution): update diary for <milestone>`.
