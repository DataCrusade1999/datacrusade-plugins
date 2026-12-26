// Holds every release until the owner asks for one. A merge into main is a release, because people who
// installed a plugin get it on their next update.
//
// UserPromptSubmit: remembers a message such as "make a release", for this session and for 2 hours.
//   Any other message takes it back.
// PreToolUse: blocks a command that would release, unless that message came. Also blocks scheduling such a
//   message, because a scheduled one looks the same as one the owner typed.
// PostToolUse, PostToolUseFailure: after a release went through, forgets it, so the next one needs a new yes.
//
// It guards against a mistake, not against someone who wants to get past it, and only in a session started in
// this repo. It can't see a click in a browser. The branch rules on GitHub refuse direct pushes to main.
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = "datacrusade1999/datacrusade-plugins"; // lower case
const HOURS = 2;

// The whole message has to be the request: "yes, make the 1.1.0 release now". A list or a story that has these
// words in it is not one.
const VERSION = String.raw`v?\d+(?:\.\d+)+`;
const PLUGIN = String.raw`[a-z0-9]+(?:-[a-z0-9]+)+`;
const REQUEST = new RegExp(
  String.raw`^(?:(?:ok|okay|yes|yep|sure|great|perfect|lgtm|looks good|approved|please|now|and|then|go ahead|you can|let's)[ ,:.!]+)*` +
    String.raw`(?:(?:make|cut|do|ship|publish|create|approve|go ahead with) (?:(?:a|the|this|that|another|new|next|${PLUGIN}|${VERSION}) )*release` +
    String.raw`|release (?:it|this|that|now|${VERSION}|${PLUGIN}(?: ${VERSION})?)` +
    String.raw`|promote (?:dev|it|this) (?:in)?to main)` +
    String.raw`(?:[ ,]+(?:now|please|today|(?:of |for )?(?:${PLUGIN}|${VERSION})))*[ .!]*$`,
);

/** true: the owner asks for a release. false: they said something else. null: nobody typed this. */
export function wantsRelease(prompt) {
  if (/<(task-notification|agent-message|cross-session-message|system-reminder)\b|\[SYSTEM NOTIFICATION/i.test(prompt)) return null;
  return REQUEST.test(prompt.replace(/’/g, "'").replace(/[ \t]+/g, " ").trim().toLowerCase());
}

/** Splits a shell command into segments of words. Quoted text stays inside its word. */
function segments(command) {
  const out = [[]];
  let word = null;
  let quote = "";
  const end = () => { if (word !== null) out.at(-1).push(word); word = null; };
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (quote) {
      if (c === quote) quote = "";
      else if (c === "\\" && quote === '"' && '"\\$`'.includes(command[i + 1])) word += command[++i];
      else word += c;
    } else if (c === "'" || c === '"') { quote = c; word ??= ""; }
    else if (c === "\\" && /["' $\\]/.test(command[i + 1] ?? "")) word = (word ?? "") + command[++i];
    else if (c === "#" && word === null) { while (i + 1 < command.length && command[i + 1] !== "\n") i++; }
    else if (/[;|&\n()`]/.test(c)) { end(); out.push([]); }
    else if (/\s/.test(c)) end();
    else word = (word ?? "") + c;
  }
  end();
  return out.filter((s) => s.length);
}

/** Text for a file is not a command, unless a shell reads it. */
const withoutHeredocs = (command) =>
  command.replace(/^([^\n]*)<<-?\s*(['"]?)(\w+)\2([^\n]*)\n[\s\S]*?\n[ \t]*\3[ \t]*$/gm, (all, before, _q, _word, after) => (/\b(ba|z|da)?sh\b|\beval\b/.test(before) ? all.replace("<<", " ") : `${before} ${after}`));

const MENTIONS = /\bpr\s+(?:\S+\s+)*?merge\b|pulls\/\S+\/merge|mergePullRequest|enablePullRequestAutoMerge|mergeBranch|\bpush\b.*\bmain\b|\brelease\s+create\b/;
const READS = new Set(["grep", "rg", "echo", "printf", "cat", "sed", "awk", "head", "tail", "ls", "jq", "test", "[", "node", "npm"]);
// Flags that take the next word as their value. gh and git differ: -f is a field for one and "force" for the other.
const GH_VALUES = new Set(["-R", "--repo", "-b", "--body", "-F", "--body-file", "-t", "--subject", "-A", "--author-email", "--match-head-commit", "-B", "--base", "-X", "--method", "-f", "--raw-field", "--field", "-H", "--header", "-q", "--jq", "--input", "--title", "--notes", "--notes-file", "--target"]);
const GIT_VALUES = new Set(["-C", "-c", "-o", "--push-option", "--git-dir", "--work-tree"]);

function parse(words, values = GH_VALUES) {
  const flags = {};
  const names = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!w.startsWith("-")) names.push(w);
    else if (values.has(w)) flags[w] = words[++i] ?? "";
    else if (!w.startsWith("--") && values.has(w.slice(0, 2))) flags[w.slice(0, 2)] = w.slice(2).replace(/^=/, ""); // -XPUT
    else if (w.includes("=")) flags[w.slice(0, w.indexOf("="))] = w.slice(w.indexOf("=") + 1);
    else flags[w] = true;
  }
  return { flags, names };
}

const elsewhere = (repo) => /^[\w.-]+\/[\w.-]+$/.test(repo) && repo.toLowerCase() !== REPO;
const UNKNOWN = { pr: "" };

function ghTargets(words) {
  const { flags, names } = parse(words);
  const repo = String(flags["-R"] ?? flags["--repo"] ?? "").replace(/^(https?:\/\/)?github\.com\//i, "").replace(/\.git$/, "");
  if (names[0] === "api") {
    if (/mergePullRequest|enablePullRequestAutoMerge|mergeBranch|updateRef|createCommitOnBranch/.test(words.join(" "))) return [UNKNOWN];
    const path = names[1] ?? "";
    const owner = path.match(/repos\/([\w.-]+\/[\w.-]+)\//)?.[1] ?? "";
    if (elsewhere(owner)) return [];
    const merge = path.match(/pulls\/([^/]+)\/merge$/);
    if (merge) return [{ pr: merge[1] }];
    const writes = ["-X", "--method", "-f", "--raw-field", "-F", "--field", "--input"].some((f) => f in flags);
    return writes && /\/(merges|releases|git\/refs(\/(heads\/main|tags\/.*))?)$/.test(path) ? [UNKNOWN] : [];
  }
  if (elsewhere(repo)) return [];
  if (names[0] === "release" && names[1] === "create") return [UNKNOWN];
  if (names[0] !== "pr" || names[1] !== "merge") return [];
  const url = (names[2] ?? "").match(/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)/i);
  if (url) return elsewhere(url[1]) ? [] : [{ pr: url[2] }];
  return [{ pr: (names[2] ?? "").replace(/^#/, "") }];
}

function gitTargets(words) {
  const { flags, names } = parse(words, GIT_VALUES);
  if (names[0] !== "push") return [];
  const main = names.slice(2).some((ref) => /^(refs\/heads\/)?main$/.test(ref.replace(/^\+/, "").split(":").at(-1)));
  return main || flags["--all"] || flags["--mirror"] || flags["--branches"] ? [UNKNOWN] : [];
}

/** What a tool call would merge or release: pull request numbers to look up. An empty one means it can't be told. */
export function releaseTargets(tool, input) {
  if (/merge_pull_request$/.test(tool)) return elsewhere(`${input.owner}/${input.repo}`) ? [] : [{ pr: String(input.pullNumber ?? input.pull_number ?? "") }];
  const command = withoutHeredocs(String(input.command ?? "").replace(/\r/g, "").replace(/[\\`]\n/g, " "));
  if (!MENTIONS.test(command.replace(/\n/g, " ")) && !/\bpush\b|\bapi\b/.test(command)) return [];
  const targets = [];
  let retargets = false;
  for (let words of segments(command)) {
    while (/^\w+=/.test(words[0] ?? "") || ["sudo", "command", "time", "env", "if", "then", "do", "else", "while", "until", "!", "{"].includes(words[0])) words = words.slice(1);
    const name = (words[0] ?? "").replace(/^.*[\\/]/, "").replace(/\.exe$/i, "").toLowerCase();
    const rest = words.slice(1);
    if (name === "gh") {
      targets.push(...ghTargets(rest));
      const { flags, names } = parse(rest);
      if (names[0] === "pr" && names[1] === "edit" && ("-B" in flags || "--base" in flags)) retargets = true;
    } else if (name === "git") targets.push(...gitTargets(rest));
    else if (!READS.has(name) && MENTIONS.test(rest.join(" "))) targets.push(UNKNOWN); // bash -c "...", xargs and the like
    if (rest.some((w) => /\$\(|`/.test(w) && MENTIONS.test(w))) targets.push(UNKNOWN);
  }
  // A pull request's base is read before the command runs, so a command that also changes it can't be judged.
  return retargets && targets.length ? [UNKNOWN] : targets;
}

function look(pr) {
  if (!/^\d+$/.test(pr)) return null;
  try {
    return JSON.parse(execFileSync("gh", ["pr", "view", pr, "-R", REPO, "--json", "baseRefName,state"], { encoding: "utf8", timeout: 20000, stdio: ["ignore", "pipe", "ignore"] }));
  } catch {
    return null;
  }
}

const deny = (permissionDecisionReason) => console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason } }));

function main() {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = join(tmpdir(), `datacrusade-plugins-release-${String(input.session_id).replace(/[^\w-]/g, "")}`);
  if (input.hook_event_name === "UserPromptSubmit") {
    const wants = wantsRelease(String(input.prompt ?? ""));
    if (wants) writeFileSync(file, "");
    if (wants === false) rmSync(file, { force: true });
    return;
  }
  if (/^(ScheduleWakeup|CronCreate)$/.test(input.tool_name)) {
    if (input.hook_event_name === "PreToolUse" && wantsRelease(String(input.tool_input?.prompt ?? ""))) deny("Only the owner asks for a release, by typing it. Do not schedule a message that does.");
    return;
  }
  const targets = releaseTargets(input.tool_name, input.tool_input ?? {});
  if (!targets.length) return;
  const found = targets.map(({ pr }) => look(pr)).filter((pr) => pr?.baseRefName !== "dev"); // null: can't tell, so it counts
  if (!found.length) return;
  if (input.hook_event_name !== "PreToolUse") {
    if (found.some((pr) => !pr || pr.state === "MERGED")) rmSync(file, { force: true });
    return;
  }
  const age = Date.now() - (statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0);
  if (age < HOURS * 3600e3) return;
  deny('This would release to everyone who installed a plugin, and the owner has not asked for a release in this session. Show them what would ship, then stop. They can answer "make a release", as a message of its own. Do not look for another way to do it. For a merge into dev, name the pull request by number.');
}

// Both paths resolved, so that a clone opened through a link still runs this.
if (realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) main();
