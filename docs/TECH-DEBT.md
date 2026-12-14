# Technical Debt

## Debt Ledger
| Item | Location | Type | Risk | Effort | Priority | Status |
|---|---|---|---|---|---|---|
| Heldout injection detector misses 56/80 unseen hostile inputs | `src/trust/` (`reports/eval.json`) | Coverage / Security | High | High | P1 | Open |
| Double `EntityDefinition` SOQL lookup per `verifyAccess` call | `src/adapters/salesforceAccessPort.ts` | Performance | Medium | Low | P1 | Open |
| Missing retry/backoff & circuit breaker on REST transport | `src/adapters/salesforceAccessPort.ts` | Reliability | Medium | Medium | P1 | Open |
| Visualforce `GinaProof` page lacks full WAI-ARIA `tablist` arrow navigation & real-device VoiceOver check | `org-demo/.../GinaProof.page` | Accessibility | Medium | Low | P2 | Open |
| Cross-session concurrent approval race not covered by Apex tests | `org-demo/.../GinaProofController.cls` | Concurrency | Medium | Medium | P1 | Open |
| Duplicated `SalesforceConfig` validation between reader and writer | `src/adapters/salesforceConfig.ts` | DRY / Security | Medium | Low | Done | Closed |

## Smell Inventory
| Smell | Location | Refactoring | Status |
|---|---|---|---|
| Duplicated config validation & missing URL-credential guard in writer | `src/adapters/salesforceApproval.ts` | Extract `resolveSalesforceConfig` | Done |
| Unhandled post-rollback SOQL query outside `try` block | `GinaProofController.cls` | Move post-rollback verification query inside `try` | Done (pending org deploy) |
| Invalid `aria-current=""` via `toggleAttribute` and non-44pt nav targets | `GinaProof.page` | Explicit `aria-current="page"` + `min-height: 44px` + mobile stacked rows | Done (pending org deploy) |
| Redundant `EntityDefinition` query across `entityReadable` & `recordBelongsTo` | `src/adapters/salesforceAccessPort.ts` | Consolidate entity metadata fetch per request | Open |

## Sprout / Wrap Register
- `src/adapters/salesforceConfig.ts`: shared config boundary extracted alongside existing `salesforceAccessPort.ts` and `salesforceApproval.ts`.

## Debt Budget & Broken-Windows Policy
- Every security or evidence-integrity defect (fail-open checks, untracked query failures, mismatched simulation labels) is treated as a broken window and fixed before release.
- New adapters must reuse shared contract validators (`src/retrieval/validate.ts`, `src/adapters/salesforceConfig.ts`) rather than duplicating regex or URL checks.

## Adopted Conventions
- **Fail-closed defaults:** invalid inputs, timeouts, ambiguous rows, and missing audit writes always resolve to `deny` or non-zero exit status.
- **No silent authority:** simulated UI demos must state their boundary explicitly alongside native Apex and live CRM verification.
