// Reproducible renderer for PT-BR and EN ManyChat-style evolution flowcharts (1600x920).
// Usage: node design/diagrams/render-evolution-flowcharts.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { platform, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

function findChrome() {
  if (process.env.CHROME_PATH) {
    if (existsSync(process.env.CHROME_PATH)) {
      return process.env.CHROME_PATH;
    }
    console.warn(`Warning: CHROME_PATH "${process.env.CHROME_PATH}" does not exist.`);
  }

  const os = platform();
  const candidates = [];
  if (os === "darwin") {
    candidates.push("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
  } else if (os === "linux") {
    candidates.push(
      "/usr/bin/google-chrome",
      "/usr/bin/google-chrome-stable",
      "/usr/bin/chromium-browser",
      "/usr/bin/chromium",
    );
  } else if (os === "win32") {
    const programFiles = process.env["ProgramFiles"] || "C:\\Program Files";
    const programFilesX86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
    candidates.push(
      join(programFiles, "Google", "Chrome", "Application", "chrome.exe"),
      join(programFilesX86, "Google", "Chrome", "Application", "chrome.exe"),
    );
  }

  for (const p of candidates) {
    if (existsSync(p)) return p;
  }

  const lookupCmd = os === "win32" ? "where" : "which";
  for (const bin of ["google-chrome-stable", "google-chrome", "chromium-browser", "chromium"]) {
    try {
      const found = execFileSync(lookupCmd, [bin], {
        encoding: "utf8",
        timeout: 2000,
        stdio: ["ignore", "pipe", "ignore"],
      })
        .trim()
        .split(/\r?\n/)[0];
      if (found && existsSync(found)) return found;
    } catch {
      // Try next candidate
    }
  }

  return null;
}

const chrome = findChrome();
if (!chrome) {
  console.error("Error: Google Chrome or Chromium not found.");
  console.error("Install Chrome or set the CHROME_PATH environment variable.");
  process.exit(1);
}
console.log(`Using Chrome at: ${chrome}`);

function buildHtml(lang) {
  const isEn = lang === "en";
  const t = isEn
    ? {
        badge: "NEED-TO-KNOW • GINA LAB • INSIDER ONE",
        title: "need-to-know — Fail-Closed CRM Retrieval & Governance Flow",
        c1k: "01 • REAL-WORLD INPUT",
        c1t: "Structured + Messy CRM",
        c1b: "Real institutional scenarios: Salesforce FLS/Sharing, Insider One UCD (Flow 1 c=0), duplicate records, and WhatsApp notes with PII.",
        c1p: [
          ["Structured: FLS + Sharing", "#4F46E5"],
          ["Messy: WhatsApp + CPF/Email", "#F43F5E"],
          ["Insider One: Opt-out / UCD", "#F59E0B"],
        ],
        c2k: "02 • FAIL-CLOSED GATE",
        c2t: "need-to-know + Trust Layer",
        c2b: "Live re-verification against stale chunks, deterministic prompt-injection sanitizer, Mod-11 CPF/email masking, and quarantine.",
        c2p: [
          ["Allowed → Proceed to Gate", "#ECFDF5", "#A7F3D0", "#065F46", "#10B981"],
          ["Denied / Error → Audit & Log", "#FFF1F2", "#FECDD3", "#9F1239", "#F43F5E"],
        ],
        c3k: "03 • FAILURE & AUDIT LOG",
        c3t: "Measured Catches & Fixes",
        c3b: "Every failed assumption is logged with cause and fix: live org responses, strict TypeScript checks, Mod-11 CPF validation, and cross-OS tooling.",
        c3p: [
          ["docs/failure-log.md", "#E11D48"],
          ["docs/evolution.md", "#F59E0B"],
        ],
        c4k: "04 • DETERMINISTIC PROOF",
        c4t: "326 Offline Tests + Eval",
        c4b: "Every change runs pnpm lint (0 errors), pnpm test (326/326 in <1s), and pnpm eval (0 leakage across 36 permission scenarios).",
        c4p: [
          ["✓ pnpm lint — 0 tsc errors", "#ECFDF5", "#A7F3D0", "#065F46", "#10B981"],
          ["✓ pnpm test — 326/326 (<1s)", "#ECFDF5", "#A7F3D0", "#065F46", "#10B981"],
        ],
        c5k: "05 • HUMAN IN THE LOOP",
        c5t: "Approval Harness",
        c5b: "No direct CRM writes from the model. It proposes a single task; a person approves the exact payload hash out of band before execution.",
        c5p: [
          ["gina_propose_owner_task", "#D97706"],
          ["Out-of-band hash approval", "#4F46E5"],
        ],
        c6k: "06 • MEASURABLE OUTPUT",
        c6t: "Auditable CRM Decisions",
        c6b: "Reproducible proof on every milestone: zero leaked chunks, offline adversarial coverage (CRM01–CRM10), and local Ollama demo.",
        c6p: [
          ["▶ pnpm demo (local Ollama)", "#10B981"],
          ["◆ pnpm eval — 0 leakage", "#4F46E5"],
          ["↻ Next: Live Parity & Router", "#F43F5E"],
        ],
      }
    : {
        badge: "NEED-TO-KNOW • GINA LAB • INSIDER ONE",
        title: "need-to-know — Fluxo Fail-Closed de Recuperação e Governança CRM",
        c1k: "01 • ENTRADA REAL",
        c1t: "CRM Estruturado + Bagunçado",
        c1b: "Cenários reais de instituições: Salesforce FLS/Sharing, Insider One UCD (Flow 1 c=0), cadastros duplicados e notas de WhatsApp com PII.",
        c1p: [
          ["Estruturado: FLS + Sharing", "#4F46E5"],
          ["Bagunçado: WhatsApp + CPF", "#F43F5E"],
          ["Insider One: Opt-out / UCD", "#F59E0B"],
        ],
        c2k: "02 • PORTEIRA FAIL-CLOSED",
        c2t: "need-to-know + Trust Layer",
        c2b: "Re-verificação ao vivo contra stale chunks, sanitizador determinístico de prompt injection, máscara de CPF (Mod-11) e quarentena.",
        c2p: [
          ["Aprovado → Segue para Gate", "#ECFDF5", "#A7F3D0", "#065F46", "#10B981"],
          ["Bloqueado / Erro → Auditoria", "#FFF1F2", "#FECDD3", "#9F1239", "#F43F5E"],
        ],
        c3k: "03 • REGISTRO DE FALHAS",
        c3t: "Descobertas e Correções",
        c3b: "Cada premissa refutada fica documentada com causa e correção: respostas da org real, tipagem estrita, CPF Módulo 11 e portabilidade.",
        c3p: [
          ["docs/failure-log.md", "#E11D48"],
          ["docs/evolution.md", "#F59E0B"],
        ],
        c4k: "04 • PROVA DETERMINÍSTICA",
        c4t: "326 Testes Offline + Eval",
        c4b: "Cada mudança passa por pnpm lint (0 erros), pnpm test (326/326 em <1s) e pnpm eval (0 leakage em 36 cenários de permissão).",
        c4p: [
          ["✓ pnpm lint — 0 erros tsc", "#ECFDF5", "#A7F3D0", "#065F46", "#10B981"],
          ["✓ pnpm test — 326/326 (<1s)", "#ECFDF5", "#A7F3D0", "#065F46", "#10B981"],
        ],
        c5k: "05 • HUMANO NO LOOP",
        c5t: "Approval Harness",
        c5b: "Nenhuma escrita direta no CRM pelo modelo. Ele propõe uma tarefa; uma pessoa aprova o hash exato fora do canal antes da execução.",
        c5p: [
          ["gina_propose_owner_task", "#D97706"],
          ["Aprovação por hash exato", "#4F46E5"],
        ],
        c6k: "06 • RESULTADO AUDITÁVEL",
        c6t: "Decisões Verificáveis no CRM",
        c6b: "Evidência reprodutível a cada marco: zero vazamentos, cobertura adversarial (CRM01–CRM10) e demonstração local com Ollama.",
        c6p: [
          ["▶ pnpm demo (Ollama local)", "#10B981"],
          ["◆ pnpm eval — 0 leakage", "#4F46E5"],
          ["↻ Próximo: Paridade & Router", "#F43F5E"],
        ],
      };

  const pillHtml = (label, bg, border, color, dot) =>
    `<div class="pill" style="background:${bg};border-color:${border};color:${color}"><span>${label}</span><span class="pdot" style="background:${dot}"></span></div>`;

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1600px; height: 920px; overflow: hidden;
    background: #F7F8FA;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
  }
  .canvas { position: relative; width: 1600px; height: 920px; }
  .header {
    position: absolute; left: 48px; top: 32px;
    display: flex; align-items: center; gap: 14px;
  }
  .h-badge {
    background: #0F172A; color: #FFFFFF; font-size: 11px; font-weight: 700;
    letter-spacing: 0.06em; padding: 6px 13px; border-radius: 999px;
  }
  .h-title { font-size: 20px; font-weight: 700; color: #0F172A; letter-spacing: -0.01em; }
  svg.wires { position: absolute; inset: 0; pointer-events: none; }
  .card {
    position: absolute; background: #FFFFFF; border: 1.25px solid #E2E8F0;
    border-radius: 14px; padding: 16px;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
    display: flex; flex-direction: column; gap: 10px;
  }
  .chead { display: flex; align-items: center; gap: 10px; }
  .ibox {
    width: 28px; height: 28px; border-radius: 8px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
  }
  .idot { width: 10px; height: 10px; border-radius: 50%; }
  .kicker { font-size: 10px; font-weight: 700; letter-spacing: 0.05em; }
  .ctitle { font-size: 14px; font-weight: 700; color: #0F172A; margin-top: 1px; }
  .bubble {
    background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px;
    padding: 10px 12px; font-size: 12px; line-height: 1.5; color: #334155;
  }
  .pill {
    display: flex; align-items: center; justify-content: space-between;
    padding: 7px 12px; border-radius: 8px; border: 1px solid #CBD5E1;
    font-size: 11.5px; font-weight: 600; color: #1E293B; background: #FFFFFF;
  }
  .pdot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
</style>
</head>
<body>
<div class="canvas">
  <div class="header">
    <div class="h-badge">${t.badge}</div>
    <div class="h-title">${t.title}</div>
  </div>

  <svg class="wires" width="1600" height="920" viewBox="0 0 1600 920" fill="none">
    <!-- 1 -> 2 -->
    <path d="M 340 278 C 380 278 380 245 420 245" stroke="#F43F5E" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="420" cy="245" r="5" fill="#F43F5E"/>
    <!-- 2 -> 4 (pass) -->
    <path d="M 720 310 C 768 310 768 245 815 245" stroke="#10B981" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="815" cy="245" r="5" fill="#10B981"/>
    <!-- 2 -> 3 (learn) -->
    <path d="M 570 348 C 570 420 570 455 570 515" stroke="#E11D48" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="570" cy="515" r="5" fill="#E11D48"/>
    <!-- 3 -> 5 -->
    <path d="M 720 652 C 768 652 768 652 815 652" stroke="#D97706" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="815" cy="652" r="5" fill="#D97706"/>
    <!-- 4 -> 6 -->
    <path d="M 1125 245 C 1175 245 1175 360 1220 360" stroke="#10B981" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="1220" cy="360" r="5" fill="#10B981"/>
    <!-- 5 -> 6 -->
    <path d="M 1125 652 C 1175 652 1175 492 1220 492" stroke="#4F46E5" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="1220" cy="492" r="5" fill="#4F46E5"/>
  </svg>

  <!-- Card 1 -->
  <div class="card" style="left:40px;top:120px;width:300px">
    <div class="chead">
      <div class="ibox" style="background:#FFE4E6"><div class="idot" style="background:#F43F5E"></div></div>
      <div><div class="kicker" style="color:#F43F5E">${t.c1k}</div><div class="ctitle">${t.c1t}</div></div>
    </div>
    <div class="bubble">${t.c1b}</div>
    ${t.c1p.map(([l, d]) => pillHtml(l, "#FFFFFF", "#CBD5E1", "#1E293B", d)).join("")}
  </div>

  <!-- Card 2 -->
  <div class="card" style="left:420px;top:110px;width:300px">
    <div class="chead">
      <div class="ibox" style="background:#E0E7FF"><div class="idot" style="background:#4F46E5"></div></div>
      <div><div class="kicker" style="color:#4F46E5">${t.c2k}</div><div class="ctitle">${t.c2t}</div></div>
    </div>
    <div class="bubble">${t.c2b}</div>
    ${t.c2p.map(([l, bg, b, c, d]) => pillHtml(l, bg, b, c, d)).join("")}
  </div>

  <!-- Card 3 -->
  <div class="card" style="left:420px;top:515px;width:300px">
    <div class="chead">
      <div class="ibox" style="background:#FFE4E6"><div class="idot" style="background:#E11D48"></div></div>
      <div><div class="kicker" style="color:#E11D48">${t.c3k}</div><div class="ctitle">${t.c3t}</div></div>
    </div>
    <div class="bubble">${t.c3b}</div>
    ${t.c3p.map(([l, d]) => pillHtml(l, "#FFFFFF", "#CBD5E1", "#1E293B", d)).join("")}
  </div>

  <!-- Card 4 -->
  <div class="card" style="left:815px;top:110px;width:310px">
    <div class="chead">
      <div class="ibox" style="background:#D1FAE5"><div class="idot" style="background:#10B981"></div></div>
      <div><div class="kicker" style="color:#10B981">${t.c4k}</div><div class="ctitle">${t.c4t}</div></div>
    </div>
    <div class="bubble">${t.c4b}</div>
    ${t.c4p.map(([l, bg, b, c, d]) => pillHtml(l, bg, b, c, d)).join("")}
  </div>

  <!-- Card 5 -->
  <div class="card" style="left:815px;top:515px;width:310px">
    <div class="chead">
      <div class="ibox" style="background:#FEF3C7"><div class="idot" style="background:#D97706"></div></div>
      <div><div class="kicker" style="color:#D97706">${t.c5k}</div><div class="ctitle">${t.c5t}</div></div>
    </div>
    <div class="bubble">${t.c5b}</div>
    ${t.c5p.map(([l, d]) => pillHtml(l, "#FFFFFF", "#CBD5E1", "#1E293B", d)).join("")}
  </div>

  <!-- Card 6 -->
  <div class="card" style="left:1220px;top:260px;width:320px">
    <div class="chead">
      <div class="ibox" style="background:#E2E8F0"><div class="idot" style="background:#0F172A"></div></div>
      <div><div class="kicker" style="color:#0F172A">${t.c6k}</div><div class="ctitle">${t.c6t}</div></div>
    </div>
    <div class="bubble">${t.c6b}</div>
    ${t.c6p.map(([l, d]) => pillHtml(l, "#F1F5F9", "#CBD5E1", "#0F172A", d)).join("")}
  </div>
</div>
</body>
</html>`;
}

const tmp = mkdtempSync(join(tmpdir(), "ntk-flow-"));
try {
  for (const [lang, file] of [
    ["pt", "evolution-flowchart.png"],
    ["en", "evolution-flowchart-en.png"],
  ]) {
    const htmlPath = join(tmp, `${lang}.html`);
    const outPath = resolve(here, file);
    writeFileSync(htmlPath, buildHtml(lang), "utf8");
    try {
      execFileSync(
        chrome,
        [
          "--headless=new",
          "--disable-gpu",
          "--hide-scrollbars",
          "--force-device-scale-factor=2",
          "--window-size=1600,920",
          `--screenshot=${outPath}`,
          `file://${htmlPath}`,
        ],
        { stdio: "ignore" },
      );
      console.log(`wrote ${outPath}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Error rendering ${lang}: ${msg}`);
      try {
        rmSync(outPath, { force: true });
      } catch {
        // Ignore cleanup failure
      }
      process.exitCode = 1;
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
