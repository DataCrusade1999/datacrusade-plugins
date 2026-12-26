// Holds every release until the owner asks for one. A merge into main is a release, because people who
// installed a plugin get it on their next update.
//
// UserPromptSubmit: remembers a message such as "make a release", for this session and for 2 hours.
// PreToolUse: blocks a command that would release, unless that message came.
// PostToolUse: after a release went through, forgets it, so the next one needs a new yes.
//
// It covers Claude's commands in a session started in this repo. It can't see a click in a browser.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const REPO = "DataCrusade1999/datacrusade-plugins";
const HOURS = 2;

const ASK = /\b(make|cut|do|ship|publish|create|approve|approved)\b.*\brelease\b(?! *(notes?|pr|pull|plan|process|page|hook|gate|rules?|workflow|checklist|script|candidate))|^((ok(ay)?|yes|please|now|and|then|go ahead( and)?) +)*release (it|this|that|now|v?\d)|\bpromote\b.*\b(dev|main|it)\b/;
const HOLD = /\b(don'?t|do not|never|not|no|without|unless|until|before|if|when|whenever|after|once|why|how|what|should|would|wait|hold|stop|cancel|later)\b/;

/** true: the message asks for a release. false: it says to hold one. null: neither. */
export function wantsRelease(prompt) {
  // Not typed by the owner: messages from tasks and other sessions, pasted text, quotes and code.
  if (/<(task-notification|agent-message|cross-session-message|system-reminder)\b|^\s*\[SYSTEM NOTIFICATION/i.test(prompt)) return null;
  const typed = prompt.replace(/<pasted_content[\s\S]*?(<\/pasted_content[^>]*>|$)/gi, " ").replace(/```[\s\S]*?(```|$)/g, " ").replace(/^\s*>.*$/gm, " ").replace(/’/g, "'").toLowerCase();
  let answer = null;
  for (const [, clause, end] of typed.matchAll(/((?:[^.!?\n;,]|\.(?=\d))+)([.!?\n;,]?)/g)) {
    const said = clause.trim();
    if (HOLD.test(said) && /\b(releas|promot)/.test(said)) return false;
    if (end !== "?" && ASK.test(said) && !HOLD.test(said)) answer = true;
  }
  return answer;
}

/** What a tool call would merge or release: PR numbers to look up, or "unknown" when it can't be told. */
export function releaseTargets(tool, input) {
  if (/merge_pull_request$/.test(tool)) {
    return `${input.owner}/${input.repo}`.toLowerCase() === REPO.toLowerCase() ? [{ pr: String(input.pullNumber ?? input.pull_number ?? "") }] : [];
  }
  const command = String(input.command ?? "").replace(/\\\r?\n|`\r?\n/g, " ");
  const targets = [];
  for (const [, rest] of command.matchAll(/\bpr\s+merge\b([^|;&\n]*)/g)) {
    const repo = rest.match(/(?:-R|--repo)[ =]*["']?([\w.-]+\/[\w.-]+)/)?.[1] ?? rest.match(/github\.com\/([\w.-]+\/[\w.-]+)\/pull/)?.[1];
    if (repo && repo.toLowerCase() !== REPO.toLowerCase()) continue;
    targets.push({ pr: rest.match(/\/pull\/(\d+)/)?.[1] ?? rest.match(/^\s+["']?(\d+)\b/)?.[1] ?? "" });
  }
  for (const [, pr] of command.matchAll(/\bpulls\/([^/\s"']+)\/merge\b/g)) targets.push({ pr });
  if (/\b(mergePullRequest|enablePullRequestAutoMerge|mergeBranch)\b|\/merges\b|\brelease\s+create\b/.test(command)) targets.push({ pr: "" });
  if (/\bgit\b[^|;&\n]*\bpush\b[^|;&\n]*[\s:/"']main\b/.test(command)) targets.push({ pr: "" });
  return targets;
}

const isRelease = ({ pr }) => {
  if (!/^\d+$/.test(pr)) return true;
  try {
    return execFileSync("gh", ["pr", "view", pr, "-R", REPO, "--json", "baseRefName", "--jq", ".baseRefName"], { encoding: "utf8", timeout: 20000, stdio: ["ignore", "pipe", "ignore"] }).trim() !== "dev";
  } catch {
    return true; // can't tell, so treat it as one
  }
};

function main() {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = join(tmpdir(), `datacrusade-plugins-release-${String(input.session_id).replace(/[^\w-]/g, "")}`);
  if (input.hook_event_name === "UserPromptSubmit") {
    const wants = wantsRelease(String(input.prompt ?? ""));
    if (wants) writeFileSync(file, "");
    if (wants === false) rmSync(file, { force: true });
    return;
  }
  if (!releaseTargets(input.tool_name, input.tool_input ?? {}).some(isRelease)) return;
  if (input.hook_event_name === "PostToolUse") return rmSync(file, { force: true });
  const age = Date.now() - (statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0);
  if (age < HOURS * 3600e3) return;
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: 'This would release to everyone who installed a plugin, and the owner has not asked for a release in this session. Show them what would ship, then stop. They can answer "make a release". Do not look for another way to do it. For a merge into dev, name the pull request by number.',
    },
  }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
