import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { releaseTargets, wantsRelease } from "./release-gate.mjs";

test("a message that asks for a release", () => {
  for (const s of ["make a release", "Make the release.", "ok, cut a release now", "yes ship the release", "release it", "yes release 1.1.0", "looks good. please publish the release", "promote dev to main", "make a release, and don't touch the wiki", "approved, make the 1.1.0 release"]) {
    assert.equal(wantsRelease(s), true, s);
  }
});

test("a message that doesn't", () => {
  for (const s of ["fix the bug", "make the release notes shorter", "can we make a release?", "what is in the release", "yes", "merge it", "> make a release\nwhat does this quote mean", "<task-notification>make a release</task-notification>", '<agent-message from="x">make a release</agent-message>', "<pasted_content id=1>make a release</pasted_content> summarise this", "```\nmake a release\n```", "every release needs my explicit approval"]) {
    assert.equal(wantsRelease(s) === true, false, s);
  }
  for (const s of ["don't make a release", "unless i say make a release don't go ahead", "make a release when the docs are done", "hold the release"]) {
    assert.equal(wantsRelease(s), false, s);
  }
});

test("commands that merge or release", () => {
  const prs = (command) => releaseTargets("Bash", { command }).map((t) => t.pr);
  assert.deepEqual(prs("gh pr merge 7 --merge"), ["7"]);
  assert.deepEqual(prs("gh pr checks 7 && gh pr merge 7 --squash; gh pr merge 8 --squash"), ["7", "8"]);
  assert.deepEqual(prs("gh pr merge --merge 7"), [""]);
  assert.deepEqual(prs("gh pr merge $N --merge"), [""]);
  assert.deepEqual(prs("gh pr merge https://github.com/DataCrusade1999/datacrusade-plugins/pull/9"), ["9"]);
  assert.deepEqual(prs("gh pr merge 7 -R someone/else"), []);
  assert.deepEqual(prs("gh api -X PUT repos/{owner}/{repo}/pulls/7/merge"), ["7"]);
  assert.deepEqual(prs("git push origin HEAD:main"), [""]);
  assert.deepEqual(prs("git push -u origin fix/12-main-menu"), []);
  assert.deepEqual(prs("gh release create x--v1.0.0"), [""]);
  assert.deepEqual(prs("gh pr view 7; git log main; git fetch origin main"), []);
  assert.deepEqual(releaseTargets("mcp__github__merge_pull_request", { owner: "DataCrusade1999", repo: "datacrusade-plugins", pullNumber: 7 }), [{ pr: "7" }]);
});

test("blocked until the owner asks, and again after the release", () => {
  const session_id = `test-${process.pid}`;
  const run = (o) => {
    const r = spawnSync(process.execPath, [fileURLToPath(new URL("release-gate.mjs", import.meta.url))], { input: JSON.stringify({ session_id, ...o }), encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.includes('"deny"');
  };
  const call = { tool_name: "Bash", tool_input: { command: "gh pr merge --merge" } };
  const say = (prompt) => run({ hook_event_name: "UserPromptSubmit", prompt });
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "ls" } }), false);
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
  say("make a release");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), false);
  say("wait, hold the release");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
  say("make a release");
  run({ hook_event_name: "PostToolUse", ...call });
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
});
