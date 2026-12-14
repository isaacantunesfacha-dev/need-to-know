# Testing

## Test Strategy
- **Unit and contract suite (`pnpm test`):** Node.js built-in test runner (`node --test tests/*.test.ts`) covering fail-closed access decisions, prompt-injection sanitization, chunk hash verification, SQLite vector isolation, and approval idempotency.
- **Type safety (`pnpm lint`):** `tsc --noEmit` across `src/`, `tests/`, and `scripts/`.
- **Live read-only parity (`pnpm check:live`):** Verifies `verifyAccess`, `ingestRecord`, `retrieveWithContext`, and `EditAccessPort` against a live Salesforce Developer Edition org (`minha-org-agentforce`) without mutating org data.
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
- Live parity checks must exit non-zero on missing fixtures, query failures, or mismatched decisions.
