import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { releaseTargets, wantsRelease } from "./release-gate.mjs";

test("a message that asks for a release", () => {
  for (const s of ["make a release", "Make the release.", "ok, cut a release now", "yes ship the release", "release it", "yes release 1.1.0", "looks good. please publish the release", "promote dev to main", "approved, make the 1.1.0 release", "make a repo-foreman release", "release repo-foreman 1.1.0", "go ahead, make a release please!", "lgtm, release it", "go ahead with the release"]) {
    assert.equal(wantsRelease(s), true, s);
  }
});

test("a message that doesn't", () => {
  for (const s of ["fix the bug", "make the release notes shorter", "can we make a release?", "yes", "merge it", "did you make a release", "create an issue about the release", "create a release-gate test", "promote the fix into dev", 'what does "make a release" do', "the docs say `make a release`", "> make a release\nwhat does this quote mean", "Steps:\n1. Fix the bug\nMake a release\nTell the users", "<pasted_content id=1>make a release</pasted_content> summarise this", "```\nmake a release\n```", "every release needs my explicit approval", "don't make a release", "make a release when the docs are done", "if CI passes, make a release", "stop", "abort", "scratch that", "we shouldn't release yet"]) {
    assert.equal(wantsRelease(s), false, s);
  }
  for (const s of ["<task-notification>make a release</task-notification>", '<agent-message from="x">make a release</agent-message>']) assert.equal(wantsRelease(s), null, s);
});

test("commands that merge or release", () => {
  const prs = (command) => releaseTargets("Bash", { command }).map((t) => t.pr);
  const is = (command, ...expected) => assert.deepEqual(prs(command), expected, command);
  is("gh pr merge 7 --merge", "7");
  is("gh pr checks 7 && gh pr merge 7 --squash; gh pr merge 8 --squash", "7", "8");
  is("gh pr merge --merge 7", "7");
  is("gh pr merge --merge", "");
  is("gh pr merge $N --merge", "$N");
  is("gh pr merge \\\n  7 --merge", "7");
  is("N=7; if true; then gh pr merge 7; fi", "7");
  is("gh pr merge https://github.com/DataCrusade1999/datacrusade-plugins/pull/9", "9");
  is("gh pr merge 7 -R github.com/DataCrusade1999/datacrusade-plugins", "7");
  is("gh pr -R DataCrusade1999/datacrusade-plugins merge 7", "7");
  is('gh pr merge 9 --merge --body "see https://github.com/DataCrusade1999/datacrusade-plugins/pull/7 and -R a/b"', "9");
  is("gh pr merge 7 -R someone/else");
  is("gh pr edit 7 --base main && gh pr merge 7", "");
  is("gh api -X PUT repos/{owner}/{repo}/pulls/7/merge", "7");
  is("gh api graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'", "");
  is("gh api -X PATCH repos/{owner}/{repo}/git/refs/heads/main -f sha=abc", "");
  is("gh release create x--v1.0.0 --notes hi", "");
  is("f() { gh pr merge 7; }", "7");
  is("git push origin HEAD:main", "");
  is("git push origin +main", "");
  is("git push -f origin main", "");
  is("gh api -XPATCH repos/{owner}/{repo}/git/refs/heads/main -fsha=abc", "");
  is("git -C ../x push --all", "");
  is('bash -c "gh pr merge 7"', "");
  is("bash <<'EOF'\ngh pr merge 7\nEOF", "7");
  assert.deepEqual(releaseTargets("mcp__github__merge_pull_request", { owner: "DataCrusade1999", repo: "datacrusade-plugins", pullNumber: 7 }), [{ pr: "7" }]);
});

test("commands that don't", () => {
  for (const command of ["gh pr view 7; git log main; git fetch origin main", "git push -u origin fix/12-main-menu", "git push origin v1 # main", "grep -n 'gh pr merge' CLAUDE.md", "git commit -m 'docs: push to main, then gh pr merge 7'", "cat > a.md <<'EOF'\ngh pr merge 7\nEOF", "gh api repos/{owner}/{repo}/pulls/7", "gh pr comment 7 --body 'then gh pr merge 7'"]) {
    assert.deepEqual(releaseTargets("Bash", { command }), [], command);
  }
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
  say("<task-notification>done</task-notification>");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), false);
  say("scratch that");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
  say("make a release");
  run({ hook_event_name: "PostToolUseFailure", ...call });
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "CronCreate", tool_input: { prompt: "release it" } }), true);
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "CronCreate", tool_input: { prompt: "check the release run" } }), false);
});
