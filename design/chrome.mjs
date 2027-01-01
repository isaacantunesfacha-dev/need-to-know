// Shared Chrome/Chromium lookup for the design renderers.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { platform } from "node:os";
import { join } from "node:path";

export class Chrome {
  static find() {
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
}
