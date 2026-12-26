#!/usr/bin/env node
// Checks every plugin folder against the rules in docs/publishing.md.
// Usage: node scripts/check.mjs
//   It also fails when a plugin differs from the release that has its version number:
//   people who installed that version would never get the change. Needs the release tags.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { notes } from "./plugins.mjs";

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const json = (f) => JSON.parse(readFileSync(f, "utf8"));
const REFUSED = /\$[A-Za-z_{(]|\b(CLAUDE|AGENTS|GEMINI)\.md\b|\.mcp\.json|settings(\.local)?\.json|\bgh auth\b|\/plugin (install|marketplace)|\b(npm|npx|pnpm|yarn|pipx?|uvx|brew|curl|wget) |\b(Pre|Post)ToolUse|\bSession(Start|End)\b|\bUserPromptSubmit\b|--(allowedTools|dangerously[\w-]+)|&#?\w+;/;
const HUB_ONLY = new Set(["foreman-guard"]); // not meant for the directory: it needs hooks and set-up steps
const problems = [];
const fail = (who, what) => problems.push(`${who}: ${what}`);

const market = json(".claude-plugin/marketplace.json");
const hubReadme = readFileSync("README.md", "utf8");
const folders = readdirSync("plugins", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

for (const name of folders) {
  const dir = `plugins/${name}`;
  const manifest = `${dir}/.claude-plugin/plugin.json`;
  if (!existsSync(manifest)) {
    fail(name, "no .claude-plugin/plugin.json");
    continue;
  }
  let plugin;
  try {
    plugin = json(manifest);
  } catch (error) {
    fail(name, `plugin.json isn't valid JSON: ${error.message}`);
    continue;
  }
  if (plugin.name !== name) fail(name, `plugin.json says "${plugin.name}", but the folder is "${name}"`);
  if (!/^\d+\.\d+\.\d+$/.test(plugin.version ?? "")) fail(name, "version must look like 1.2.3");
  if (!plugin.description) fail(name, "no description");
  if (!plugin.author?.name) fail(name, "no author.name");
  if (!existsSync(`${dir}/LICENSE`)) fail(name, "no LICENSE");

  if (plugin.version && !notes(dir, plugin.version)) fail(name, `CHANGELOG.md says nothing under "## ${plugin.version}". That text becomes the release notes.`);

  // The directory shows this README as the listing and wants 40 words outside code blocks.
  const readme = existsSync(`${dir}/README.md`) ? readFileSync(`${dir}/README.md`, "utf8") : "";
  const words = [...readme.matchAll(/```[\s\S]*?```|<[^>]*>|([A-Za-z']{2,})/g)].filter((m) => m[1]);
  if (words.length < 40) fail(name, `README.md has ${words.length} words outside code, needs 40`);

  // Words that Anthropic's directory refuses in a plugin's text. Its own check runs only after a submission.
  if (!HUB_ONLY.has(name)) for (const file of git("ls-files", dir).split("\n").filter((f) => /\.(md|json|ya?ml|txt)$/.test(f))) {
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      const word = line.match(REFUSED)?.[0];
      if (word) fail(name, `${file.slice(dir.length + 1)}:${i + 1} has "${word.trim()}", which Anthropic's directory refuses. See docs/publishing.md.`);
    });
  }

  const entry = market.plugins.find((p) => p.name === name);
  if (!entry) fail(name, "not listed in .claude-plugin/marketplace.json");
  else if (entry.source !== `./${dir}`) fail(name, `marketplace.json source must be "./${dir}"`);
  if (!hubReadme.includes(`(${dir})`)) fail(name, "not linked in the main README.md");

  const tag = `${name}--v${plugin.version}`;
  if (git("tag", "--list", tag) && git("diff", "--name-only", tag, "--", dir)) {
    fail(name, `version ${plugin.version} is already released, and files changed since then. Raise the version.`);
  }
}
for (const p of market.plugins) {
  if (typeof p.source === "string" && !folders.includes(p.name)) fail(p.name, "listed in marketplace.json, but has no folder");
}

if (problems.length) {
  console.error(problems.map((p) => `✘ ${p}`).join("\n"));
  process.exit(1);
}
console.log(`✔ ${folders.length} plugin(s) ready: ${folders.join(", ")}`);
