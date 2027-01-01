// Draws the covers from the Gina design system: fonts, colors and scenes come from site/pages.
// The proof line is leakage and scenario count from reports/eval.json (pnpm eval).
// usage: node design/illustrations/cover.mjs
//   CHROME or CHROME_PATH=/path/to/chrome to pick a browser; otherwise auto-detect.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { platform, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "../..");
const pages = pathToFileURL(join(root, "site/pages/")).href;

function findChrome() {
  for (const key of ["CHROME", "CHROME_PATH"]) {
    const value = process.env[key];
    if (!value) continue;
    if (existsSync(value)) return value;
    console.warn(`Warning: ${key} "${value}" does not exist.`);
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

function evalProof() {
  execFileSync(process.execPath, [join(root, "scripts/eval.ts")], { cwd: root, stdio: "inherit" });
  const { report } = JSON.parse(readFileSync(join(root, "reports/eval.json"), "utf8"));
  const leaks = report.leakage.count;
  const n = report.scenarioCount;
  return `${leaks} ${leaks === 1 ? "leak" : "leaks"} in ${n} synthetic permission scenarios`;
}

/** Renders one cover at twice its nominal size. `css` and `body` sit on top of gina.css. */
export function render({ out, width, height, css, body }) {
  const chrome = findChrome();
  if (!chrome) {
    console.error("Error: Google Chrome or Chromium not found.");
    console.error("Install Chrome or set the CHROME or CHROME_PATH environment variable.");
    process.exit(1);
  }
  const work = mkdtempSync(join(tmpdir(), "gina-cover-"));
  const page = join(work, "cover.html");
  writeFileSync(page, `<!doctype html><html lang="en"><meta charset="utf-8"><base href="${pages}"><link rel="stylesheet" href="gina.css">
<style>html,body{width:${width}px;height:${height}px;overflow:hidden}.scene{position:absolute}${css}</style>
<body>${body}<script src="gina-art.js"></script><script src="gina-sets.js"></script><script src="gina.js"></script></body></html>`);
  mkdirSync(resolve(out, ".."), { recursive: true });
  execFileSync(chrome, ["--headless=new", "--no-first-run", `--user-data-dir=${join(work, "profile")}`, "--hide-scrollbars",
    "--allow-file-access-from-files", "--force-prefers-reduced-motion", "--force-device-scale-factor=2", `--window-size=${width},${height}`,
    "--virtual-time-budget=3000", `--screenshot=${out}`, pathToFileURL(page).href], { stdio: "ignore" });
  console.log("wrote", out);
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

function coverBody(proof) {
  return `<div class="copy"><p class="name">need-to-know</p>
<h1><span>It wasn’t a hallucination.</span><span>Your index leaked it.</span></h1>
<p class="what">A fail-closed gate between your CRM and any LLM.</p>
<div class="sheet"><span>Acme’s revenue is</span><i class="bar"></i><span class="held">Withheld</span></div>
<p class="proof">${proof}</p></div>
<figure class="scene" data-gina="blocked" data-set><img src="assets/gina-blocked.svg" alt=""></figure>`;
}

if (import.meta.main) {
  const body = coverBody(evalProof());
  for (const [width, height] of [[1280, 640], [1200, 627]]) {
    render({ out: join(root, `assets/cover/cover-${width}x${height}.png`), width, height, css, body });
  }
}
