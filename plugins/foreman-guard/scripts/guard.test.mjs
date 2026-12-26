import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { closes, issueProblems, openPush, pullRequestProblems, readRules, wantsRelease as wants, whatIsIt as what } from "./guard.mjs";

const rules = {
  collect: "dev",
  promotions: { stage: "dev", main: "stage" },
  release: ["main"],
  names: ["repo-foreman"],
  stacked: true,
  issue: "except-docs",
  docs: ["*.md", "docs/**"],
  branch: "^[a-z]+/(?<issue>\\d+)-[a-z0-9-]+$",
  issueNeeds: { tldr: true, labels: ["^p\\d$"], milestone: true, board: true },
};
const wantsRelease = (prompt) => wants(prompt, rules);
const whatIsIt = (tool, input) => what(tool, input, rules);

test("a message that asks for a release", () => {
  for (const s of ["make a release", "Make the release.", "ok, cut a release now", "yes ship the release", "release it", "yes release 1.1.0", "looks good. please publish the release", "promote stage to main", "approved, make the 1.1.0 release", "make a repo-foreman release", "release repo-foreman 1.1.0", "go ahead, make a release please!", "lgtm, release it", "go ahead with the release", "<ide_opened_file>The user opened a.md</ide_opened_file>\nmake a release"]) {
    assert.equal(wantsRelease(s), true, s);
  }
});

test("a message that doesn't", () => {
  for (const s of ["fix the bug", "make the release notes shorter", "can we make a release?", "yes", "merge it", "did you make a release", "create an issue about the release", "create a release-gate test", "promote the fix into dev", 'what does "make a release" do', "the docs say `make a release`", "> make a release\nwhat does this quote mean", "Steps:\n1. Fix the bug\nMake a release\nTell the users", "<pasted_content id=1>make a release</pasted_content> summarise this", "```\nmake a release\n```", "every release needs my explicit approval", "don't make a release", "do a release dry-run", "create a release pull-request", "release pre-check", "make a release when the docs are done", "if CI passes, make a release", "stop", "abort", "scratch that", "we shouldn't release yet"]) {
    assert.equal(wantsRelease(s), false, s);
  }
  for (const s of ["<task-notification>make a release</task-notification>", '<agent-message from="x">make a release</agent-message>']) assert.equal(wantsRelease(s), null, s);
  assert.equal(wantsRelease("<task-notification>a</task-notification>\n<system-reminder>b</system-reminder>\n"), null, "two in one message");
  // Only a whole message of that kind is one. With words of the owner's around it, it counts as theirs, and takes a yes back.
  for (const s of ["stop\n<system-reminder>a pasted log</system-reminder>", "<system-reminder>a pasted log</system-reminder>\nstop", "why did it say [SYSTEM NOTIFICATION]?", "<system-reminder>x</system-reminder> make a release", "<system-reminder>a</system-reminder> stop <system-reminder>b</system-reminder>"]) assert.equal(wantsRelease(s), false, s);
});

const bash = (command) => whatIsIt("Bash", { command });

test("the one way to merge", () => {
  assert.deepEqual(bash("gh pr merge 7 --squash"), { pr: "7", repo: undefined, deletes: false });
  assert.deepEqual(bash("gh pr merge 7 --merge --match-head-commit 1a2b3c4d"), { pr: "7", repo: undefined, deletes: false });
  assert.deepEqual(bash("gh pr merge 7 -R someone/else --squash"), { pr: "7", repo: "someone/else", deletes: false });
  for (const r of ["-R github.com/a/b", "--repo=https://github.com/a/b"]) assert.deepEqual(bash(`gh pr merge 7 ${r} --squash`), { pr: "7", repo: "a/b", deletes: false });
  assert.deepEqual(whatIsIt("mcp__github__merge_pull_request", { owner: "a", repo: "b", pullNumber: 7 }), { pr: "7", repo: "a/b" });
});

test("everything else that merges or releases is refused", () => {
  for (const s of [
    "gh pr merge", "gh pr merge --merge", "gh pr merge dev", "cd x && gh pr merge 7", "gh pr merge 7; echo", "gh pr merge 7\ngh pr merge 8", "gh pr merge $(gh pr list)",
    'out="$(gh pr merge 7 --merge)"', "cat <<'EOF' | bash\ngh pr merge 7\nEOF", 'gh pr "merge" 7', "gh pr \\\n  merge 7", "timeout 60 gh pr merge 7", "$r = gh pr merge 7", "gh -R a/b pr merge 7",
    'bash -c "gh pr merge 7"', "gh pr edit 7 --base main && gh pr merge 7", "gh api -X PUT 'repos/{owner}/{repo}/pulls/7/merge?merge_method=merge'", "gh api --hostname github.com -X PUT repos/a/b/pulls/7/merge",
    "gh api repos/a/b/merges -f base=main", "gh api graphql -f query='mutation { mergePullRequest(input: {}) { clientMutationId } }'", "gh release create x--v1.0.0", "gh release delete x", "gh release -R a/b create v1", "gh release --repo=a/b create v1", "gh release --repo a/b edit v1", "gh release -R a/b --x delete v1", "curl -X PUT https://api.github.com/repos/a/b/pulls/7/merge", "echo pr; gh pr merge 7", "gh api repos/a/b/releases -f tag_name=x",
    "gh api -XPATCH repos/a/b/git/refs/heads/main -fsha=abc", "git push origin main", "git push -f origin main", "git push origin HEAD:main", "git push origin +main", "git push origin dev:refs/heads/main", "git -C x push origin main", "git push --tags", "git push --branches origin", "git push --follow-tags", "gh pr `\n merge 7", "git push origin `\n main", "gh pr merge 7 -R a/b -R c/d", "gh pr merge 7 -R x", "gh pr merge 7 -Ra/b", "gh pr merge 7 -sR a/b", "gh pr merge 7 --merge --auto", "gh pr merge 7 --admin --merge", "git push origin repo-foreman--v9.9.9",
  ]) assert.deepEqual(bash(s), {}, s);
});

test("the rest is left alone", () => {
  for (const s of [
    "git push", "git push origin feat/1-x", "git push -u origin fix/main-menu", "git merge origin/dev", "git log origin/main..origin/dev", "gh pr view 7", "gh pr create --base dev --title 'x'", "gh release list", "gh release view x", "gh release download x",
    "gh api repos/a/b/releases", "gh api repos/a/b/git/refs/heads/main", "gh pr checks 7", "node scripts/release.mjs pack", "gh issue create --title 'Release notes'", "git push origin dev", "cat .claude/skills/merge-pr/SKILL.md", "git diff -- src/merge.js", "grep -rn createRef src", "gh release --repo a/b view create-notes", "gh pr view 7\ngit log --merge", "git push origin dev; git log main", "gh release view x --json create",
  ]) assert.equal(bash(s), null, s);
});

test("a repo that names no release branch", () => {
  const none = { ...rules, release: [] };
  for (const command of ["gh release create v1.0.0", "git push origin v1.0.0", "gh pr merge --squash", "gh pr merge 7 --squash"]) assert.equal(what("Bash", { command }, none), null, command);
  assert.equal(what("mcp__github__push_files", { owner: "a", repo: "b" }, none), null);
});

test("files written through a connected tool", () => {
  const file = (branch) => whatIsIt("mcp__github__push_files", { owner: "a", repo: "b", branch });
  assert.deepEqual(file("main"), { file: true, repo: "a/b" });
  assert.deepEqual(file(undefined), { file: true, repo: "a/b" });
  assert.equal(file("feat/1-x"), null);
});

test("a push that doesn't say which branch", () => {
  for (const s of ["git push", "git push -q", "git push origin", "git push -u origin HEAD", "git -C x push", "git checkout main && git push", "git push 2>&1 | tail", 'git -C "release copy" push', "git -C 'release (copy)' push origin", "git -C release\\ copy push", `bash -c 'git -C "a b" push'`, 'bash -c "git push"', "git --git-dir x/.git push", "git push -o ci.skip origin", "git push # publish it", 'git -C "Ann\'s copy" push', "git push > push.log", "git push>push.log", "git push>/dev/null 2>&1", "git push *> $null", "git push origin $BRANCH", 'git push origin "$(git branch --show-current)"', "git push origin HEAD:$BRANCH", "git push origin 2> push.log", "git push origin < /dev/null", "& { git push origin }", "if ($ok) {git push}", '& "C:\\Program Files\\Git\\cmd\\git.exe" push', "git -c a=b --no-pager push", "git log; git push", "git -C git push"]) assert.equal(openPush(s), true, s);
  for (const s of ["git push origin feat/1-x", "git push -u origin feat/1-x 2>&1 | tail", "git push origin HEAD:feat/1-x", "git stash push -m x", "git stash push", "git log --grep push", "npm run push", 'git -C "release copy" push origin feat/1-x', 'git commit -m "push it"', "git push origin feat/1-x > push.log", "git push origin feat/1-x>push.log", "git push ${REMOTE} feat/1-x"]) assert.equal(openPush(s), false, s);
});

test("a very long command is checked in no time", () => {
  // In a process of its own, so that a pattern that takes minutes fails the test and doesn't hold it up.
  const script = `
    const { openPush, whatIsIt } = await import(${JSON.stringify(new URL("guard.mjs", import.meta.url).href)});
    const rules = ${JSON.stringify(rules)};
    const many = (text) => text.repeat(400_000 / text.length);
    const wrong = [];
    for (const flags of [" --x", " -C --=!", " -- -", " -C x", " --x=y"]) {
      if (openPush("git" + many(flags) + " log")) wrong.push(flags + " log");
      if (!openPush("git" + many(flags) + " push")) wrong.push(flags + " push");
    }
    for (const word of ["word ", "api ", "https: ", "pr ", "release -a ", "release -a b ", "push ", "git ", "git -C ", "git push ", "graphql ", "-X ", "1", '"', "' ", "\\\\ "]) {
      const long = many(word);
      openPush(long);
      openPush("git push " + long);
      whatIsIt("Bash", { command: long }, rules);
      if (!whatIsIt("Bash", { command: long + "\\ngh pr merge 7" }, rules)) wrong.push(word);
    }
    console.log(JSON.stringify(wrong));`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", script], { encoding: "utf8", timeout: 20000 });
  assert.equal(r.signal, null, "it took more than 20 seconds");
  assert.equal(r.stdout.trim(), "[]", r.stderr);
});

const pr = (o) => pullRequestProblems({ baseRefName: "dev", headRefName: "fix/12-x", isCrossRepository: false, author: {}, body: "Closes #12", files: [{ path: "src/a.js" }], changedFiles: o.files?.length ?? 1, ...o }, ["feat/3-y"], rules, "a/b");

test("pull requests that keep to the rules", () => {
  for (const o of [
    {}, { baseRefName: "feat/3-y" }, { baseRefName: "stage", headRefName: "dev", body: "" }, { baseRefName: "main", headRefName: "stage", body: "" }, { baseRefName: "stage", headRefName: "main", body: "" }, { headRefName: "stage", body: "" }, { author: { is_bot: true, login: "app/dependabot" }, body: "", headRefName: "dependabot/npm/x" },
    { body: "", headRefName: "typo", files: [{ path: "README.md" }, { path: "docs/a/b.png" }] }, { isCrossRepository: true, headRefName: "patch-1" }, { body: "Closes #1, fixes #12" }, { body: "Closes a/b#12" }, { body: "Closes https://github.com/A/b/issues/12" },
  ]) assert.deepEqual(pr(o), [], JSON.stringify(o));
});

test("pull requests that don't", () => {
  for (const [o, words] of [
    [{ baseRefName: "main" }, /Only `stage` goes into `main`/], [{ baseRefName: "main", headRefName: "stage", isCrossRepository: true }, /Only `stage`/], [{ baseRefName: "stage", headRefName: "main", isCrossRepository: true }, /Only `dev`/], [{ baseRefName: "feat/9-gone" }, /Change the base to `dev`/],
    [{ author: { is_bot: true, login: "app/some-agent" }, body: "" }, /closes no issue/], [{ author: { is_bot: true, login: "app/dependabot" }, body: "", baseRefName: "main" }, /Only `stage`/],
    [{ body: "", files: [{ path: "README.md" }], changedFiles: 150 }, /closes no issue/],
    [{ body: "" }, /closes no issue/], [{ body: "Closes other/repo#12" }, /closes no issue/], [{ body: "<!-- Closes #12 -->" }, /closes no issue/], [{ body: "`Closes #12`" }, /closes no issue/], [{ body: "", files: [{ path: "README.md" }, { path: "src/a.md" }] }, /closes no issue/],
    [{ headRefName: "patch-1" }, /naming rule/], [{ body: "Closes #13" }, /belongs to #12/],
  ]) {
    const found = pr(o);
    assert.equal(found.length, 1, JSON.stringify([o, found]));
    assert.match(found[0], words);
  }
});

test("a naming rule holds in a repo that asks for no issue", () => {
  const named = (headRefName, body) => pullRequestProblems({ baseRefName: "dev", headRefName, isCrossRepository: false, author: {}, body, files: [], changedFiles: 0 }, [], { ...rules, issue: "never", branch: "^(feat|fix)/((?<issue>\\d+)-)?[a-z-]+$" }, "a/b");
  assert.deepEqual(named("fix/typo", ""), []);
  assert.deepEqual(named("fix/12-x", ""), []);
  assert.match(named("patch-1", "").join(), /naming rule/);
  assert.match(named("fix/12-x", "Closes #13").join(), /belongs to #12/);
});

test("rules", () => {
  assert.deepEqual(readRules('{"collect":"main"}'), { collect: "main", promotions: {}, release: [], issue: "always" });
  for (const [text, words] of [["{", /valid JSON/], ["{}", /"collect"/], ['{"collect":"dev","release":"main"}', /"release"/], ['{"collect":"dev","issue":"sometimes"}', /"issue"/]]) assert.throws(() => readRules(text), words);
  const none = readRules('{"collect":"main"}');
  assert.equal(what("Bash", { command: "git push -u origin feat/1-x && gh pr create --base dev | tail" }, none), null);
  assert.equal(wants("make a release", none), true);
});

test("issues", () => {
  const good = { body: "> **TL;DR:** x", labels: [{ name: "p1" }], milestone: { title: "m" }, projectItems: [{}] };
  assert.deepEqual(issueProblems(good, rules), []);
  assert.equal(issueProblems({ body: "", labels: [], milestone: null, projectItems: [] }, rules).length, 4);
  assert.equal(issueProblems({ ...good, projectItems: undefined }, rules, { board: false }).length, 0);
  assert.deepEqual(issueProblems({ body: "", labels: [] }, { ...rules, issueNeeds: undefined }), []);
  // What GitHub makes of an issue form: each field's label as a heading, then the answer.
  const form = (tldr) => `### TL;DR\n\n${tldr}\n\n### What needs doing\n\nThe thing.\n\n### Why now\n\n_No response_`;
  for (const body of [form("One plain sentence."), form("One plain sentence.").replace(/\n/g, "\r\n"), form("#12 comes back")]) assert.deepEqual(issueProblems({ ...good, body }, rules), [], body);
  for (const body of [form("_No response_"), form(""), "### What\n\nx", "### TL;DR"]) assert.match(issueProblems({ ...good, body }, rules).join(), /^has no TL;DR/, body);
  assert.deepEqual(closes("Closes: #1 and resolves #2, see #3"), ["1", "2"]);
});

test("an epic needs no priority or size", () => {
  const epic = { body: "> **TL;DR:** x", labels: [{ name: "epic" }], milestone: {}, projectItems: [{}] };
  assert.deepEqual(issueProblems(epic, rules), []);
  assert.equal(issueProblems({ ...epic, labels: [] }, rules).length, 1);
});

test("blocked until the owner asks, and again after the release", () => {
  const session_id = `test-${process.pid}`;
  const root = mkdtempSync(join(tmpdir(), "guard-"));
  const run = (o) => {
    const r = spawnSync(process.execPath, [fileURLToPath(new URL("guard.mjs", import.meta.url))], { env: { ...process.env, CLAUDE_PROJECT_DIR: root }, input: JSON.stringify({ session_id, ...o }), encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.includes('"deny"');
  };
  const call = { tool_name: "Bash", tool_input: { command: "gh pr merge 999999999 --merge" } }; // can't be looked up, so it counts as a release
  const say = (prompt) => run({ hook_event_name: "UserPromptSubmit", prompt });
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), false, "a repo without rules is left alone");
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, ".github/foreman.json"), JSON.stringify(rules));
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "ls" } }), false);
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
  say("make a release");
  say("<task-notification>done</task-notification>");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), false);
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true, "a second merge in the same turn");
  say("make a release");
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "gh pr merge 999999999 --merge --delete-branch" } }), true);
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
  say("make a release");
  run({ hook_event_name: "PreToolUse", ...call });
  run({ hook_event_name: "PostToolUseFailure", ...call });
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true, "a failed merge may have gone through");
  spawnSync("git", ["init", "-q", "-b", "main", root]);
  const push = { hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "git push" }, cwd: root };
  assert.equal(run(push), true, "a bare push on main");
  spawnSync("git", ["-C", root, "symbolic-ref", "HEAD", "refs/heads/dev"]);
  assert.equal(run(push), false);
  assert.equal(run({ ...push, tool_input: { command: "git checkout main && git merge dev && git push" } }), true);
  assert.equal(run({ ...push, tool_input: { command: "git -c push.default=matching push origin" } }), true, "a setting for one command that pushes other branches");
  const set = (...args) => spawnSync("git", ["-C", root, "config", ...args]);
  for (const [key, value, blocked] of [["push.default", "matching", true], ["push.default", "upstream", false], ["push.default", "current", false], ["branch.dev.merge", "refs/heads/main", false], ["remote.origin.push", "refs/heads/*:refs/heads/*", true]]) {
    set(key, value);
    assert.equal(run(push), blocked, `${key} ${value}`);
    set("--unset", key);
  }
  const asks = (blocked, ...commands) => commands.forEach((command) => assert.equal(run({ ...push, tool_input: { command } }), blocked, command));
  asks(true, "git push origin :", "git push origin +:", "git push origin 'refs/heads/*:refs/heads/*'", "git push origin 'refs/heads/*'", "git push origin '*'", "git push origin 'refs/*:refs/*'", "git push origin 'refs/heads/ma*'", "git -c Push.Default=matching push origin", "git -c push.default=upstream push origin dev", "git config remote.origin.push dev:main && git push origin dev");
  asks(false, "git push origin 'refs/heads/feat/*:refs/heads/feat/*'", "git push origin 'feat/*'", "git push origin feat/1-x *>&1", "git push -u origin feat/1-x *>$null", "git push origin :feat/1-x", "git branch -u origin/dev && git push");
  set("remote.origin.mirror", "false");
  asks(false, "git push", "git push origin");
  set("remote.origin.mirror", "true");
  asks(true, "git push", "git push origin");
  set("--unset", "remote.origin.mirror");
  set("push.default", "upstream");
  asks(true, "git branch -u origin/main && git push", "git config branch.dev.merge refs/heads/main && git push origin dev", "git checkout -b feat/1-x origin/main && git push origin feat/1-x");
  asks(true, "git -C . branch -u origin/main && git push origin dev", "git config branch.dev.Merge refs/heads/main && git push origin dev");
  asks(true, "git worktree add ../y origin/main; git push origin y", "git branch y origin/main && git push origin y");
  asks(false, "git branch --show-current && git push origin feat/1-x", "git branch && git push", "git branch -vv; git push", "git worktree list; git push origin feat/1-x", "git commit -m 'fix branch naming' && git push", "cd x && git push origin feat/1-x", "git checkout -b feat/1-x origin/main && git push origin feat/1-x:feat/1-x");
  for (const [follows, blocked] of [["main", true], ["dev", false]]) {
    set("branch.dev.merge", `refs/heads/${follows}`);
    for (const command of ["git push", "git push origin", "git push -u origin dev", "git push origin feat/1-x dev"]) assert.equal(run({ ...push, tool_input: { command } }), blocked, `${command}: upstream, and dev follows ${follows}`);
  }
  set("branch.dev.merge", "refs/heads/main");
  for (const command of ["git push origin dev:dev", "git push origin feat/1-x", "git push origin HEAD"]) assert.equal(run({ ...push, tool_input: { command } }), false, command);
  set("--unset", "push.default");
  set("remote.origin.push", "refs/heads/dev:refs/heads/main");
  for (const command of ["git push", "git push origin", "git push origin dev"]) assert.equal(run({ ...push, tool_input: { command } }), true, `${command}: a remote that takes dev as main`);
  for (const command of ["git push origin feat/1-x", "git push origin HEAD", "git push fork", "git push fork dev"]) assert.equal(run({ ...push, tool_input: { command } }), false, command);
  set("--unset", "remote.origin.push");
  assert.equal(run({ ...push, tool_input: { command: "cd x && git push origin feat/1-x" } }), false);
  // From a folder further down, and with a branch checked out that has no rules file.
  const deep = join(root, "src/deep");
  mkdirSync(deep, { recursive: true });
  const git = (...args) => spawnSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args]);
  git("add", ".");
  git("commit", "-qm", "x");
  git("update-ref", "refs/remotes/origin/dev", "HEAD");
  const from = (dir) => spawnSync(process.execPath, [fileURLToPath(new URL("guard.mjs", import.meta.url))], { env: { ...process.env, CLAUDE_PROJECT_DIR: dir }, input: JSON.stringify({ session_id, hook_event_name: "PreToolUse", ...call }), encoding: "utf8" }).stdout.includes('"deny"');
  assert.equal(from(deep), true, "from a subfolder");
  rmSync(join(root, ".github/foreman.json"));
  assert.equal(from(deep), true, "rules from the fetched dev");
  // "stop" counts there too, although it doesn't sound like a release.
  say("make a release");
  say("stop");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true, "taken back on a branch without rules");
  // The plugin and a project's own settings may both run the hook for one call.
  say("make a release");
  const once = { hook_event_name: "PreToolUse", tool_use_id: "toolu_1", ...call };
  assert.equal(run(once), false);
  assert.equal(run(once), false, "the same call, asked twice");
  assert.equal(run({ ...once, tool_use_id: "toolu_2" }), true, "another call");
  say("stop");
  assert.equal(run(once), true, "taken back");
  writeFileSync(join(root, ".github/foreman.json"), "{");
  assert.equal(run({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "ls" } }), false, "broken rules don't stop other work");
  assert.equal(run({ hook_event_name: "PreToolUse", ...call }), true);
  rmSync(root, { recursive: true });
});

test("a pattern that takes in a release branch with a slash in its name", () => {
  const root = mkdtempSync(join(tmpdir(), "guard-slash-"));
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, ".github/foreman.json"), JSON.stringify({ ...rules, release: ["release/stable"] }));
  spawnSync("git", ["init", "-q", "-b", "dev", root]);
  const denied = (command) => spawnSync(process.execPath, [fileURLToPath(new URL("guard.mjs", import.meta.url))], { env: { ...process.env, CLAUDE_PROJECT_DIR: root }, input: JSON.stringify({ session_id: "slash", hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command }, cwd: root }), encoding: "utf8" }).stdout.includes('"deny"');
  assert.equal(denied("git push origin 'refs/heads/*:refs/heads/*'"), true);
  assert.equal(denied("git push origin 'refs/heads/feat/*:refs/heads/feat/*'"), false);
  rmSync(root, { recursive: true, force: true });
});

test("one yes lets one merge through, also when two start at the same moment", async () => {
  const root = mkdtempSync(join(tmpdir(), "guard-"));
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, ".github/foreman.json"), JSON.stringify(rules));
  const run = (o) =>
    new Promise((done) => {
      const child = spawn(process.execPath, [fileURLToPath(new URL("guard.mjs", import.meta.url))], { env: { ...process.env, CLAUDE_PROJECT_DIR: root } });
      let out = "";
      child.stdout.on("data", (data) => (out += data));
      child.on("close", () => done(!out.includes('"deny"')));
      child.stdin.end(JSON.stringify({ tool_name: "Bash", tool_input: { command: "gh pr merge 999999999 --merge" }, ...o }));
    });
  for (let i = 0; i < 5; i++) {
    const session_id = `race-${process.pid}-${i}`;
    const merge = (tool_use_id) => run({ session_id, hook_event_name: "PreToolUse", tool_use_id });
    await run({ session_id, hook_event_name: "UserPromptSubmit", prompt: "make a release" });
    // Each call comes twice, as when the plugin and the project's settings both run the hook.
    const [a, a2, b, b2] = await Promise.all(["toolu_a", "toolu_a", "toolu_b", "toolu_b"].map(merge));
    assert.deepEqual([a, b], [a2, b2], "both copies of the hook agree");
    assert.equal(a !== b, true, "exactly one of the two merges");
    // What the other call does afterwards leaves this one's yes alone.
    const [winner, loser] = a ? ["toolu_a", "toolu_b"] : ["toolu_b", "toolu_a"];
    await run({ session_id, hook_event_name: "PostToolUse", tool_use_id: loser });
    assert.equal(await merge(winner), true);
    if (i === 0) {
      rmSync(join(tmpdir(), `foreman-guard-${session_id}`, "yes"));
      assert.equal(await merge(winner), false, "the merge that had the yes is through");
    }
    await run({ session_id, hook_event_name: "PostToolUse", tool_use_id: winner });
    assert.equal(existsSync(join(tmpdir(), `foreman-guard-${session_id}`)), false, "nothing is left behind");
    assert.equal(await merge(winner), false, "used up");
  }
  rmSync(root, { recursive: true });
});

test("without Node.js, only a repo with rules is held, and only for what could be a release", () => {
  const root = mkdtempSync(join(tmpdir(), "guard-node-"));
  const project = join(root, "project");
  const shims = join(root, "shims");
  mkdirSync(join(project, "deep", "er"), { recursive: true });
  mkdirSync(shims);
  const node = (script) => writeFileSync(join(shims, "node"), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  const run = (command, dir = project) => {
    const PATH = Object.keys(process.env).find((k) => k.toUpperCase() === "PATH");
    const env = { ...process.env, [PATH]: `${shims}${delimiter}${process.env[PATH]}`, CLAUDE_PROJECT_DIR: dir };
    const r = spawnSync("sh", [fileURLToPath(new URL("without-node.sh", import.meta.url))], { env, input: JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", cwd: "/home/u/membership-app", transcript_path: "C:\\u\\release-x\\t.jsonl", tool_input: { command, description: "Get \"release\" facts" } }), encoding: "utf8" });
    assert.ok([0, 2].includes(r.status), r.stderr);
    assert.equal(r.status === 2, /install Node\.js/.test(r.stderr));
    return r.status === 2;
  };
  const git = (...args) => spawnSync("git", ["-C", project, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args]);
  const merge = "gh pr merge 7 --merge";
  node("exit 127"); // as if it weren't there
  assert.equal(run(merge), false, "a folder that is no repo");
  git("init", "-q", "-b", "main");
  assert.equal(run(merge), false, "a repo without rules");
  mkdirSync(join(project, ".github"));
  writeFileSync(join(project, ".github/foreman.json"), JSON.stringify(rules));
  for (const command of [merge, "gh release create v1", "git push origin main", 'gh pr mer"ge" 7', 'echo "cwd": "x"; gh pr merge 7']) assert.equal(run(command), true, command);
  for (const command of ["ls", "npm test", "winget install OpenJS.NodeJS.LTS"]) assert.equal(run(command), false, command);
  assert.equal(run(merge, join(project, "deep", "er")), true, "a session that started further down");
  git("add", ".");
  git("commit", "-qm", "x");
  git("update-ref", "refs/remotes/origin/dev", "HEAD");
  rmSync(join(project, ".github"), { recursive: true });
  assert.equal(run(merge), true, "the rules are on dev only");
  node("exit 1"); // what the version question answers for an old one
  assert.equal(run(merge), true, "Node.js is too old");
  node("exit 0");
  assert.equal(run(merge), false, "guard.mjs does the work");
  rmSync(root, { recursive: true, force: true });
});

test("an error in the check blocks a command only in a repo with rules", () => {
  const root = mkdtempSync(join(tmpdir(), "guard-error-"));
  const run = (hook_event_name) =>
    spawnSync(process.execPath, [fileURLToPath(new URL("guard.mjs", import.meta.url))], { env: { ...process.env, CLAUDE_PROJECT_DIR: root }, input: JSON.stringify({ session_id: "e", hook_event_name, tool_name: "Bash", tool_input: { command: "gh pr merge 7" } }), encoding: "utf8" });
  assert.equal(run("PreToolUse").status, 0);
  mkdirSync(join(root, ".github/foreman.json"), { recursive: true }); // a folder, so reading it fails
  const r = run("PreToolUse");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /could not check/);
  assert.notEqual(run("UserPromptSubmit").status, 2, "a message is never swallowed");
  rmSync(root, { recursive: true, force: true });
});
