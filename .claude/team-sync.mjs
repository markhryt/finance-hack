// Team sync: runs before every prompt in Claude Code (see .claude/settings.json).
// Pulls the latest main when it's safe to, then prints what everyone is doing,
// so each person's Claude always sees the live team picture.
import { execSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const sh = (cmd) => {
  try { return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 10000 }).trim(); }
  catch { return ""; }
};

const out = ["=== TEAM SYNC (auto, before every prompt) ==="];

sh("git fetch --quiet origin");
const behind = sh("git rev-list --count HEAD..@{u}") || "0";
const dirty = sh("git status --porcelain");
if (behind !== "0") {
  if (!dirty) {
    sh("git pull --rebase --quiet");
    out.push(`Pulled ${behind} new commit(s) from teammates.`);
  } else {
    out.push(`WARNING: ${behind} new commit(s) on origin, but you have uncommitted changes. Commit your work, then run: git pull --rebase`);
  }
}

const recent = sh('git log origin/main --since="90 minutes ago" --format="%h %an %ar: %s" -n 12');
if (recent) out.push("Recent team commits:\n" + recent);

try {
  for (const f of readdirSync("status").sort()) {
    const text = readFileSync(`status/${f}`, "utf8").trim().split("\n").slice(0, 25).join("\n");
    out.push(`--- status/${f} ---\n${text}`);
  }
} catch {}

out.push("Rules: stay in your own folder; list any file outside it under 'Files I'm touching' in your status file BEFORE editing it, and check nobody else listed it; commit + push small and often.");
console.log(out.join("\n\n"));
