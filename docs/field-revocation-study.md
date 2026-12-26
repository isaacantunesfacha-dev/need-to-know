# A successful query can still contain a denial

December 18, 2026 · Offline study · Fictional records

A rep asks for an account name. The first call returns the name. We revoke field access, keep the same user and gateway session, then repeat the exact query. What would a reviewer see?

| Observation | First read | Second read |
|---|---|---|
| Tool status | OK | OK |
| Field permission | Allowed | Revoked |
| Data returned | Fictional account name | Empty context and no chunks |
| Field denial | None | One `fls_denied` decision |
| Tool refusal | None | None |

The tool completed both searches. The access check filtered the second result. A dashboard that counts only failed tool calls would miss the change. Counting it as a failed tool call would misrepresent a successful search.

## What to review

For a quote waiting on a customer reply, ask which field was available, who could take the next step and whether an approval was still valid. If a required channel is missing, report the gap in coverage. An absent event alone cannot establish that someone ignored a request.

Keep these observations separate.

- **Read decisions.** Inspect the field denial and the returned context together. A successful call alone tells you little about what the model saw.
- **Tool refusals.** A denied request can return a structured denial even when the protocol reports no error. The gateway attempts one refusal event with a correlation ID. The tested event omits caller-provided content.
- **Log delivery.** A separate test forces the audit destination to throw during a malformed request. The refusal stands and private diagnostic text stays out of the reply. A correlation ID alone cannot prove persistence.

## Reproduce

Run `node --test tests/gateway.test.ts` from the repository root. The [gateway tests](../tests/gateway.test.ts) exercise a simulated access provider. The [gateway](../src/mcp/gateway.ts) separates per-record read decisions from refused calls.

Run `pnpm test` for the full suite and `pnpm eval` for the fixed evaluation corpus. The permission evaluation recorded zero leaked chunks across 36 scenarios. The pattern detector identified 24 of 80 held-out hostile examples. These measure different behaviors. Neither establishes production performance, live routing quality or durable log delivery.
