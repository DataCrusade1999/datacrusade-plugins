// Tests the scripts that check, pack and describe the plugins, on a small hub made for each test.
//   node --test scripts/hub.test.mjs
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { test } from "node:test";

const here = import.meta.dirname;
const words = "This plugin does one thing and says so in plain words. ".repeat(6);

/** A hub with one good plugin. `files` replaces or adds files; null leaves one out. */
function hub(t, files = {}) {
  const dir = mkdtempSync(join(tmpdir(), "hub-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", ...args], { encoding: "utf8" });
  const write = (more) => {
    for (const [name, text] of Object.entries(more)) {
      if (text === null) continue;
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), typeof text === "string" ? text : JSON.stringify(text));
    }
    git("add", "-A");
    git("commit", "-qm", "x", "--allow-empty");
  };
  git("init", "-q");
  write({
    "README.md": "[one](plugins/one)",
    ".claude-plugin/marketplace.json": { plugins: [{ name: "one", source: "./plugins/one" }] },
    "plugins/one/.claude-plugin/plugin.json": { name: "one", version: "1.1.0", description: "d", author: { name: "a" } },
    "plugins/one/LICENSE": "MIT",
    "plugins/one/README.md": words,
    "plugins/one/CHANGELOG.md": "# Changelog\n\n## 1.1.0\n\nNew things.\n\n## 1.0.0\n\nFirst.\n",
    ...files,
  });
  const run = (script, args = [], env = {}) => {
    const clean = { ...process.env, GITHUB_STEP_SUMMARY: "", GITHUB_OUTPUT: "", GITHUB_BASE_REF: "", GITHUB_EVENT_NAME: "", ...env };
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(here, script), ...args], { cwd: dir, encoding: "utf8", env: clean });
    return { status, out: stdout + stderr };
  };
  return { dir, git, write, run };
}

test("a good plugin passes", (t) => {
  const { status, out } = hub(t).run("check.mjs");
  assert.equal(status, 0, out);
  assert.match(out, /1 plugin\(s\) ready: one/);
});

const manifest = (change) => ({ "plugins/one/.claude-plugin/plugin.json": { name: "one", version: "1.1.0", description: "d", author: { name: "a" }, ...change } });
for (const [what, files, says] of [
  ["no plugin.json", { "plugins/one/.claude-plugin/plugin.json": null }, /no .claude-plugin\/plugin.json/],
  ["a plugin.json that can't be read", { "plugins/one/.claude-plugin/plugin.json": "{" }, /isn't valid JSON/],
  ["another name than its folder", manifest({ name: "two" }), /the folder is "one"/],
  ["a version that isn't one", manifest({ version: "1.1" }), /must look like 1.2.3/],
  ["no license", { "plugins/one/LICENSE": null }, /no LICENSE/],
  ["no changelog for its version", { "plugins/one/CHANGELOG.md": "## 1.0.0\n\nFirst." }, /says nothing under "## 1.1.0"/],
  ["a short README", { "plugins/one/README.md": "Short." }, /1 words outside code, needs 40/],
  ["words that the directory refuses", { "plugins/one/guide.md": "First\nrun npm install" }, /guide.md:2 has "npm"/],
  ["no place in the marketplace", { ".claude-plugin/marketplace.json": { plugins: [] } }, /not listed/],
  ["no link in the hub's README", { "README.md": "" }, /not linked/],
  ["a marketplace entry without a folder", { ".claude-plugin/marketplace.json": { plugins: [{ name: "one", source: "./plugins/one" }, { name: "gone", source: "./plugins/gone" }] } }, /gone: listed in marketplace.json, but has no folder/],
]) {
  test(`check fails on ${what}`, (t) => {
    const { status, out } = hub(t, files).run("check.mjs");
    assert.equal(status, 1, out);
    assert.match(out, says);
  });
}

test("a change after the release needs a new version", (t) => {
  const { git, write, run } = hub(t);
  git("tag", "one--v1.1.0");
  assert.equal(run("check.mjs").status, 0);
  write({ "plugins/one/new.md": "new" });
  assert.match(run("check.mjs").out, /1.1.0 is already released/);
  write({ ...manifest({ version: "1.2.0" }), "plugins/one/CHANGELOG.md": "## 1.2.0\n\nMore." });
  assert.equal(run("check.mjs").status, 0);
});

test("pack takes only versions without a tag, and only the plugin's files", (t) => {
  const { dir, git, run } = hub(t);
  git("tag", "one--v1.0.0");
  assert.match(run("release.mjs", ["pack"], { GITHUB_OUTPUT: join(dir, "output") }).out, /Packed one-1.1.0.tar.gz/);
  assert.equal(readFileSync(join(dir, "output"), "utf8"), "names=one\n");
  const files = execFileSync("tar", ["-tzf", "one-1.1.0.tar.gz"], { cwd: join(dir, "dist"), encoding: "utf8" }).split("\n");
  assert.ok(files.includes("one/README.md") && files.every((f) => f === "" || f.startsWith("one/")), files.join());
  git("tag", "one--v1.1.0");
  assert.match(run("release.mjs", ["pack"]).out, /No new version/);
});

// The stand-in for gh is a shell script, which Windows doesn't start as a program.
test("verify checks each release of this commit, and fails on one that can be changed or isn't genuine", { skip: process.platform === "win32" }, (t) => {
  const { dir, git, run } = hub(t);
  const bin = mkdtempSync(join(tmpdir(), "bin-"));
  t.after(() => rmSync(bin, { recursive: true, force: true }));
  writeFileSync(join(bin, "gh"), '#!/bin/sh\necho "$*" >> "$CALLS"\ncase "$1" in api) echo "$IMMUTABLE" ;; attestation) exit "$FORGED" ;; esac\n');
  chmodSync(join(bin, "gh"), 0o755);
  const calls = join(dir, "calls");
  const env = { PATH: bin + delimiter + process.env.PATH, CALLS: calls, IMMUTABLE: "true", FORGED: "0", GITHUB_REPOSITORY: "o/r" };
  assert.match(run("release.mjs", ["verify"], env).out, /released nothing/);
  git("tag", "one--v1.1.0");
  const good = run("release.mjs", ["verify"], env);
  assert.equal(good.status, 0, good.out);
  assert.match(good.out, /one--v1.1.0 is genuine/);
  assert.match(readFileSync(calls, "utf8"), /attestation verify dist\/one-1.1.0.tar.gz -R o\/r --signer-workflow o\/r\/.github\/workflows\/plugins.yml --source-ref refs\/heads\/main/);
  assert.match(run("release.mjs", ["verify"], { ...env, IMMUTABLE: "false" }).out, /can still be changed/);
  assert.notEqual(run("release.mjs", ["verify"], { ...env, FORGED: "1" }).status, 0);
});

test("release.mjs does nothing without a step it knows", (t) => {
  assert.equal(hub(t).run("release.mjs").status, 2);
});

test("the release notes are the text of that version alone", async () => {
  const { notes } = await import("./plugins.mjs");
  const dir = mkdtempSync(join(tmpdir(), "notes-"));
  writeFileSync(join(dir, "CHANGELOG.md"), "# Changelog\n\n## [1.10.0] - 2026-01-02\n\nTen.\n\n### Fixed\n\nA bug.\n\n## 1.1.0\n\nOne.\n");
  assert.equal(notes(dir, "1.10.0"), "Ten.\n\n### Fixed\n\nA bug.");
  assert.equal(notes(dir, "1.1.0"), "One.");
  assert.equal(notes(dir, "1.0.0"), "");
  rmSync(dir, { recursive: true });
});

const all = (kind, result) => JSON.stringify(Object.fromEntries(kind.map((id) => [id, result])));
const CHECKS = ["folders", "scripts", "gate", "pack", "market", "directory"];

test("the summary of a release pull request says that merging it is the release", (t) => {
  const { git, run } = hub(t);
  git("tag", "one--v1.0.0");
  const { out } = run("summary.mjs", ["check"], { OUTCOMES: all(CHECKS, "success"), GITHUB_BASE_REF: "main" });
  assert.match(out, /All checks passed/);
  assert.match(out, /\| 1.1.0 \| 1.0.0 \| 🚀/);
  assert.match(out, /is the release/);
});

test("the summary quotes a failure, and never calls a run that stopped a success", (t) => {
  const { dir, run } = hub(t);
  writeFileSync(join(dir, "folders.txt"), "\u001b[31m✘ one: no LICENSE\u001b[0m\n");
  const failed = run("summary.mjs", ["check"], { OUTCOMES: JSON.stringify({ folders: "failure" }), LOGS: dir }).out;
  assert.match(failed, /❌ 1 of 6 checks failed/);
  assert.match(failed, /~~~~text\n✘ one: no LICENSE\n~~~~/);
  assert.match(run("summary.mjs", ["check"], { OUTCOMES: all(CHECKS, "skipped") }).out, /Not every check ran/);
  assert.match(run("summary.mjs", ["lint"], { OUTCOMES: "{}" }).out, /Not every check ran/);
});

test("text in a table can't end its cell", (t) => {
  const { dir, run } = hub(t);
  writeFileSync(join(dir, "score.json"), JSON.stringify({ score: 5, date: "2026-01-01", checks: [{ name: "One", score: 5, reason: "a | b \\| c", documentation: { url: "https://example.com" } }] }));
  assert.ok(run("summary.mjs", ["scorecard", "score.json"]).out.includes("| a \\| b \\\\\\| c |"));
});

test("the summary after a release names what went out", (t) => {
  const { run } = hub(t);
  assert.match(run("summary.mjs", ["release"], { RESULT: "success", RELEASED: "one" }).out, /Released one 1.1.0/);
  assert.match(run("summary.mjs", ["release"], { RESULT: "success" }).out, /Nothing to release/);
  assert.match(run("summary.mjs", ["release"], { RESULT: "failure" }).out, /didn't finish/);
});
