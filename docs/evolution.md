# Evolução do projeto

Registro das decisões, erros reais e pequenas entregas do `need-to-know`. Uso IA no dia a dia para acelerar código e revisão, mas nada entra no repositório sem passar no typecheck, nos testes offline e no `pnpm eval`.

## 2026-12-07 — Baseline, cenários de CRM real e pente-fino

### Estado medido
- `pnpm lint` (`tsc --noEmit`): 0 erros.
- `pnpm test`: 325/325 testes passando (~1,1s em Node `v24.22.0`, pnpm `12.18.0`), incluindo 9 novos testes em `tests/crmWorkflows.test.ts` e 10 cenários em `tests/GinaCrmWorkflows.csv` (Salesforce, Gina Lab e Insider One).
- `pnpm eval`: todos os hard gates aprovados (`leakage === 0`, `detailAccuracy === 1.0`, `seen TPR === 1.0`, `seen/heldout FPR === 0.0`).
- `dev-harness` 1.0.1 configurado em modo global (`~/.harness/`) para manter notas de trabalho e planejamento fora do git público.

### Erros que apareceram hoje e como foram corrigidos
1. **`claude` ausente no `PATH` no `dh doctor`:** o binário estava dentro do pacote do Claude Desktop (`2.1.335`), fora do `PATH` do terminal, e `~/.claude/settings.json` não incluía `~/.harness`. Criei o symlink em `~/.local/bin/claude`, adicionei o diretório nas permissões e o `dh doctor` passou com 0 erros.
2. **3 erros de tipagem estrita ao escrever `tests/crmWorkflows.test.ts`:** escrevi `"denied"` em vez de `"deny"` (`Decision`), esqueci `await` em `store.get(requestId)` e li `lines[0]` sem tratar `undefined` (`noUncheckedIndexedAccess`). O `tsc --noEmit` barrou os três antes da primeira execução dos testes.
3. **CPF inválido no primeiro rascunho de teste (`123.456.789-00`):** o mascarador em `src/trust/pii.ts` valida o dígito verificador (Módulo 11) antes de mascarar um CPF. O número fictício do primeiro rascunho falharia no checksum e nunca testaria o mascaramento real. Troquei para um CPF sintético com checksum válido (`529.982.247-25`) e adicionei o teste `CRM09` exigindo `[CPF]` e `[EMAIL]` na saída do `gina_retrieve`. Além disso, removi o classificador fake por regex do `CRM04` para garantir que o sanitizador determinístico real bloqueie a injeção sozinho.
4. **Script quebrado em `package.json` (`audit:governance`):** o comando apontava para `.agents/skills/rag-governance-auditor/scripts/quick-audit.sh`, removido no PR #2, retornando erro `127`. Removi a entrada órfã do `package.json`.

## Próximos passos

- **Episódio 01 (em andamento):** consolidar o diário de evolução, os novos testes de CRM estruturado/bagunçado + Insider One e o fluxograma de arquitetura em commits pequenos e isolados.
- **Episódio 02:** publicar o vídeo curto em VS Code Light rodando `pnpm lint`, `pnpm test` e `pnpm demo` com Ollama local no README e no LinkedIn.
- **Episódio 03:** escolher a próxima melhoria funcional via `/dh:discover`, abrir `adr/005-*.md` e medir antes/depois no `pnpm eval`.
