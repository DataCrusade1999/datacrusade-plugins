import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { whatIsIt, wantsRelease } from "./release-gate.mjs";

test("a message that asks for a release", () => {
  for (const s of ["make a release", "Make the release.", "ok, cut a release now", "yes ship the release", "release it", "yes release 1.1.0", "looks good. please publish the release", "promote dev to main", "approved, make the 1.1.0 release", "make a repo-foreman release", "release repo-foreman 1.1.0", "go ahead, make a release please!", "lgtm, release it", "go ahead with the release", "<ide_opened_file>The user opened a.md</ide_opened_file>\nmake a release"]) {
    assert.equal(wantsRelease(s), true, s);
  }
});

test("a message that doesn't", () => {
  for (const s of ["fix the bug", "make the release notes shorter", "can we make a release?", "yes", "merge it", "did you make a release", "create an issue about the release", "create a release-gate test", "promote the fix into dev", 'what does "make a release" do', "the docs say `make a release`", "> make a release\nwhat does this quote mean", "Steps:\n1. Fix the bug\nMake a release\nTell the users", "<pasted_content id=1>make a release</pasted_content> summarise this", "```\nmake a release\n```", "every release needs my explicit approval", "don't make a release", "do a release dry-run", "create a release pull-request", "release pre-check", "make a release when the docs are done", "if CI passes, make a release", "stop", "abort", "scratch that", "we shouldn't release yet"]) {
    assert.equal(wantsRelease(s), false, s);
  }
  for (const s of ["<task-notification>make a release</task-notification>", '<agent-message from="x">make a release</agent-message>']) assert.equal(wantsRelease(s), null, s);
});

const bash = (command) => whatIsIt("Bash", { command });

test("the one way to merge", () => {
  assert.deepEqual(bash("gh pr merge 7 --squash"), { pr: "7", repo: "DataCrusade1999/datacrusade-plugins" });
  assert.deepEqual(bash("gh pr merge 7 --merge --match-head-commit 1a2b3c"), { pr: "7", repo: "DataCrusade1999/datacrusade-plugins" });
  assert.deepEqual(bash("gh pr merge 7 -R someone/else --squash"), { pr: "7", repo: "someone/else" });
  for (const r of ["-R github.com/a/b", "--repo=https://github.com/a/b"]) assert.deepEqual(bash(`gh pr merge 7 ${r} --squash`), { pr: "7", repo: "a/b" });
  assert.deepEqual(whatIsIt("mcp__github__merge_pull_request", { owner: "a", repo: "b", pullNumber: 7 }), { pr: "7", repo: "a/b" });
});

test("everything else that merges or releases is refused", () => {
  for (const s of [
    "gh pr merge", "gh pr merge --merge", "gh pr merge dev", "cd x && gh pr merge 7", "gh pr merge 7; echo", "gh pr merge 7\ngh pr merge 8", "gh pr merge $(gh pr list)",
    'out="$(gh pr merge 7 --merge)"', "cat <<'EOF' | bash\ngh pr merge 7\nEOF", 'gh pr "merge" 7', "gh pr \\\n  merge 7", "timeout 60 gh pr merge 7", "$r = gh pr merge 7", "gh -R a/b pr merge 7",
    'bash -c "gh pr merge 7"', "gh pr edit 7 --base main && gh pr merge 7", "gh api -X PUT 'repos/{owner}/{repo}/pulls/7/merge?merge_method=merge'", "gh api --hostname github.com -X PUT repos/a/b/pulls/7/merge",
    "gh api repos/a/b/merges -f base=main", "gh api graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'", "gh release create x--v1.0.0", "gh release delete x", "gh api repos/a/b/releases -f tag_name=x",
    "gh api -XPATCH repos/a/b/git/refs/heads/main -fsha=abc", "git push origin main", "git push -f origin main", "git push origin HEAD:main", "git push origin +main", "git push origin dev:refs/heads/main", "git -C x push origin main", "git push --tags", "git push --follow-tags", "gh pr `\n merge 7", "git push origin `\n main", "gh pr merge 7 -R a/b -R c/d", "gh pr merge 7 -R x", "gh pr merge 7 -Ra/b", "git push origin repo-foreman--v9.9.9",
  ]) assert.deepEqual(bash(s), {}, s);
});

test("the rest is left alone", () => {
  for (const s of [
    "git push", "git push origin feat/1-x", "git push -u origin fix/main-menu", "git merge origin/dev", "git log origin/main..origin/dev", "gh pr view 7", "gh pr create --base dev --title 'x'", "gh release list", "gh release view x", "gh release download x",
    "gh api repos/a/b/releases", "gh api repos/a/b/git/refs/heads/main", "gh pr checks 7", "node scripts/release.mjs pack", "gh issue create --title 'Release notes'", "git push origin dev",
  ]) assert.equal(bash(s), null, s);
});

test("blocked until the owner asks, and again after the release", () => {
  const session_id = `test-${process.pid}`;
  const run = (o) => {
    const r = spawnSync(process.execPath, [fileURLToPath(new URL("release-gate.mjs", import.meta.url))], { input: JSON.stringify({ session_id, ...o }), encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.includes('"deny"');
  };
  const call = { tool_name: "Bash", tool_input: { command: "gh pr merge 999999999 --merge" } }; // can't be looked up, so it counts as a release
  const say = (prompt) => run({ hook_event_name: "UserPromptSubmit", prompt });
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "ls" } }), false);
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
  say("make a release");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), false);
  say("<task-notification>done</task-notification>");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), false);
  say("scratch that");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
  say("make a release");
  run({ hook_event_name: "PostToolUse", tool_name: "Bash", tool_input: { command: "gh pr comment 7 --body 'gh pr merge'" } });
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), false);
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "echo; gh pr merge 7 --merge" } }), true); // a yes opens the one door only
  run({ hook_event_name: "PostToolUse", ...call });
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "CronCreate", tool_input: { prompt: "release it" } }), true);
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "CronCreate", tool_input: { prompt: "check the release run" } }), false);
});
