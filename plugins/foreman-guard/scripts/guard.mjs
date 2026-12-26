// Holds a repo to its working rules, which are in its .github/foreman.json. Does nothing in a repo without that file.
//
// On GitHub (action.yml):  node guard.mjs check <pull request>
//   Fails if the pull request goes into the wrong branch, closes no issue, or closes one that isn't filed properly.
//   Reads the rules from the branch it goes into, so a pull request can't change the rules it is judged by.
//
// In Claude Code (hooks.json):
//   One door: a release is `gh pr merge <number>` for a pull request into a release branch, as a command of its own.
//   Every other command that looks like a merge, a release or a push to a release branch is refused, whatever it is
//   wrapped in. So there is no shell to understand here, and a command that only mentions one is refused too.
//   UserPromptSubmit: remembers a message such as "make a release", for this session and for 2 hours.
//     Any other message takes it back.
//   PreToolUse: lets the one command through if it is no release, or if that message came.
//     Also blocks scheduling such a message, because a scheduled one looks the same as one that was typed.
//   PostToolUse: after the release, forgets the message. After a new issue or pull request, says what it misses.
//
// The hook guards against a mistake, not against someone who wants to get past it: it can't see a script's contents
// or a click in a browser. The branch rules on GitHub hold in every case, but can't know what the owner said.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const RULES = ".github/foreman.json";
const HOURS = 2;
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const gh = (...args) => execFileSync("gh", args, { encoding: "utf8", timeout: 20000, stdio: ["ignore", "pipe", "pipe"] }).trim();

// ---------------------------------------------------------------- What the owner says

// The whole message has to be the request: "yes, make the 1.1.0 release now". A list or a story that has these
// words in it is not one.
const VERSION = String.raw`v?\d+(?:\.\d+)+`;
const request = (rules) => {
  const NAME = `(?:${["\\b\\B", ...(rules.names ?? []).map((n) => escape(n.toLowerCase()))].join("|")})`; // \b\B matches nothing
  const pairs = Object.entries(rules.promotions).map(([to, from]) => `(?:${escape(from.toLowerCase())}|it|this) (?:in)?to ${escape(to.toLowerCase())}`);
  return new RegExp(
    String.raw`^(?:(?:ok|okay|yes|yep|sure|great|perfect|lgtm|looks good|approved|please|now|and|then|go ahead|you can|let's)[ ,:.!]+)*` +
      String.raw`(?:(?:make|cut|do|ship|publish|create|approve|go ahead with) (?:(?:a|the|this|that|another|new|next|${NAME}|${VERSION}) )*release` +
      String.raw`|release (?:it|this|that|now|${VERSION}|${NAME}(?: ${VERSION})?)` +
      String.raw`|promote (?:${pairs.join("|")}))` +
      String.raw`(?:[ ,]+(?:now|please|today|(?:of |for )?(?:${NAME}|${VERSION})))*[ .!]*$`,
  );
};

/** true: the owner asks for a release. false: they said something else. null: nobody typed this. */
export function wantsRelease(prompt, rules) {
  if (/<(task-notification|agent-message|cross-session-message|system-reminder)\b|\[SYSTEM NOTIFICATION/i.test(prompt)) return null;
  return request(rules).test(prompt.replace(/<(ide_\w+)>[^]*?<\/\1>/g, " ").replace(/’/g, "'").replace(/[ \t]+/g, " ").trim().toLowerCase());
}

// ---------------------------------------------------------------- What a command does

/** Read with quotes, backslashes and backticks taken out, so that they can't hide a word. */
function looksLikeRelease(command, rules) {
  const branches = rules.release.map(escape).join("|");
  return [
    /\bpr\s[^\n]*\bmerge\b/,
    /\brelease\s+(create|edit|delete|upload)\b/,
    /\/merges?\b/,
    /\b(merge|update)(PullRequest|Branch)\b|\b(enablePullRequestAutoMerge|enqueuePullRequest|createRelease|updateRefs?|createRef|createCommitOnBranch)\b/i,
    /(?=[^]*(\s-X|\s--method|\s-[fF]|\s--(raw-)?field|\s--input))[^]*(\/releases\b|\/git\/refs\b)/,
    new RegExp(String.raw`\bpush\b[^\n;&|]*([\s:+/](${branches})(?![\w./-])|--tags|--follow-tags|--mirror|--all|refs/tags|\sv\d|--v\d)`),
  ].some((r) => r.test(command.replace(/[`\\]\r?\n|["'`^\\]/g, "")));
}

/** The pull request that `gh pr merge <number> ...` merges, if that is the whole command. */
export function soleMerge(command) {
  const m = command.trim().match(/^gh pr merge (\d+)((?: +-[\w-]+(?:[ =][\w./:-]+)?)*)$/);
  if (!m) return null;
  const repos = [...m[2].matchAll(/ (?:-R|--repo)[ =]?(\S*)/g)].map((r) => r[1].replace(/^(https:\/\/)?github\.com\//i, ""));
  if (repos.length > 1 || (repos.length && !/^[\w.-]+\/[\w.-]+$/.test(repos[0]))) return null;
  return { pr: m[1], repo: repos[0] };
}

/** null: no release. {pr, repo}: a merge, to look up; without a repo it is this one. {}: refused in any case. */
export function whatIsIt(tool, input, rules) {
  if (/merge_pull_request$/.test(tool)) return { pr: String(input.pullNumber ?? input.pull_number), repo: `${input.owner}/${input.repo}` };
  const command = String(input.command ?? "");
  return soleMerge(command) ?? (looksLikeRelease(command, rules) ? {} : null);
}

// ---------------------------------------------------------------- What a pull request or an issue misses

const glob = (pattern) =>
  new RegExp(`^${pattern.split(/(\*\*\/|\*\*|\*)/).map((part) => ({ "**/": "(?:.*/)?", "**": ".*", "*": "[^/]*" })[part] ?? escape(part)).join("")}$`);

/** The issues that a description closes. */
export function closes(body) {
  const text = (body ?? "").replace(/<!--[^]*?-->/g, " ").replace(/```[^]*?```|`[^`\n]*`/g, " ");
  return [...text.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):? +#(\d+)/gi)].map((m) => m[1]);
}

/** `openBranches`: the branches of the other open pull requests, which a stacked one can go into. */
export function pullRequestProblems(pr, openBranches, rules) {
  const from = rules.promotions[pr.baseRefName];
  if (from) return pr.headRefName === from && !pr.isCrossRepository ? [] : [`Only \`${from}\` goes into \`${pr.baseRefName}\`. Change the base to \`${rules.collect}\`.`];
  if (pr.author?.is_bot) return [];
  const problems = [];
  if (pr.baseRefName !== rules.collect && !(rules.stacked && openBranches.includes(pr.baseRefName))) {
    problems.push(`It goes into \`${pr.baseRefName}\`. Change the base to \`${rules.collect}\`${rules.stacked ? ", or to the branch of an open pull request if it is stacked on one" : ""}.`);
  }
  const docs = (rules.docs ?? []).map(glob);
  if (rules.issue === "never" || (rules.issue === "except-docs" && pr.files.length && pr.files.every((f) => docs.some((d) => d.test(f.path))))) return problems;
  const issues = closes(pr.body);
  if (!issues.length) problems.push("It closes no issue. Add a line such as `Closes #12` to the description, and file the issue first if there is none.");
  if (rules.branch && !pr.isCrossRepository) {
    const name = pr.headRefName.match(new RegExp(rules.branch));
    if (!name) problems.push(`The branch \`${pr.headRefName}\` doesn't follow the naming rule \`${rules.branch}\`.`);
    else if (name.groups?.issue && issues.length && !issues.includes(name.groups.issue)) problems.push(`The branch belongs to #${name.groups.issue}, but the description closes #${issues.join(", #")}.`);
  }
  return problems;
}

/** `board: false` leaves the board out, for a token that can't read it. */
export function issueProblems(issue, rules, { board = true } = {}) {
  const needs = rules.issueNeeds ?? {};
  const problems = [];
  if (needs.tldr && !/^\s*> \*\*TL;DR:\*\* \S/.test(issue.body)) problems.push("has no `> **TL;DR:**` line at the top");
  for (const label of needs.labels ?? []) if (!issue.labels.some((l) => new RegExp(label).test(l.name))) problems.push(`has no label like \`${label}\``);
  if (needs.milestone && !issue.milestone) problems.push("has no milestone");
  if (board && needs.board && !issue.projectItems?.length) problems.push("is not on the board");
  return problems;
}

/** Everything that is wrong with a pull request and the issues it closes. */
export function look(pr, repo, rules, options) {
  const data = JSON.parse(gh("pr", "view", pr, "-R", repo, "--json", "baseRefName,headRefName,isCrossRepository,author,body,files"));
  const open = JSON.parse(gh("pr", "list", "-R", repo, "--state", "open", "--limit", "200", "--json", "headRefName")).map((p) => p.headRefName);
  const problems = pullRequestProblems(data, open, rules);
  if (!rules.promotions[data.baseRefName] && !data.author?.is_bot) for (const n of new Set(closes(data.body))) problems.push(...lookAtIssue(n, repo, rules, options));
  return problems;
}

function lookAtIssue(n, repo, rules, options = {}) {
  const board = options.board !== false && rules.issueNeeds?.board;
  let issue;
  try {
    issue = JSON.parse(gh("issue", "view", n, "-R", repo, "--json", `body,labels,milestone,url${board ? ",projectItems" : ""}`));
  } catch (error) {
    if (!/Could not resolve/.test(error.stderr)) throw error;
    return [`#${n} doesn't exist.`];
  }
  if (issue.url.includes("/pull/")) return [`#${n} is a pull request, not an issue.`];
  return issueProblems(issue, rules, options).map((p) => `Issue #${n} ${p}.`);
}

function check(pr) {
  const repo = process.env.GITHUB_REPOSITORY;
  const base = gh("pr", "view", pr, "-R", repo, "--json", "baseRefName", "--jq", ".baseRefName");
  let rules;
  try {
    rules = JSON.parse(gh("api", `repos/${repo}/contents/${RULES}?ref=${encodeURIComponent(base)}`, "-H", "Accept: application/vnd.github.raw+json"));
  } catch (error) {
    if (!/HTTP 404/.test(error.stderr)) throw error;
  }
  const problems = rules ? look(pr, repo, rules, { board: false }) : [];
  const text = !rules
    ? `## 💤 No working rules yet\n\n\`${base}\` has no \`${RULES}\`, so there is nothing to check.`
    : problems.length
      ? `## ❌ This breaks the working rules\n\n${problems.map((p) => `- ${p}`).join("\n")}\n\nChange the pull request or the issue, then run this check again. The rules are in \`${RULES}\` on \`${base}\`.`
      : "## ✅ The working rules hold";
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  console.log(text);
  process.exitCode = problems.length ? 1 : 0;
}

// ---------------------------------------------------------------- Claude Code

const deny = (permissionDecisionReason) => console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason } }));

/** This repo's name on GitHub, or "" if it has none. */
function thisRepo(root) {
  try {
    const url = execFileSync("git", ["-C", root, "remote", "get-url", "origin"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return url.match(/github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?$/)?.[1] ?? "";
  } catch {
    return "";
  }
}

/** After `gh issue create` or `gh pr create`: tells Claude what the new one misses. */
function afterCreate(input, repo, rules) {
  if (!repo || !/\b(issue|pr)\s+create\b/.test(String(input.tool_input?.command ?? ""))) return;
  const links = JSON.stringify(input.tool_response ?? "").matchAll(new RegExp(`github\\.com/${escape(repo)}/(issues|pull)/(\\d+)`, "gi"));
  const problems = [...new Set([...links].map((m) => `${m[1]} ${m[2]}`))].flatMap((item) => {
    const [kind, n] = item.split(" ");
    return kind === "issues" ? lookAtIssue(n, repo, rules) : look(n, repo, rules).map((p) => `Pull request #${n}: ${p}`);
  });
  if (problems.length) console.log(JSON.stringify({ decision: "block", reason: `This breaks the repo's working rules (${RULES}). Put it right now:\n${problems.map((p) => `- ${p}`).join("\n")}` }));
}

function hook() {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
  if (!existsSync(join(root, RULES))) return;
  const rules = JSON.parse(readFileSync(join(root, RULES), "utf8"));
  const file = join(tmpdir(), `foreman-guard-${String(input.session_id).replace(/[^\w-]/g, "")}`);
  const before = input.hook_event_name === "PreToolUse";
  if (input.hook_event_name === "UserPromptSubmit") {
    const wants = wantsRelease(String(input.prompt ?? ""), rules);
    if (wants) writeFileSync(file, "");
    if (wants === false) rmSync(file, { force: true });
    return;
  }
  if (/^(ScheduleWakeup|CronCreate)$/.test(input.tool_name)) {
    if (before && wantsRelease(String(input.tool_input?.prompt ?? ""), rules)) deny("Only the owner asks for a release, by typing it. Do not schedule a message that does.");
    return;
  }
  const it = whatIsIt(input.tool_name, input.tool_input ?? {}, rules);
  if (!it) {
    if (!before) afterCreate(input, thisRepo(root), rules);
    return;
  }
  if (!it.pr) {
    if (before) deny("This looks like a merge, a release or a push to a release branch. In this repo that happens in one way only: `gh pr merge <number> --squash` (or --merge), as a command of its own, with nothing before or after it. If the command only mentions one, put the text in a file first and pass the file.");
    return;
  }
  const repo = thisRepo(root);
  if (it.repo && repo && it.repo.toLowerCase() !== repo.toLowerCase()) return;
  let base; // stays empty when it can't be looked up, which counts as a release
  try {
    base = gh("pr", "view", it.pr, "-R", it.repo ?? repo, "--json", "baseRefName", "--jq", ".baseRefName");
  } catch {}
  if (base && !rules.release.includes(base)) return;
  if (!before) {
    rmSync(file, { force: true });
    return;
  }
  const age = Date.now() - (statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0);
  if (age > HOURS * 3600e3) deny('This would release to users, and the owner has not asked for a release in this session. Show them what would ship, then stop. They can answer "make a release", as a message of its own. Do not look for another way to do it.');
}

// Both paths resolved, so that a clone opened through a link still runs this.
if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) {
  if (process.argv[2] === "check") check(process.argv[3]);
  else hook();
}
