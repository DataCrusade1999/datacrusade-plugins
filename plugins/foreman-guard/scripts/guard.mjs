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
//   PreToolUse: lets the one command through if it is no release, or if that message came, which it then uses up.
//     Also blocks scheduling such a message, because a scheduled one looks the same as one that was typed.
//   PostToolUseFailure: gives the message back if the pull request is still open. PostToolUse: after a new issue or pull request, says what it misses.
//
// Without Node.js none of this can start. without-node.sh, which runs beside it, covers that.
//
// The hook guards against a mistake, not against someone who wants to get past it: it can't see a script's contents
// or a click in a browser. The branch rules on GitHub hold in every case, but can't know what the owner said.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, linkSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RULES = ".github/foreman.json";
const HOURS = 2;
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const gh = (...args) => execFileSync("gh", args, { encoding: "utf8", timeout: 20000, stdio: ["ignore", "pipe", "pipe"] }).trim();

/** Throws with a message for people if the file can't be used. */
export function readRules(text) {
  let rules;
  try {
    rules = JSON.parse(text);
  } catch (error) {
    throw new Error(`${RULES} isn't valid JSON: ${error.message}`);
  }
  const wrong = (what) => new Error(`${RULES}: ${what}`);
  if (typeof rules.collect !== "string") throw wrong('"collect" must name the branch that pull requests go into');
  rules.promotions ??= {};
  rules.release ??= [];
  if (typeof rules.promotions !== "object" || Array.isArray(rules.promotions)) throw wrong('"promotions" must look like { "main": "dev" }');
  if (!Array.isArray(rules.release)) throw wrong('"release" must be a list of branches');
  rules.issue ??= "always";
  if (!["always", "except-docs", "never"].includes(rules.issue)) throw wrong('"issue" must be "always", "except-docs" or "never"');
  return rules;
}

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
      (pairs.length ? String.raw`|promote (?:${pairs.join("|")})` : "") +
      ")" +
      String.raw`(?:[ ,]+(?:now|please|today|(?:of |for )?(?:${NAME}|${VERSION})))*[ .!]*$`,
  );
};

/** Whether a message is nothing but what Claude Code sends by itself. Words around such a block are the owner's, and may take a yes back. */
function automatic(prompt) {
  let rest = prompt.trim();
  if (/^\[SYSTEM NOTIFICATION/i.test(rest)) return true; // this kind has no end that could be told from words after it
  for (let m, any = false; ; any = true) {
    if (rest === "") return any;
    m = /^<(task-notification|agent-message|cross-session-message|system-reminder)\b/i.exec(rest);
    const end = m ? rest.indexOf(`</${m[1]}>`) : -1;
    if (end < 0) return false;
    rest = rest.slice(end + m[1].length + 3).trimStart();
  }
}

/** true: the owner asks for a release. false: they said something else. null: nobody typed this. */
export function wantsRelease(prompt, rules) {
  if (automatic(prompt)) return null;
  return request(rules).test(prompt.replace(/<(ide_\w+)>[^]*?<\/\1>/g, " ").replace(/’/g, "'").replace(/[ \t]+/g, " ").trim().toLowerCase());
}

// ---------------------------------------------------------------- What a command does

// A hook that runs out of time lets the command through, so everything here goes over the command once: no pattern may
// start again at every word of a long one.

/** Without quotes, backslashes and backticks, so that they can't hide a word. */
const plain = (command) => command.replace(/[`\\]\r?\n|["'`^\\]/g, "");

/** Whether `then` comes somewhere after the first `first`. */
const follows = (text, first, then) => {
  const m = first.exec(text);
  return m !== null && then.test(text.slice(m.index + m[0].length));
};

/** `release create` and the like, also with flags in between, which may have a value. */
function changesRelease(text) {
  const words = text.split(/\s+/);
  const verb = /^(create|edit|delete|upload)\b/;
  for (let i = 0; i < words.length; i++) {
    if (!/\brelease$/.test(words[i])) continue;
    while (words[i + 1]?.startsWith("-")) {
      i++;
      if (verb.test(words[i + 1])) return true;
      if (words[i + 1] && !words[i + 1].startsWith("-")) i++;
    }
    if (verb.test(words[i + 1])) return true;
  }
  return false;
}

function looksLikeRelease(command, rules) {
  const text = plain(command);
  const has = (r) => r.test(text);
  const branches = ["\\b\\B", ...rules.release.map(escape)].join("|"); // \b\B matches nothing
  const target = new RegExp(String.raw`[\s:+/](${branches})(?![\w./-])|--tags|--follow-tags|--mirror|--all|--branches|refs/tags|\sv\d|--v\d`);
  return (
    text.split("\n").some((line) => follows(line, /\bpr\s/, /\bmerge\b/)) ||
    changesRelease(text) ||
    follows(text, /\bapi\b|https?:/, /\/merges?(?![\w.-])/) ||
    (has(/\bapi\b|graphql|octokit/i) && has(/\b(merge|update)(PullRequest|Branch)\b|\b(enablePullRequestAutoMerge|enqueuePullRequest|createRelease|updateRefs?|createRef|createCommitOnBranch)\b/i)) ||
    (has(/\s-X|\s--method|\s-[fF]|\s--(raw-)?field|\s--input/) && has(/\/releases\b|\/git\/refs\b/)) ||
    text.split(/[\n;&|]/).some((part) => follows(part, /\bpush\b/, target))
  );
}

/** What each `git push` in a command names: the remote, then the branches. */
function pushes(command) {
  // Read three times: as it is, then with a quoted path such as "my folder" as one word, inside other quotes or on its own.
  const joined = (quoted) => command.replace(quoted, (text) => text.replace(/[\s;&|()]/g, "_"));
  return [command, joined(/"[^"']*"|'[^"']*'|[`\\] /g), joined(/"[^"]*"|'[^']*'/g)].flatMap((text) => plain(text).replace(/(^|\s)\{|\}(?=\s|$)/g, " ").split(/[\n;&|()]/).map(pushed)).filter(Boolean);
}

function pushed(part) {
  // Without redirects, also PowerShell's *>, because a file isn't a branch.
  const words = part.replace(/(?:(?<!\S)\*|(?<!\d)\d*)[<>]+\s*\S*/g, " ").trim().split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    if (!/(\bgit|git\.exe)$/i.test(words[i])) continue; // a path on Windows has lost its backslashes here
    while (words[i + 1]?.startsWith("-")) {
      i++;
      if (/^(-[cC]|--(git-dir|work-tree|namespace|config-env|attr-source))$/.test(words[i]) && !words[i + 1]?.startsWith("-")) i++; // its value
    }
    if (words[i + 1] !== "push") continue;
    const comment = words.findIndex((w, at) => at > i && w.startsWith("#"));
    const rest = words.slice(i + 2, comment < 0 ? undefined : comment);
    return rest.filter((w, at) => !w.startsWith("-") && !/^(-o|--(push-option|repo|receive-pack|exec))$/.test(rest[at - 1]));
  }
  return null;
}

/** Whether a name stands for the checked-out branch, or for one that can't be read here, such as $BRANCH. */
const unread = (ref) => /^\+?(HEAD|@)$/.test(ref) || ref.includes("$");

/** A `git push` that leaves the branch open: then the checked-out one goes out, whichever that is by then. */
export const openPush = (command) => pushes(command).some((names) => names.length < 2 || names.slice(1).some(unread));

/** Whether a command goes to another branch or folder first, so that the checked-out branch can't be known before it runs. */
const moves = (command) => /\b(checkout|switch|cd|chdir|pushd|Set-Location|sl|worktree|symbolic-ref)\b|\s-C\s|--git-dir|--work-tree|GIT_DIR/.test(command);

// Without --auto and --admin: a yes is for what the owner saw, not for what lands before the checks pass.
const FLAG = String.raw` +(?:-[smrd]|--(?:squash|merge|rebase|delete-branch)|--match-head-commit[ =][0-9a-f]{7,40}|(?:-R|--repo)[ =](?:(?:https:\/\/)?github\.com\/)?[\w.-]+\/[\w.-]+)`;

/** The pull request that `gh pr merge <number> ...` merges, if that is the whole command. */
export function soleMerge(command) {
  const m = command.trim().match(new RegExp(`^gh pr merge (\\d+)((?:${FLAG})*)$`));
  const repos = [...(m?.[2] ?? "").matchAll(/ (?:-R|--repo)[ =](?:(?:https:\/\/)?github\.com\/)?(\S+)/g)];
  return m && repos.length < 2 ? { pr: m[1], repo: repos[0]?.[1], deletes: / (-d|--delete-branch)\b/.test(m[2]) } : null;
}

const WRITES = /^mcp__.*(push_files|create_or_update_file|delete_file)$/;

/** null: no release. {pr, repo}: a merge, to look up; without a repo it is this one. {}: refused in any case, as is {file}. */
export function whatIsIt(tool, input, rules) {
  if (!rules.release.length) return null; // nothing in this repo is a release
  if (tool.endsWith("merge_pull_request")) return { pr: String(input.pullNumber ?? input.pull_number), repo: `${input.owner}/${input.repo}` };
  if (WRITES.test(tool)) return !input.branch || rules.release.includes(input.branch) ? { file: true, repo: `${input.owner}/${input.repo}` } : null;
  const command = String(input.command ?? "");
  return soleMerge(command) ?? (looksLikeRelease(command, rules) ? {} : null);
}

// ---------------------------------------------------------------- What a pull request or an issue misses

const glob = (pattern) =>
  new RegExp(`^${pattern.split(/(\*\*\/|\*\*|\*)/).map((part) => ({ "**/": "(?:.*/)?", "**": ".*", "*": "[^/]*" })[part] ?? escape(part)).join("")}$`);

/** The issues of this repo that a description closes: `#12`, `owner/repo#12` or the full address. */
export function closes(body, repo = "") {
  const text = (body ?? "").replace(/<!--[^]*?-->/g, " ").replace(/```[^]*?```|`[^`\n]*`/g, " ");
  const here = escape(repo);
  return [...text.matchAll(new RegExp(String.raw`\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):? +(?:(?:${here})?#|https://github\.com/${here}/issues/)(\d+)`, "gi"))].map((m) => m[1]);
}

/** Dependabot and Renovate file no issues. Any other bot has to. */
const updates = (pr) => pr.author?.is_bot && /^(app\/)?(dependabot|renovate)(\[bot\])?$/.test(pr.author.login);

/** `openBranches`: branches of other open pull requests, which a stacked one can go into. */
export function pullRequestProblems(pr, openBranches, rules, repo) {
  // The way back down, which brings an urgent fix from a release branch to where it is missing.
  if (rules.promotions[pr.headRefName] === pr.baseRefName && !pr.isCrossRepository) return [];
  const from = rules.promotions[pr.baseRefName];
  if (from) return pr.headRefName === from && !pr.isCrossRepository ? [] : [`Only \`${from}\` goes into \`${pr.baseRefName}\`. Change the base to \`${rules.collect}\`.`];
  const problems = [];
  if (pr.baseRefName !== rules.collect && !(rules.stacked && openBranches.includes(pr.baseRefName))) {
    problems.push(`It goes into \`${pr.baseRefName}\`. Change the base to \`${rules.collect}\`${rules.stacked ? ", or to the branch of an open pull request if it is stacked on one" : ""}.`);
  }
  const docs = (rules.docs ?? []).map(glob);
  if (updates(pr)) return problems;
  // GitHub lists only the first files of a large pull request. Then nobody knows about the rest.
  if (rules.issue === "except-docs" && pr.files.length && pr.files.length === pr.changedFiles && pr.files.every((f) => docs.some((d) => d.test(f.path)))) return problems;
  const issues = closes(pr.body, repo);
  if (!issues.length && rules.issue !== "never") problems.push("It closes no issue. Add a line such as `Closes #12` to the description, and file the issue first if there is none.");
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
  // GitHub writes a form's field as a heading with the answer below it.
  if (needs.tldr && !/^\s*(?:> \*\*TL;DR:\*\* \S|### TL;DR\r?\n\s*(?!_No response_|### )\S)/.test(issue.body)) problems.push("has no TL;DR at the top: a line that starts with `> **TL;DR:**`, or the `TL;DR` field of an issue form");
  // An epic only groups the work: its issues carry the labels.
  const epic = issue.labels.some((l) => /^epic$/i.test(l.name));
  for (const label of epic ? [] : (needs.labels ?? [])) if (!issue.labels.some((l) => new RegExp(label).test(l.name))) problems.push(`has no label like \`${label}\``);
  if (needs.milestone && !issue.milestone) problems.push("has no milestone");
  if (board && needs.board && !issue.projectItems?.length) problems.push("is not on the board");
  return problems;
}

/** Everything that is wrong with a pull request and the issues it closes. */
export function look(pr, repo, rules, options) {
  const data = JSON.parse(gh("pr", "view", pr, "-R", repo, "--json", "baseRefName,headRefName,isCrossRepository,author,body,files,changedFiles"));
  const open = JSON.parse(gh("pr", "list", "-R", repo, "--state", "open", "--head", data.baseRefName, "--json", "headRefName")).map((p) => p.headRefName);
  const problems = pullRequestProblems(data, open, rules, repo);
  if (!rules.promotions[data.baseRefName]) for (const n of new Set(closes(data.body, repo))) problems.push(...lookAtIssue(n, repo, rules, options));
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
    rules = readRules(gh("api", `repos/${repo}/contents/${RULES}?ref=${encodeURIComponent(base)}`, "-H", "Accept: application/vnd.github.raw+json"));
  } catch (error) {
    if (!/HTTP 404/.test(error.stderr ?? "")) throw error;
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

const git = (dir, ...args) => {
  try {
    return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", timeout: 5000, stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch (error) {
    // All limits in here add up to less than the hook's own, because a hook that runs out of time lets the command through.
    if (error.code === "ETIMEDOUT") throw error;
    return "";
  }
};

/** The folder with .git in it, for a session that started further down. */
function repoRoot(dir) {
  for (let at = resolve(dir); ; at = dirname(at)) {
    if (existsSync(join(at, ".git")) || existsSync(join(at, RULES))) return at;
    if (at === dirname(at)) return null;
  }
}

/** The rules of the checked-out branch, or else of the default branch, dev or develop as last fetched. */
function rulesText(root, about, asked) {
  if (existsSync(join(root, RULES))) return readFileSync(join(root, RULES), "utf8");
  if (!asked && !/merge|release|push|ship|promote|publish|refs|graphql|create_or_update|delete_file/i.test(about)) return ""; // spares other repos the search
  for (const branch of ["HEAD", "dev", "develop"]) {
    const text = git(root, "show", `refs/remotes/origin/${branch}:${RULES}`);
    if (text) return text;
  }
  return "";
}

/** The GitHub repos that a folder's remotes point to, origin first, in small letters. */
const remotes = (dir) =>
  [...git(dir, "remote", "-v").matchAll(/^(\S+)\s+\S*github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)? \(fetch\)$/gm)]
    .sort((a, b) => (b[1] === "origin") - (a[1] === "origin"))
    .map((m) => m[2].toLowerCase());

/** Whether a push in this command, from this folder, can reach a release branch. */
function reachesRelease(dir, rules, command) {
  const short = (ref) => ref.replace(/^\+?(refs\/heads\/)?/, "");
  const release = (ref) => rules.release.includes(short(ref));
  const branch = git(dir, "branch", "--show-current");
  const settings = git(dir, "config", "--get-regexp", "^(push\\.default|branch\\..*\\.merge|remote\\..*\\.(push|mirror))$")
    .split("\n")
    .map((line) => [line.split(" ", 1)[0], line.slice(line.indexOf(" ") + 1)])
    .filter(([key, value]) => !(key.endsWith(".mirror") && /^(false|no|off|0)$/i.test(value)));
  const mode = settings.findLast(([key]) => key === "push.default")?.[1];
  // "upstream", once called "tracking", sends a branch to the one it follows, whatever that is called.
  const upstream = /^(upstream|tracking)$/.test(mode);
  const following = new Set(upstream ? settings.filter(([key, value]) => key.startsWith("branch.") && release(value)).map(([key]) => key.slice(7, -6)) : []);
  // The command may change these settings before it pushes.
  const changes = /push\.default|remote\.[\w-]+\.(push|mirror)\b/i.test(command) || (upstream && /\bgit(\.exe)?\s+(-\S+\s+([^\s-]\S*\s+)?){0,3}(checkout\b|switch\b|worktree\s+add\b|branch\s+(?![\s&|;]|--?(show|list|all|remotes|merged|no-|contains|verbose|delete|[alrvd]+\b)))|\.merge\b/i.test(command));
  // Each push: the remote, then the branches.
  return pushes(command).some(([to, ...refs]) => {
    const own = settings.filter(([key]) => (to ? [`remote.${to}.push`, `remote.${to}.mirror`].includes(key) : key.startsWith("remote.")));
    if (!refs.length) return changes || release(branch) || following.has(branch) || mode === "matching" || own.length > 0; // the last two can send any number of branches
    return refs.some((ref) => {
      if (unread(ref)) return release(branch); // HEAD goes to the branch of the same name, whatever the settings say
      if (/^\+?:$/.test(ref)) return true; // every branch that the remote has too
      if (ref.includes("*")) {
        const target = new RegExp(`^${ref.replace(/^\+/, "").split(":").at(-1).split("*").map(escape).join(".*")}$`); // in git, a * goes across slashes
        return rules.release.some((b) => target.test(b) || target.test(`refs/heads/${b}`));
      }
      if (ref.includes(":")) return false; // whatIsIt looked at these
      return changes || following.has(short(ref)) || own.some(([, value]) => {
        const [from, target] = value.split(":");
        return target !== undefined && release(target) && (from.includes("*") || short(from) === short(ref));
      });
    });
  });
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

let failsClosed = false; // whether an error in here blocks the command: only before it runs, and only in a repo with rules

function hook() {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const root = repoRoot(process.env.CLAUDE_PROJECT_DIR ?? input.cwd);
  const call = String(input.tool_use_id ?? "");
  const dir = join(tmpdir(), `foreman-guard-${String(input.session_id).replace(/[^\w-]/g, "")}`);
  const yes = join(dir, "yes"); // the owner's yes, an empty file
  const used = join(dir, "used"); // there once a merge uses that yes, with the id of its call in it
  const usedBy = (id) => {
    try {
      return readFileSync(used, "utf8") === id;
    } catch {
      return false; // not there, or another copy of this hook just removed it
    }
  };
  const prompt = input.hook_event_name === "UserPromptSubmit";
  const asked = prompt && existsSync(dir); // then any message may take it back
  const before = input.hook_event_name === "PreToolUse";
  failsClosed = before && root !== null && existsSync(join(root, RULES));
  const text = root && rulesText(root, JSON.stringify(input.tool_input ?? input.prompt ?? "") + input.tool_name, asked);
  if (!text) return;
  failsClosed = before;
  let rules, broken;
  try {
    rules = readRules(text);
  } catch (error) {
    broken = error.message;
    rules = { promotions: {}, release: ["main", "master"] };
  }
  const cwd = input.cwd ?? root;
  if (prompt) {
    const wants = wantsRelease(String(input.prompt ?? ""), rules);
    if (wants !== null) rmSync(dir, { recursive: true, force: true });
    if (wants) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(yes, "");
    }
    return;
  }
  if (/^(ScheduleWakeup|CronCreate)$/.test(input.tool_name)) {
    if (before && rules.release.length && wantsRelease(String(input.tool_input?.prompt ?? ""), rules)) deny("Only the owner asks for a release, by typing it. Do not schedule a message that does.");
    return;
  }
  const ours = remotes(root);
  const elsewhere = (repos) => ours.length && repos.length && !repos.some((repo) => ours.includes(repo));
  const command = String(input.tool_input?.command ?? "");
  const it = whatIsIt(input.tool_name, input.tool_input ?? {}, rules);
  if (!it && before && rules.release.length) {
    if (pushes(command).length && ((openPush(command) && moves(command)) || (reachesRelease(cwd, rules, command) && !elsewhere(remotes(cwd)))))
      deny(`Name the branch in the push, as in \`git push origin feat/12-search\`, so that it is clear that it isn't ${rules.release.map((b) => `\`${b}\``).join(" or ")}. If it does name one, git's settings here send that to a release branch: say where it goes, as in \`git push origin feat/12-search:feat/12-search\`. Nothing is pushed to a release branch directly.`);
    return;
  }
  if (!it) {
    if (input.hook_event_name === "PostToolUse" && !broken) afterCreate(input, ours[0], rules);
    return;
  }
  if (broken) {
    if (before) deny(`Nothing can be merged or released while the working rules can't be read. ${broken}`);
    return;
  }
  if (it.file) {
    if (before && !elsewhere([it.repo.toLowerCase()])) deny("This writes to a release branch, or names no branch. Nothing is written there directly: use a branch of its own and a pull request.");
    return;
  }
  if (!it.pr) {
    if (before) deny("This looks like a merge, a release or a push to a release branch. In this repo that happens in one way only: `gh pr merge <number> --squash` (or --merge), as a command of its own, with nothing before or after it and without --auto or --admin. If the command only mentions one, put the text in a file first and pass the file.");
    return;
  }
  if (elsewhere(it.repo ? [it.repo.toLowerCase()] : remotes(cwd))) return; // another project
  let pr = {}; // stays empty when it can't be looked up, which counts as a release
  try {
    // From the same folder and with the same repo as the command, so that gh finds the same pull request.
    pr = JSON.parse(execFileSync("gh", ["pr", "view", it.pr, ...(it.repo ? ["-R", it.repo] : []), "--json", "baseRefName,state"], { cwd, encoding: "utf8", timeout: 20000, stdio: ["ignore", "pipe", "ignore"] }));
  } catch {}
  if (pr.baseRefName && !rules.release.includes(pr.baseRefName)) return;
  if (!before) {
    // A merge can go through and the command still fail, so the yes comes back only if the pull request is surely open.
    if (!usedBy(call)) return;
    if (input.hook_event_name === "PostToolUseFailure" && pr.state === "OPEN") return rmSync(used, { force: true });
    rmSync(yes, { force: true }); // first, because a call that takes the yes looks for it once more
    return rmSync(dir, { recursive: true, force: true });
  }
  if (it.deletes) return deny("This would delete the branch that the release comes from. Leave out --delete-branch.");
  const age = Date.now() - (statSync(yes, { throwIfNoEntry: false })?.mtimeMs ?? 0);
  let claimed = false;
  let trouble = "";
  if (age <= HOURS * 3600e3) {
    const mine = join(dir, randomUUID());
    try {
      writeFileSync(mine, call);
      linkSync(mine, used); // fails if it is there already, so of two calls at the same moment only one gets the yes (on Windows, both could rename one file)
      claimed = true;
    } catch (error) {
      if (!["EEXIST", "ENOENT"].includes(error.code)) trouble = ` If they did ask, their yes could not be marked as used (${error.message}), so tell them that.`;
    } finally {
      rmSync(mine, { force: true });
    }
  }
  // A plugin and a project's settings may both run this for one call, and the yes is for the call, not for the first of them.
  // The merge that used it removes the yes first, so without it this call came too late.
  if ((claimed || (call && usedBy(call))) && existsSync(yes)) return;
  deny('This would release to users, and the owner has not asked for a release in this session. Show them what would ship, then stop. They can answer "make a release", as a message of its own. Do not look for another way to do it.' + trouble);
}

// Both paths resolved, so that a clone opened through a link still runs this.
if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) {
  if (process.argv[2] === "check") check(process.argv[3]);
  else {
    try {
      hook();
    } catch (error) {
      if (!failsClosed) throw error;
      console.error(`Foreman Guard could not check this against the working rules, so it is blocked: ${error.message}. Tell the user. They can turn the plugin off in /plugin.`);
      process.exitCode = 2;
    }
  }
}
