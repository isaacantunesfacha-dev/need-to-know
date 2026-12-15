# Reliability

## Integration-Point Audit
| Dependency | Timeout | Circuit breaker | Bulkhead | Retry policy | Status |
|---|---|---|---|---|---|
| Salesforce REST SOQL (`createRestSoqlRunner`) | Enforced via `AbortSignal` (`DEFAULT_ACCESS_TIMEOUT_MS` / `DEFAULT_SOURCE_TIMEOUT_MS`) | None | None | None (fail-closed immediately) | Partial — add bounded retry for transient 5xx/timeouts on reads + circuit breaker |
| Salesforce CLI (`createSfCliRunner`) | Enforced via `execFile` signal (`SF_CLI_TIMEOUT_MS = 30000`) | None (dev-only) | Single child process per query | None | Acceptable for local evaluation |
| Salesforce Task REST Writer (`createTaskWriter`) | Caller `AbortSignal` | None | None | None (do not auto-retry writes without idempotency key check) | Partial — `findOpenTask` + `#tag` provides pre-check |
| Ollama Embedder / Classifier | Loopback-only host guard + caller deadline | None | Local process | None | Acceptable for local evaluation |

## Query & Resource Findings
- `createAccessPortFromQuery` executes four parallel checks in `verifyAccess` (`entityReadable`, `recordBelongsTo`, `fieldsAccessible`, `recordReadable`), issuing up to 6 SOQL queries (`EntityDefinition` is queried twice). Over `sf` CLI, cold-start process spawning adds 2–9s per query; latency should be benchmarked on REST before introducing per-request metadata coalescing.
- `UserEntityAccess` / `UserFieldAccess` / `UserRecordAccess` queries filter by exact `DurableId` or `(UserId, RecordId)`, bounded to single rows (`rows.length === 1`), preventing unbounded result sets.

## Health Checks & Metrics
- Audit entries record `decision`, `reason`, `detail`, `userId`, `recordId`, and monotonic `latencyMs`.
- `scripts/eval.ts` outputs `reports/eval.json` tracking leakage count, detail accuracy, availability, estimated context tokens, and seen vs. heldout detector TPR/FPR.

## Deploy vs Release
- Salesforce `org-demo` separates permanent Visualforce/controller metadata (`GinaProof`, `GinaProofController`, `GinaProofControllerTest`) from validation-only security test artifacts (`GinaProofReadTest`, `GinaProofRevenue`), ensuring temporary read-test permission sets are never left installed permanently.
