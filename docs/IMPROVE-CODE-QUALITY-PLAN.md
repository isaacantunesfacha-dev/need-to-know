# Improve Code Quality Plan

## Context
- **Project:** `need-to-know` — fail-closed retrieval, trust layer, and human-approval harness for Salesforce CRM/RAG workflows, alongside the Salesforce proof harness (`GinaProof`).
- **Stack:** Node.js 24 (`--test`, TypeScript 7 type-checking), SQLite vector store, Salesforce REST/SOQL adapters, Apex/Visualforce validation harness.
- **Starting module:** Retrieval & Salesforce adapters (`src/retrieval/`, `src/adapters/`) plus the Salesforce proof controller (`GinaProofController`).

## Phase Status
| Phase | Skill | Status | Artifact | Date |
|---|---|---|---|---|
| 1 — Build the safety net | working-with-legacy-code | in-progress | TESTING.md + TECH-DEBT.md (GATE) | 2026-12-13 |
| 2 — Make the code readable | clean-code | in-progress | TECH-DEBT.md | 2026-12-13 |
| 3 — Apply named refactorings | refactoring-patterns | pending | TECH-DEBT.md | |
| 4 — Reduce complexity | software-design-philosophy | in-progress | TECH-DEBT.md | 2026-12-13 |
| 5 — Draw the architecture boundary | clean-architecture | in-progress | ARCHITECTURE.md | 2026-12-13 |
| 6 — Lock in the habits | pragmatic-programmer | in-progress | TECH-DEBT.md | 2026-12-13 |
| 7 — Make it survive production | release-it | in-progress | RELIABILITY.md | 2026-12-13 |
| 8 — Size for real load | system-design | deferred: current volume is single-org evaluation | ARCHITECTURE.md + RELIABILITY.md | |
| 9 — Get the data layer right | ddia-systems | deferred: multi-session concurrency tests pending | ARCHITECTURE.md | |
| Optional — Domain language | domain-driven-design | pending | ARCHITECTURE.md | |

## Key Decisions
| Date | Phase | Decision | Rationale |
|---|---|---|---|
| 2026-12-13 | 1 | Keep interactive demo, native Apex FLS tests, and live `need-to-know` parity checks strictly separated and explicitly labeled | Avoids persistent permission mutations during interactive runs while preventing confusion between simulated and live enforcement |
| 2026-12-13 | 4 | Do not cache authorization decisions across requests; consolidate per-request metadata reads only | Preserves live re-read guarantees after FLS or sharing revocation |
| 2026-12-13 | 6 | Centralize Salesforce REST configuration validation in `resolveSalesforceConfig` | Eliminates validation drift between reader and writer adapters |

## Next Actions
- [ ] Complete `GinaProofController` exception-path tests for write failure and post-rollback verification (owner: engineering)
- [ ] Consolidate `EntityDefinition` metadata lookup (`DurableId` + `KeyPrefix`) per `verifyAccess` invocation after REST vs CLI latency breakdown (owner: engineering)
- [ ] Add circuit-breaker and bounded retry policies for transient read failures on REST transport (owner: engineering)
