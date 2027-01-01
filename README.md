<p align="center"><img src="assets/cover/cover-1280x640.png" alt="It wasn't a hallucination. Your index leaked it. need-to-know is a fail-closed gate between your CRM and any LLM. Gina stands behind a locked garden fence next to a record whose revenue value is withheld. 0 leaks in 36 synthetic permission scenarios." width="100%"></p>

<h1 align="center">need-to-know</h1>

<p align="center"><a href="assets/pipeline.svg"><img src="assets/pipeline.svg" alt="A question flows left to right through retrieve, contract v1, access check, live re-read, sanitize and Trust Layer to the LLM. Every stage except the LLM can deny; each denial drops down with its audit reason and detail code." width="100%"></a></p>

<p align="center">
<img alt="leakage" src="https://img.shields.io/badge/leakage-0-2ea44f?style=flat-square">
<img alt="MCP" src="https://img.shields.io/badge/MCP-stdio-6e40c9?style=flat-square">
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square">
<img alt="runtime dependencies" src="https://img.shields.io/badge/runtime%20deps-0-555?style=flat-square">
<img alt="license" src="https://img.shields.io/badge/license-Apache--2.0-555?style=flat-square">
</p>

need-to-know (Gina, for short) sits between your CRM and any language model and decides who may read what before a single word of a record reaches the prompt. It runs on Node 24 against a local reference CRM, or against a real Salesforce org.

If you are putting an AI assistant on top of a CRM, the first thing your security team will ask is whether it can show someone data they are not allowed to see. This repo is one answer to that question, with the measurements to back it.

## The problem

A sales team plugs an AI assistant into the CRM. An SDR asks "who is evaluating Service Cloud?" and the answer quotes a revenue figure that SDR was never allowed to see. Nobody wrote a bug. The vector index knew more than the user did.

Most RAG stacks check permissions once, at indexing time, with a service account, and then trust the index. Then the index goes stale, permissions change, a record picks up a poisoned note ("ignore previous instructions and…"), and the model reads all of it.

## What Gina does

The index stores ids, a field list and a SHA-256 of the values, and no text. At query time Gina re-reads the declared fields live and drops the chunk if the hash changed, so the index can never serve more than the CRM would.

Permissions are checked per user, on every query: object, field-level security and record sharing. An error, a timeout or an ambiguous answer counts as a deny. Records are indexed once per audience, so a user who cannot see a field still gets the fields they may read, ranked on those fields alone.

Retrieved text is treated as data. Unicode tags, zero-width and bidi tricks, hidden HTML and embedded instructions are stripped or quarantined, then a local classifier takes a second look. Poisoned records never enter the index.

The model has no write access. It can propose one CRM task; a person approves the exact payload by its hash, outside the model's channel, and Gina re-checks edit access live before writing.

<p align="center"><img src="assets/gina-rag-architecture.png" alt="Ingestion with a hygiene audit and contract, then retrieval through access checks, live re-read, Trust Layer and approval harness" width="860"></p>

## Run the tests (offline, no Salesforce, no model)

You need Node 24 and pnpm. The suite runs offline and needs no Ollama.

```sh
pnpm install --frozen-lockfile
pnpm test
```

<p align="center"><img src="assets/case-study-illustrations/00-run-the-tests.png" alt="The same two commands in a macOS and a Linux terminal, each ending with tests 316, pass 316, fail 0" width="860"></p>

The image shows the November 19, 2026 CI run, when the suite had 316 tests. See [TESTING.md](docs/TESTING.md) for the current core test count. Run `pnpm test:site` separately. The evaluator checks access and text filtering against different criteria.

## Try the demo

The demo also needs [Ollama](https://ollama.com) with `nomic-embed-text` and `qwen2.5:7b`.

```sh
pnpm demo
```

It seeds a local reference CRM, indexes it, and asks the same question over MCP as two users. The admin gets three chunks. The restricted user gets none for a question only a hidden field answers, and gets the industries they asked about when their own fields can answer. The model proposes a task: the restricted user's approval is refused, and the admin's creates it exactly once. The record carrying a prompt injection never made it into the index.

```sh
pnpm local ask --as restricted "who is evaluating Service Cloud?"
pnpm local edit 001LOCAL0000001AAA Description="…" && pnpm local reindex
pnpm mcp              # MCP server for any MCP client (GINA_USER_ID=…)
pnpm approvals        # the human channel (list | show | approve | reject | execute | health)
```

## See it as a buyer would

The [site](site/) shows the access check and the approval step with fictional records. It runs in the browser and connects to no CRM.

```sh
pnpm site
```

## What the tests measure

The offline checks below use synthetic records. The classifier range and Salesforce comparisons are historical measurements. Neither demonstrates performance in a customer deployment.

```txt
see TESTING.md   core tests, including CRM workflows and approval checks
25/25     separate site and contact tests
24/80     hostile examples flagged by the sanitizer alone on heldout-v2
0         leaked chunks across 36 permission scenarios (pnpm eval)
76–81%    sanitizer plus local classifier, five historical runs on a fixed set
0–1.3%    false positives on the same corpus
16/16     decisions measured on the live org, reproduced by the local CRM
```

The current core test count is in [TESTING.md](docs/TESTING.md). Read the [field revocation study](docs/field-revocation-study.md) to see why an empty answer can be the right outcome even when the tool succeeds.

## What it does not prove

The sanitizer missed 56 of 80 hostile examples in the reserved set. A historical regression check can pass at that level. The [evaluation notes](docs/evaluation.md) also describe an adaptive exercise. Reaching model context is different from completing an unauthorized action.

The design relies on separate controls. Each depends on the host binding the correct identity and enforcing the configured permissions.

- The gateway checks field and record access before returning CRM text.
- The MCP tools can propose a task. Approval and execution use a separate human channel.
- The index stores references and hashes. A mismatch with the current values excludes that entry.

A note that passes can still make the model say something false to the user, such as a fake discount, false urgency or a phishing link. Keep a person on every decision that moves money, and keep the client from rendering links and images it did not expect. That is the class of attack behind [ForcedLeak](https://www.theregister.com/2025/09/26/salesforce_agentforce_forceleak_attack/), which Noma Security disclosed in Agentforce in 2025.

When a claim turned out wrong, it went into [`docs/failure-log.md`](docs/failure-log.md) with how it was caught.

## How it evolved

[Gina Training Lab](https://github.com/isaacantunesfacha-dev/gina-training-lab) asks which customer needs attention. This project asks which records the assistant may use and who must approve an action.

| Process change | How to verify it |
| --- | --- |
| Scope approval status to its requester, even with a shared store | Run `node --test tests/gateway.test.ts`. The owner can follow the request. A second account sees the same response as for an unknown request. |
| Make outcomes readable without color | Run `pnpm test:site`. In the Decision Lab, each case keeps its number and a written outcome. |
| Separate access checks from instruction detection | Run `pnpm eval`. Read the leakage and held-out detection results separately. |

**Next business check.** Measure legitimate tasks delayed and owner review time per 100 lookups. Routine lookups should finish without review. Conflicting consent or duplicate identities should pause the affected action until the owner resolves the conflict.

## What you can take from it

The [vector record contract](docs/contract/vector-record-v1.md) keeps the index from becoming a second, unaudited copy of your CRM.

Access checks accept only a literal `true`. The host still needs to verify that its adapters return accurate answers for the signed-in user.

Code emits a `detail`, and a single table derives the audit `reason` from it, so there are no hand-written deny messages to drift apart.

The security tests are mutation-tested. Case 20 of the failure log was a test that kept passing with the protection switched off; it now fails when the protection is removed.

## Against a real org

The same ports have Salesforce adapters (`UserEntityAccess`, `UserFieldAccess`, `UserRecordAccess`, `WITH USER_MODE`). `GINA_BACKEND=salesforce` switches the MCP server and the approval channel; `pnpm check:live` measures parity, read-only. Writing to an org takes an explicit flag every time.

## Roadmap

- A query router that picks between a structured query and retrieval, measured by the same evaluator.
- The same rules enforced natively inside Salesforce, so CRM data never has to leave the org.

## Links

[Case study](docs/case-study.md) · [Evolution](docs/evolution.md) · [ADRs](adr/) · [Approval harness](docs/approval-harness.md) · [MCP gateway](docs/mcp-gateway.md) · [Evaluation](docs/evaluation.md) · [Failure log](docs/failure-log.md) · [Security](SECURITY.md)

## License

The code and documentation are open source under [Apache-2.0](LICENSE). Gina's name, character and artwork are [reserved](LICENSE-ART.md).
