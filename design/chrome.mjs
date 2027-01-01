import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { platform } from "node:os";
import { join } from "node:path";

export function findChrome() {
  const override = process.env.CHROME || process.env.CHROME_PATH;
  if (override) {
    if (existsSync(override)) return override;
    throw new Error("The configured browser does not exist. Check CHROME or CHROME_PATH.");
  }

  const os = platform();
  const candidates = [];
  if (os === "darwin") {
    candidates.push("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser");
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
  for (const bin of ["chrome", "google-chrome-stable", "google-chrome", "chromium-browser", "chromium"]) {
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

  throw new Error("Install Chrome or set CHROME_PATH to the executable.");
}
