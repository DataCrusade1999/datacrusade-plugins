#!/usr/bin/env node
// Writes the summary that GitHub shows on a workflow run's page. Prints it when run locally.
//   node scripts/summary.mjs check      needs OUTCOMES, the steps' results as JSON, and optionally LOGS, a folder
//   node scripts/summary.mjs lint       the same
//   node scripts/summary.mjs release    needs RESULT, the publish step's result
//   node scripts/summary.mjs scorecard <score.json>
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { stripVTControlCharacters } from "node:util";
import { plugins } from "./plugins.mjs";

const { GITHUB_REPOSITORY: repo = "DataCrusade1999/datacrusade-plugins", GITHUB_BASE_REF: base, GITHUB_EVENT_NAME: event, GITHUB_STEP_SUMMARY: target } = process.env;
const url = `https://github.com/${repo}`;
const cell = (text) => String(text).replace(/\s+/g, " ").replace(/[\\|]/g, "\\$&");
const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`)].join("\n");

const CHECKS = {
  folders: ["Plugin folders", "Names, versions, licenses and links are right, and a changed plugin has a new version", "`node scripts/check.mjs`"],
  scripts: ["The hub's scripts", "What checks and releases the plugins does what it should", "`node --test scripts/hub.test.mjs`"],
  gate: ["Foreman Guard", "The hook and the pull request check do what they should", "`node --test plugins/foreman-guard/scripts/guard.test.mjs`"],
  pack: ["Release archives", "Each new version can be packed", "`node scripts/release.mjs pack`"],
  market: ["Marketplace", "Claude Code can read the plugin list", "`claude plugin validate . --strict`"],
  directory: ["Anthropic's directory", "Each plugin passes the directory's own checks", "See the log of this step"],
};
const LINTS = {
  javascript: ["JavaScript", "No mistakes that oxlint knows", "`npm ci --prefix .github/lint`, then `.github/lint/node_modules/.bin/oxlint --deny-warnings`"],
  markdown: ["Pages", "Headings in order, a text for every picture, links that say where they lead", "`npm ci --prefix .github/lint`, then `.github/lint/node_modules/.bin/markdownlint-cli2`"],
  workflows: ["Workflows", "GitHub can run them, and the commands in them are sound", "`SHELLCHECK_OPTS=--exclude=SC2016 actionlint`"],
  shell: ["Shell scripts", "No mistakes that shellcheck knows", "`shellcheck` with the file"],
  python: ["Python", "No mistakes that pyflakes knows", "`pyflakes` with the file"],
  links: ["Links", "Links between the repo's own files lead somewhere", "`lychee`, with the options of this step in `.github/workflows/plugins.yml`"],
  drawings: ["Pictures", "Each is what `images/art.py` draws", "The first lines of `images/art.py` say how to draw them again"],
};
const ICON = { success: "✅", failure: "❌", cancelled: "🚫", skipped: "⏭️" };

/** The table of the steps, and the end of the log of each one that failed. */
function steps(checks) {
  const outcomes = JSON.parse(process.env.OUTCOMES ?? "{}");
  const ids = Object.keys(checks);
  const failed = ids.filter((id) => outcomes[id] === "failure");
  const passed = ids.every((id) => outcomes[id] === "success");
  const parts = [failed.length ? `## ❌ ${failed.length} of ${ids.length} checks failed` : passed ? "## ✅ All checks passed" : "## ⚠️ Not every check ran\n\nThe run was stopped, or a step before the checks failed. See the log."];
  parts.push(table(["", "Check", "What it makes sure of"], Object.entries(checks).map(([id, [name, what]]) => [ICON[outcomes[id]] ?? "⏭️", `**${name}**`, what])));
  for (const id of failed) {
    const file = `${process.env.LOGS}/${id}.txt`;
    const log = existsSync(file) ? stripVTControlCharacters(readFileSync(file, "utf8")).trim().split("\n").slice(-60).join("\n") : "";
    parts.push(`### ❌ ${checks[id][0]}`, log ? `~~~~text\n${log.replace(/^~~~~/gm, "")}\n~~~~` : "The log of the step has the details.", `Try it yourself: ${checks[id][2]}`);
  }
  return { parts, passed };
}

function check() {
  const all = plugins();
  const fresh = all.filter((p) => p.isNew);
  const { parts, passed } = steps(CHECKS);
  parts.push("### 📦 Plugins", table(["Plugin", "Version", "Last release", event === "push" ? "In this run" : base === "main" ? "When this merges" : "At the next release"], all.map((p) => [`[${p.name}](${url}/tree/HEAD/${p.dir})`, p.version, (p.isNew ? p.last : p.tag)?.split("--v")[1] ?? "none", p.isNew ? `🚀 **${p.version} goes out**` : "💤 No change"])));
  if (base === "main" && fresh.length && passed) parts.push("> [!IMPORTANT]\n> Merging this pull request **is the release**. People who installed a plugin get it on their next update.");
  return parts;
}

function release() {
  const ok = process.env.RESULT === "success";
  const fresh = (process.env.RELEASED ?? "").split(",").filter(Boolean).map((name) => plugins().find((p) => p.name === name));
  if (!ok) return ["## ❌ The release didn't finish", "Run the failed job again. It is safe: a version that is already out is skipped, and a half-made draft is replaced."];
  if (!fresh.length) return ["## 💤 Nothing to release", "Every plugin's version is already out."];
  return [
    `## 🚀 Released ${fresh.map((p) => `${p.name} ${p.version}`).join(", ")}`,
    table(["Plugin", "Before", "Now", ""], fresh.map((p) => [`**${p.name}**`, p.last?.split("--v")[1] ?? "new", `**${p.version}**`, `[Notes and archive](${url}/releases/tag/${p.tag})`])),
    "- **People get it** with `claude plugin update <name>@datacrusade-plugins`.\n- **Anthropic's directory** looks at `main` about every 6 hours.\n- **Each archive is signed.** Each release's notes show how to check it.",
  ];
}

function scorecard(file) {
  const { score, date, checks } = JSON.parse(readFileSync(file, "utf8"));
  const bar = (n) => (n < 0 ? "–" : "🟩".repeat(Math.round(n / 2)) + "⬜".repeat(5 - Math.round(n / 2)));
  const rows = checks.sort((a, b) => a.score - b.score).map((c) => [`[${c.name}](${c.documentation.url})`, bar(c.score), c.score < 0 ? "n/a" : `${c.score}/10`, c.reason]);
  return [`## 🛡️ OpenSSF Scorecard: ${score} out of 10`, `Measured ${date.slice(0, 10)}, weakest first. A few checks stay low for a young repo with one maintainer, such as reviews by a second person.`, table(["Check", "", "Score", "Why"], rows), `[Full report](https://scorecard.dev/viewer/?uri=github.com/${repo})`];
}

const [, , kind, file] = process.argv;
const text = `${{ check, lint: () => steps(LINTS).parts, release, scorecard }[kind](file).join("\n\n")}\n`;
if (target) appendFileSync(target, text);
else console.log(text);
