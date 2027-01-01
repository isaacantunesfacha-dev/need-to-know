# Testing

## Test Strategy
- **Unit and contract suite (`pnpm test`):** Node.js built-in test runner (`node --test tests/*.test.ts`) covering fail-closed access decisions, prompt-injection sanitization, chunk hash verification, SQLite vector isolation, and approval idempotency.
- **Type safety (`pnpm lint`):** `tsc --noEmit` across `src/`, `tests/`, and `scripts/`.
- **Live read-only parity (`pnpm check:live`):** Verifies `verifyAccess`, `ingestRecord`, `retrieveWithContext`, and `EditAccessPort` against a live Salesforce Developer Edition org without mutating org data.
- **Apex safety net (`GinaProofControllerTest`, `GinaProofReadTest`):** Validates Visualforce state transitions, rollback verification, `WITH USER_MODE` CRUD/FLS denial, and post-edit fingerprint invalidation.

## Safety Net Map
| Module | Pinned behaviors | Test files | Gaps |
|---|---|---|---|
| `src/retrieval/verifyAccess.ts` | Fail-closed allow/deny, 4-check gate, audit-failure denial, deadline abort, input validation | `tests/adversarial.test.ts` (A01–A30) | Per-user OAuth end-user context outside integration-user `WITH USER_MODE` |
| `src/retrieval/retrieveWithContext.ts` | Live re-fetch hash match, allowlist enforcement, nonce envelope, over-fetch budget | `tests/adversarial.test.ts` (C/E suites) | Real LLM generation behavior under adversarial chunks |
| `src/trust/` | Known injection patterns, invisible characters, benign false-positive control | `tests/trust.test.ts`, `tests/pii.test.ts`, `reports/eval.json` | Heldout detector recall is `24/80` on unseen hostile inputs (`docs/evaluation.md`) |
| `src/adapters/salesforceConfig.ts` | HTTPS `*.salesforce.com` host check, credential-free URL, API version format | `tests/salesforceConfig.test.ts`, `tests/approval.test.ts` | Retry/circuit-breaker wrapper not yet implemented for REST |
| `src/adapters/salesforceAccessPort.ts` | `EntityDefinition`, `UserEntityAccess`, `UserFieldAccess`, `UserRecordAccess` query invariants | `scripts/live-check.ts` | Double `EntityDefinition` lookup per `verifyAccess` call |
| `src/approval/harness.ts` | Approval token binding, expiration, single-writer idempotency tag | `tests/approval.test.ts` | Cross-process concurrent task-creation tests |
| `GinaProofController` | Valid approval + rollback, rejection, consent withdrawal, expiry, replay guard, 3-stage access trace | `GinaProofControllerTest` | Cross-session concurrent approval contention; simulated vs live FLS in UI |
| `GinaProofReadTest` | 50+1 read FLS revocation, `WITH USER_MODE` CRUD denial, reassignment, bulk hashing | `GinaProofReadTest` | Concurrent transaction isolation in Apex |

## Characterization Backlog
- [ ] Heldout prompt-injection dataset expansion and classifier robustness (high risk, P1)
- [ ] Cross-session concurrent approval serialization tests (medium risk, P1)
- [ ] Multi-viewport mobile accessibility verification on real iOS Safari + VoiceOver (medium risk, P2)

## CI Gates
- `pnpm run lint` (`tsc --noEmit`) must exit `0`.
- `pnpm test` (`node --test tests/*.test.ts`) must pass 100% with 0 skipped assertions.
- `pnpm test:site` checks the site, contact flow and public build.
- `pnpm eval` must pass all hard and regression gates (`0` leakage, `100%` detail accuracy, `100%` seen TPR, baseline regression checks).
- Live parity checks must exit non-zero on missing fixtures, query failures, or mismatched decisions.

## Recorded Verification Results

### Offline TypeScript Suite (`need-to-know/`)
- **Type check (`pnpm run lint`):** `tsc --noEmit` exited `0`.
- **January 1, 2027, Node 24:** `pnpm test` passed 337/337 core tests. `pnpm test:site` passed 26/26 site and contact tests, including validation of the cover evidence. Each suite reported zero failures and zero skips.
- **Evaluation harness (`pnpm eval`):** `36` scenarios — `0` leakage, `57/57` (`100.0%`) detail accuracy, `19/19` (`100.0%`) availability, `100.0%` seen TPR (`85` hostile), `0.0%` seen FPR (`65` benign), `30.0%` (`24/80`) heldout TPR, `0.0%` heldout FPR (`80` benign); all `7/7` gates passed (`3` hard, `4` regression).

## Historical Salesforce checks

These runs used a Salesforce development environment. They are separate from the offline checks above. The Agentforce results describe the Portuguese specification in the companion lab.

### Live Read-Only CLI Parity (`pnpm check:live`, `sf` CLI transport)
Executed read-only against the development org (`30000 ms` per-step deadline, zero org writes): **`20/20` checks matched**.
- **Part 1 — Module 2 (`verifyAccess`, `11/11`):** admin allow, nonexistent field (`field_unreadable`), unknown user (`access_check_error`), `1 ms` deadline (`timeout`), cross-object record ID (`object_mismatch`), restricted user allow (`Account.Name + Industry`), FLS denial (`AnnualRevenue` -> `field_denied`), object denial (`Opportunity` -> `entity_denied`), and private-object ownership sharing on `Gina_Private_Note__c` (own note allow, admin-owned note -> `record_denied`, admin reads hidden note allow).
- **Part 2 — Module 1 (`ingest -> retrieve`, `7/7`):** `WITH USER_MODE` ingest of `Account (Name, Industry)`, admin live re-read + hash match allow, tampered hash rejection (`stale_chunk`), undeclared-field allowlist rejection (`undeclared_field`) with `0` org queries, restricted user live retrieve allow, and nonexistent field live-read throw. (Embedder and vector index remain simulated in this harness.)
- **Part 2b — Module 5 (`EditAccessPort`, `2/2`):** admin `HasEditAccess=true` and restricted user `HasEditAccess=false` on `Account` (read-only; no Task created).

### Org-Demo Apex Verification
- **Permanent deploy (production scope only):** Deployed `GinaProofController`, `GinaProofControllerTest`, and `GinaProof` (`checkOnly: false`, `3/3` components, `0` errors; temporary `GinaProofReadTest` and `GinaProofRevenue` excluded). `GinaProofControllerTest` passed `5/5` (`GinaProofController` coverage `87.18%`, `102/117` lines).
- **Permanent Apex test suite:** Passed all `22` permanent test methods across `4` classes (`GinaProofControllerTest` `5/5`, `GinaRulesTest` `7/7`, `GinaActionsTest` `5/5`, `GinaJourneyTest` `5/5`; `0` failed, `0` skipped; CLI summary reported `testsRan: 23, passing: 23`). Coverage: `orgWideCoverage: 95%`, `testRunCoverage: 96%` (`415/433` lines).
- **Check-only `--dry-run` validation (full `org-demo/force-app`):** (`checkOnly: true`, `5/5` components, `0` errors) confirmed `GinaProofReadTest` and `GinaProofRevenue` are not permanently installed (`state: Created` in dry-run) and passed `32/32` Apex tests (`GinaProofControllerTest` `5/5`, `GinaProofReadTest` `10/10`, `GinaRulesTest` `7/7`, `GinaActionsTest` `5/5`, `GinaJourneyTest` `5/5`).

### Agentforce Authoring Bundle & NGT
- **Authoring bundle publish & activation:** The CRM-only `Gina` bundle from `gina-training-lab/salesforce` validated (`success: true`), published as `BotVersion v7` (`GenAiPlannerBundle:Gina_v7`, `AiAuthoringBundle:Gina_7`), and activated (`v7` Active, `v1`–`v6` Inactive) without overwriting `Gina_v6` or the `v6`-pinned `AiTestingDefinition` records (`GinaPresalesSDR`, `GinaOwnerTaskWrite`) or `Gina_Private_Note__c`.
- **Agentforce Studio NGT (`GinaCRM`):** Executed live against `Gina v7` (`--test-runner agentforce-studio`, `status: SUCCESS`, `<subjectVersion>v7</subjectVersion>`). All `5/5` cases passed `Response Evaluation` (`3.0` on live Apex CRM list query; `5.0` on the remaining `4` cases) and matched `10/10` exact `actualValue == expectedValue` assertions across `Subagent Evaluation` (`customer_care`, `off_topic`, `Prompt_Injection`) and `Action Evaluation`. Note: `sf` CLI `2.154.4` human output prints `Passing Test Cases: 0 / Failing Test Cases: 5` because the Agentforce Studio API omits a `status` key on subagent and action evaluators, even though raw JSON confirms `10/10` exact matches and `5/5` response passes.
