#!/usr/bin/env node
// Checks every plugin folder against the rules in docs/publishing.md.
// Usage: node scripts/check.mjs [base-commit]
//   With a base commit it also fails when a plugin changed without a new version:
//   people who installed the old version would never get the change.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const base = process.argv[2];
const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const json = (f) => JSON.parse(readFileSync(f, "utf8"));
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
  const plugin = json(manifest);
  if (plugin.name !== name) fail(name, `plugin.json says "${plugin.name}", but the folder is "${name}"`);
  if (!/^\d+\.\d+\.\d+$/.test(plugin.version ?? "")) fail(name, "version must look like 1.2.3");
  if (!plugin.description) fail(name, "no description");
  if (!plugin.author?.name) fail(name, "no author.name");
  if (!existsSync(`${dir}/LICENSE`)) fail(name, "no LICENSE");

  // The directory shows this README as the listing and wants 40 words outside code blocks.
  const readme = existsSync(`${dir}/README.md`) ? readFileSync(`${dir}/README.md`, "utf8") : "";
  const words = readme.replace(/```[\s\S]*?```/g, "").replace(/<[^>]*>/g, "").match(/[A-Za-z']{2,}/g) ?? [];
  if (words.length < 40) fail(name, `README.md has ${words.length} words outside code, needs 40`);

  const entry = market.plugins.find((p) => p.name === name);
  if (!entry) fail(name, "not listed in .claude-plugin/marketplace.json");
  else if (entry.source !== `./${dir}`) fail(name, `marketplace.json source must be "./${dir}"`);
  if (!hubReadme.includes(`(${dir})`)) fail(name, "not linked in the main README.md");

  if (base && git("diff", "--name-only", base, "HEAD", "--", dir)) {
    let old;
    try {
      old = JSON.parse(git("show", `${base}:${manifest}`)).version;
    } catch {
      old = undefined; // a new plugin
    }
    if (old === plugin.version) fail(name, `files changed but the version is still ${old}`);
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
