// Blocks a release until the owner has asked for one. Runs as a Claude Code hook in this repo only (settings.json).
//
// One door: a release is `gh pr merge <number>` for a pull request into main, as a command of its own. Every other
// command that looks like a merge, a release or a push to main is refused, whatever it is wrapped in. So there is no
// shell to understand here, and a command that only mentions one of these is refused too: write such text to a file.
//
// UserPromptSubmit: remembers a message such as "make a release", for this session and for 2 hours.
//   Any other message takes it back.
// PreToolUse: lets the one command through if the pull request doesn't go into main, or if that message came.
//   Also blocks scheduling such a message, because a scheduled one looks the same as one the owner typed.
// PostToolUse: after the release, forgets the message. One yes is good for one release.
//
// It guards against a mistake, not against someone who wants to get past it: it can't see a script's contents or a
// click in a browser. The branch rules on GitHub hold in every case, but they can't know what the owner said.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = "DataCrusade1999/datacrusade-plugins";
const HOURS = 2;

// The whole message has to be the request: "yes, make the 1.1.0 release now". A list or a story that has these
// words in it is not one.
const VERSION = String.raw`v?\d+(?:\.\d+)+`;
const PLUGIN = `(?:${readdirSync(new URL("../../plugins", import.meta.url)).join("|")})`;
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
  return REQUEST.test(prompt.replace(/<(ide_\w+)>[^]*?<\/\1>/g, " ").replace(/’/g, "'").replace(/[ \t]+/g, " ").trim().toLowerCase());
}

// Read with quotes, backslashes and backticks taken out, so that they can't hide a word.
const RELEASES = [
  /\bpr\s[^\n]*\bmerge\b/,
  /\brelease\s+(create|edit|delete|upload)\b/,
  /\/merges?\b/,
  /\b(merge|update)(PullRequest|Branch)\b|\b(enablePullRequestAutoMerge|enqueuePullRequest|createRelease|updateRefs?|createRef|createCommitOnBranch)\b/i,
  /(?=[^]*(\s-X|\s--method|\s-[fF]|\s--(raw-)?field|\s--input))[^]*(\/releases\b|\/git\/refs\b)/,
  /\bpush\b[^\n;&|]*([\s:+/]main(?![\w./-])|--tags|--follow-tags|--mirror|--all|refs\/tags|--v\d)/,
];
const looksLikeRelease = (command) => RELEASES.some((r) => r.test(command.replace(/[`\\]\r?\n|["'`^\\]/g, "")));

/** The pull request that `gh pr merge <number> ...` merges, if that is the whole command. */
export function soleMerge(command) {
  const m = command.trim().match(/^gh pr merge (\d+)((?: +-[\w-]+(?:[ =][\w./:-]+)?)*)$/);
  if (!m) return null;
  const repos = [...m[2].matchAll(/ (?:-R|--repo)[ =]?(\S*)/g)].map((r) => r[1].replace(/^(https:\/\/)?github\.com\//i, ""));
  if (repos.length > 1 || (repos.length && !/^[\w.-]+\/[\w.-]+$/.test(repos[0]))) return null;
  return { pr: m[1], repo: repos[0] ?? REPO };
}

/** null: no release. {pr, repo}: a merge, to look up. {}: refused in any case. */
export function whatIsIt(tool, input) {
  if (/merge_pull_request$/.test(tool)) return { pr: String(input.pullNumber ?? input.pull_number), repo: `${input.owner}/${input.repo}` };
  const command = String(input.command ?? "");
  return soleMerge(command) ?? (looksLikeRelease(command) ? {} : null);
}

/** Where the pull request goes. "?" if that can't be found out. */
function baseOf({ pr, repo }) {
  try {
    return execFileSync("gh", ["pr", "view", pr, "-R", repo, "--json", "baseRefName", "--jq", ".baseRefName"], { encoding: "utf8", timeout: 20000, stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "?";
  }
}

const deny = (permissionDecisionReason) => console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason } }));

function main() {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = join(tmpdir(), `datacrusade-plugins-release-${String(input.session_id).replace(/[^\w-]/g, "")}`);
  const before = input.hook_event_name === "PreToolUse";
  if (input.hook_event_name === "UserPromptSubmit") {
    const wants = wantsRelease(String(input.prompt ?? ""));
    if (wants) writeFileSync(file, "");
    if (wants === false) rmSync(file, { force: true });
    return;
  }
  if (/^(ScheduleWakeup|CronCreate)$/.test(input.tool_name)) {
    if (before && wantsRelease(String(input.tool_input?.prompt ?? ""))) deny("Only the owner asks for a release, by typing it. Do not schedule a message that does.");
    return;
  }
  const it = whatIsIt(input.tool_name, input.tool_input ?? {});
  if (!it) return;
  if (!it.pr) {
    if (before) deny("This looks like a merge, a release or a push to main. Here that happens in one way only: `gh pr merge <number> --squash` (or --merge), as a command of its own, with nothing before or after it. If the command only mentions one, put the text in a file first and pass the file.");
    return;
  }
  if (it.repo.toLowerCase() !== REPO.toLowerCase() || !["main", "?"].includes(baseOf(it))) return;
  if (!before) {
    rmSync(file, { force: true });
    return;
  }
  const age = Date.now() - (statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0);
  if (age > HOURS * 3600e3) deny('This would release to everyone who installed a plugin, and the owner has not asked for a release in this session. Show them what would ship, then stop. They can answer "make a release", as a message of its own. Do not look for another way to do it.');
}

// Both paths resolved, so that a clone opened through a link still runs this.
if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) main();
