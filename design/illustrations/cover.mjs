// Draws the covers from the Gina design system: fonts, colors and scenes come from site/pages.
// Run pnpm eval before rendering the covers.
// usage: node design/illustrations/cover.mjs   (CHROME=/path/to/chrome to use another browser)
import { execFileSync } from "node:child_process";
import { findChrome } from "../chrome.mjs";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "../..");
const pages = pathToFileURL(join(root, "site/pages/")).href;
export function proofLine({ report, gates }) {
  const total = report?.scenarioCount;
  const leaks = report?.leakage?.count;
  if (!Number.isSafeInteger(total) || total < 1 || leaks !== 0 ||
      !Array.isArray(gates) || !gates.length || !gates.every(g => g?.status === "pass")) {
    throw new Error("A passing permission evaluation is required. Run pnpm eval.");
  }
  return `${leaks} leaks in ${total} synthetic permission scenarios`;
}

/** Renders one cover at twice its nominal size. `css` and `body` sit on top of gina.css. */
export function render({ out, width, height, css, body }) {
  const chrome = findChrome();
  const work = mkdtempSync(join(tmpdir(), "gina-cover-"));
  try {
    const page = join(work, "cover.html");
    writeFileSync(page, `<!doctype html><html lang="en"><meta charset="utf-8"><base href="${pages}"><link rel="stylesheet" href="gina.css">
<style>html,body{width:${width}px;height:${height}px;overflow:hidden}.scene{position:absolute}${css}</style>
<body>${body}<script src="gina-art.js"></script><script src="gina-sets.js"></script><script src="gina.js"></script></body></html>`);
    mkdirSync(resolve(out, ".."), { recursive: true });
    execFileSync(chrome, ["--headless=new", "--no-first-run", `--user-data-dir=${join(work, "profile")}`, "--hide-scrollbars",
      "--allow-file-access-from-files", "--force-prefers-reduced-motion", "--force-device-scale-factor=2", `--window-size=${width},${height}`,
      "--virtual-time-budget=3000", `--screenshot=${out}`, pathToFileURL(page).href], { stdio: "ignore" });
    console.log("wrote", out);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const css = `
.copy{position:absolute;left:60px;top:0;bottom:0;width:620px;display:flex;flex-direction:column;justify-content:center}
.name{font-size:28px;font-weight:600;color:var(--action)}
h1{margin:22px 0 0;font-size:54px;font-weight:600;line-height:1.08}
h1 span{display:block;white-space:nowrap}
h1 span+span{color:var(--clay)}
.what{margin-top:24px;font-size:24px;line-height:1.35}
.sheet{margin-top:34px;width:max-content;display:flex;align-items:center;gap:14px;font-size:24px;padding:14px 20px}
.bar{width:132px;height:28px;background:repeating-conic-gradient(var(--ink) 0 25%,var(--moss) 0 50%) 0 0/8px 8px}
.held{font-size:20px;font-weight:600;color:var(--clay)}
.proof{margin-top:30px;font-size:22px;font-weight:500;color:var(--soft)}
.scene{left:700px;right:0;top:0;bottom:0}`;

const coverBody = proof => `<div class="copy"><p class="name">need-to-know</p>
<h1><span>It wasn’t a hallucination.</span><span>Your index leaked it.</span></h1>
<p class="what">A fail-closed gate between your CRM and any LLM.</p>
<div class="sheet"><span>Acme’s revenue is</span><i class="bar"></i><span class="held">Withheld</span></div>
<p class="proof">${proof}</p></div>
<figure class="scene" data-gina="blocked" data-set><img src="assets/gina-blocked.svg" alt=""></figure>`;

if (import.meta.main) {
  const results = JSON.parse(readFileSync(join(root, "reports/eval.json"), "utf8"));
  const body = coverBody(proofLine(results));
  for (const [width, height] of [[1280, 640], [1200, 627]]) {
    render({ out: join(root, `assets/cover/cover-${width}x${height}.png`), width, height, css, body });
  }
}
