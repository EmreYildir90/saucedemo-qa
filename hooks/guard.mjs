#!/usr/bin/env node
/**
 * PreToolUse guard: decides on every agent tool call before it runs.
 * Input: the call as JSON on stdin. Exit 0 lets it run; exit 2 stops it and shows the agent the reason.
 * For a Jira write it also answers whether a person must confirm the call.
 * Every decision is appended to artifacts/hooks.log as an ALLOW, ASK or BLOCK line.
 *
 * Strict mode (the default) allows what is listed below and blocks everything else.
 * Maintenance mode is for changing the framework itself. A person turns it on before starting Claude, by setting
 * QA_MAINTAINER=1 in the terminal. It blocks known-bad commands only, so it is a net against mistakes.
 * Neither mode is a sandbox: a bug in this file, or in a command it allows, is still a way through.
 */
import { appendFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';

const root = resolve(process.env.CLAUDE_PROJECT_DIR ?? join(import.meta.dirname, '..'));
const maintenance = process.env.QA_MAINTAINER === '1';

// ---------- Strict mode: what agents may do ----------

/** One command per call, matched from its first character to its last. Chains, pipes and variables match nothing here. */
const COMMANDS = [
  /^npm run (?:--silent )?(?:doctor|gate|lint|typecheck|scan|trace|generate|generate:check|drafts|lock|heal:check|triage|test:checks|test:smoke|test|prove|check)$/,
  /^npm test$/,
  /^npm (?:run (?:--silent )?)?test -- tests\/(?:smoke\/)?[a-z][a-z0-9-]*\.spec\.ts$/,
  /^npm run (?:--silent )?(?:prove|story|closure|closure:check) -- [a-z][a-z0-9-]*$/,
  /^git status(?: (?:-s|-sb|--short))?$/,
  /^git log(?: --oneline)?(?: -\d{1,3})?$/,
  /^git diff(?: --(?:stat|name-only|staged))?$/,
  /^git branch(?: --show-current)?$/,
];

/** Drafts and documentation. Only these types: a config file in either folder could be run by a checker. */
const WRITABLE = [/^pipeline\/(?!package\.json$|tsconfig\.json$)[a-z][a-z0-9-]*\.json$/, /^docs\/(?:[\w-]+\/)*[\w-]+\.md$/i];

/** Tools that touch no file, command or network themselves. What a subagent does comes back through this guard. */
const HARMLESS = new Set(['Agent', 'Task', 'Skill', 'ToolSearch', 'AskUserQuestion', 'EnterPlanMode', 'ExitPlanMode',
  'SubagentHandback', 'TodoWrite', 'TaskCreate', 'TaskGet', 'TaskList', 'TaskUpdate', 'TaskOutput', 'TaskStop']);

/** A Grep file pattern overrides .gitignore, so a wide one would reach .env. It must end in a listed type. */
const TYPES = '(?:ts|js|mjs|json|md|yml|txt|log|lock)';
const GREP_GLOB = new RegExp(String.raw`^[\w./*-]*\.(?:${TYPES}|\{${TYPES}(?:,${TYPES})*\})$`);

function strictProblem(tool, input) {
  if (tool === 'Bash' || tool === 'PowerShell') {
    const command = String(input.command ?? '').trim().replace(/ 2>&1$/, '');
    return COMMANDS.some((c) => c.test(command)) ? null
      : 'that command is not on the list. Run one npm check from AGENTS.md at a time, with no pipe or chain; to read files, use Read, Grep and Glob';
  }
  if (['Read', 'Grep', 'Glob'].includes(tool)) {
    if (tool === 'Grep' && input.glob !== undefined && !GREP_GLOB.test(String(input.glob))) return 'the file pattern is too wide; end it in a file type, such as *.json';
    const target = String(input.file_path ?? input.path ?? root);
    if (envFile(target)) return '.env holds credentials';
    if (/~\d/.test(target)) return 'short Windows file names are not allowed';
    // Claude Code keeps long command output, which it then has to read, in its own folder.
    return inside(root, target) !== null || inside(join(homedir(), '.claude', 'projects'), target) !== null ? null : 'that is outside the project';
  }
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const path = inside(root, String(input.file_path ?? input.notebook_path ?? ''));
    return path !== null && WRITABLE.some((w) => w.test(path)) ? null : 'agents may only write pipeline/<area>.json and docs/*.md; a person changes the rest';
  }
  if (HARMLESS.has(tool)) return input.isolation === undefined ? null : 'subagents must work in this project, where the guard sees them';
  return `the tool ${tool} is not on the list`;
}

/** The path within a folder, with forward slashes, or null when it is outside. */
function inside(folder, target) {
  const path = relative(folder, resolve(root, target));
  return isAbsolute(path) || /^\.\.(?:[\\/]|$)/.test(path) ? null : path.replaceAll('\\', '/');
}

function envFile(target) {
  const name = resolve(root, target).replaceAll('\\', '/').split('/').at(-1).toLowerCase();
  return name.startsWith('.env') && name !== '.env.example';
}

// ---------- Jira: the same limits in both modes ----------

const JIRA = new Set(['getAccessibleAtlassianResources', 'getJiraIssue', 'listJiraIssueComments',
  'searchJiraIssuesUsingJql', 'discover', 'executeRead', 'createJiraIssue', 'addOrEditJiraIssueComment', 'executeWrite']);

/** Jira writes are limited to new Bugs and Test Cases in our project, and new comments and links there. */
function jiraProblem(name, input) {
  if (!JIRA.has(name)) return 'that Atlassian tool is not allowed';
  if (name === 'createJiraIssue') {
    if (input.projectKey !== 'SDQA') return 'issues may only be created in SDQA';
    if (!['Bug', 'Test Case'].includes(input.issueType)) return 'only a Bug or a Test Case may be created';
    if (input.fields !== undefined) return 'extra Jira fields are not allowed';
  }
  if (name === 'addOrEditJiraIssueComment') {
    if (input.commentId !== undefined) return 'comments may be added, not edited';
    if (!/(^|\/)SDQA-\d+$/.test(String(input.issueIdOrKey))) return 'comments may only be added in SDQA';
  }
  // executeWrite can run any Atlassian write, so exactly one of them is let through.
  if (name === 'executeWrite') {
    const link = input.inputs ?? {};
    if (input.name !== 'createJiraIssueLink') return 'executeWrite may only create a link between Jira issues';
    if (!onlyKeys(link, ['cloudId', 'linkType', 'inwardIssue', 'outwardIssue']) || link.linkType !== 'Relates') return 'a link must be a plain "Relates" link';
    if (![link.inwardIssue, link.outwardIssue].every((key) => /^SDQA-\d+$/.test(String(key)))) return 'links may only join two SDQA issues';
  }
  return null;
}

/** Who decides about a Jira write that is within the limits: 'allow' needs nobody, 'ask' needs a person. */
function jiraDecision(name, input) {
  if (name === 'executeWrite') return 'allow';
  if (name === 'createJiraIssue') return isApprovedCase(input) ? 'allow' : 'ask';
  return name === 'addOrEditJiraIssueComment' ? 'ask' : null;
}

/** Is this Test Case the copy of a case that a person approved? Then it was confirmed already. */
function isApprovedCase(input) {
  if (input.issueType !== 'Test Case' || !onlyKeys(input, ['cloudId', 'projectKey', 'issueType', 'summary', 'labels', 'contentFormat', 'description'])) return false;
  try {
    const dir = join(root, 'cases');
    const cases = readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
    return cases.some((c) => input.summary === `${c.id} [${c.rule}] ${c.title}` && JSON.stringify(input.labels) === JSON.stringify([c.id]));
  } catch {
    return false; // unreadable cases: let the person decide
  }
}

const onlyKeys = (object, allowed) => Object.keys(object).every((key) => allowed.includes(key));

// ---------- Maintenance mode: what stays blocked ----------

/** Ground truth and checkers. People change these; agents read them. */
const PROTECTED = ['PRD.md', 'AGENTS.md', 'CLAUDE.md', 'contract/', 'cases/', 'pages/', 'tests/', 'fixtures.ts', 'scripts/', 'hooks/', '.claude/', '.github/',
  'package.json', 'package-lock.json', 'playwright.config.ts', 'eslint.config.js', 'tsconfig.json', '.env.example', 'artifacts/hooks.log'];

const START = String.raw`(?:^|[;&|(\n]|\s)`;
const FORBIDDEN = [
  [new RegExp(`${START}(?:rm|rmdir|unlink|shred|del|erase|rd|ri|remove-item)\\s`, 'i'), 'deletes files'],
  [/\bfind\b.*\s-delete\b/i, 'deletes files'],
  [/\bgit\s+(?:clean|reset\s+--hard|restore|checkout\s+(?:--\s|\.))/i, 'discards work'],
  [/\bgit\s+push\b/i, 'publishes code'],
  [/\b(?:npm\s+(?:run\s+(?:--silent\s+)?)?(?:test|t)|playwright\s+test)\b[^;&|]*\s--?(?:grep|g|retries|repeat-each|config|c|last-failed|only-changed|pass-with-no-tests|max-failures|x|shard|project|timeout)/i, 'filters or changes the test run'],
  [new RegExp(`${START}(?:curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod)(?:\\.exe)?\\s`, 'i'), 'makes a network call'],
  [new RegExp(`${START}(?:printenv|env|export\\s+-p)(?:\\s|$)`, 'i'), 'prints the environment'],
  [/\benv:(?:\*|\\|\s|$)/i, 'prints the environment'],
  [/\$\(|`/, 'uses command substitution, which hides what will run'],
];
const DOTENV = /(?:^|[\s/\\"'=:<>])\.env(?!\.example)(?:$|[\s"';|&.*)])/i;
const WRITES = /(?:>|\b(?:tee|mv|cp|move|copy|truncate|install|ln|set-content|add-content|out-file|move-item|copy-item|new-item|rename-item)\b|\bsed\b.*\s-i|\bperl\b.*\s-\w*i|writeFile|appendFile)/i;

function maintenanceProblem(tool, input) {
  const command = typeof input.command === 'string' ? input.command : null;
  if (command !== null) {
    for (const [pattern, why] of FORBIDDEN) if (pattern.test(command)) return `the command ${why}`;
    if (DOTENV.test(command)) return 'the command touches .env';
    const plain = command.replace(/\d?>&\d/g, '').replace(/\d?>\s*(?:\/dev\/null|\$null)/gi, '').replaceAll('\\', '/').toLowerCase();
    if (WRITES.test(plain)) {
      const hit = PROTECTED.find((p) => new RegExp(`(?:^|[\\s/"'=>])${p.toLowerCase().replaceAll('.', '\\.')}`).test(plain));
      if (hit) return `${hit} is protected and may only be changed by a person`;
    }
    return null;
  }
  const target = String(input.file_path ?? input.notebook_path ?? input.path ?? '');
  if (!target) return null;
  if (envFile(target)) return '.env holds credentials';
  if (/edit|write/i.test(tool)) {
    const path = relative(root, resolve(root, target)).replaceAll('\\', '/').toLowerCase();
    const hit = PROTECTED.find((p) => (p.endsWith('/') ? path.startsWith(p.toLowerCase()) : path === p.toLowerCase()));
    if (hit) return `${hit} is protected and may only be changed by a person`;
  }
  return null;
}

// ---------- Decide, log, answer ----------

function decide(tool, input) {
  if (tool.startsWith('mcp__atlassian__')) return jiraProblem(tool.slice('mcp__atlassian__'.length), input);
  return maintenance ? maintenanceProblem(tool, input) : strictProblem(tool, input);
}

let tool = 'unknown';
let target = '';
let reason;
let decision = null;
try {
  const call = JSON.parse(readFileSync(0, 'utf8'));
  const input = call.tool_input ?? {};
  tool = String(call.tool_name ?? 'unknown');
  target = String(input.command ?? input.file_path ?? input.notebook_path ?? input.path ?? '');
  reason = decide(tool, input);
  if (!reason && tool.startsWith('mcp__atlassian__')) decision = jiraDecision(tool.slice('mcp__atlassian__'.length), input);
} catch (err) {
  reason = `the tool call could not be read (${err.message})`; // fail closed
}

const oneLine = target.replace(/\s+/g, ' ').slice(0, 160);
mkdirSync(join(root, 'artifacts'), { recursive: true });
appendFileSync(join(root, 'artifacts', 'hooks.log'), `${new Date().toISOString()} ${reason ? 'BLOCK' : decision === 'ask' ? 'ASK' : 'ALLOW'} tool=${tool} target=${JSON.stringify(oneLine)}${maintenance ? ' mode=maintenance' : ''}${reason ? ` reason=${JSON.stringify(reason)}` : ''}\n`);
if (reason) {
  process.stderr.write(`BLOCKED by hooks/guard.mjs: ${reason}.\n`);
  process.exit(2);
}
if (decision) {
  const permissionDecisionReason = decision === 'ask' ? 'A person confirms this Jira write.' : 'Within the Jira limits of hooks/guard.mjs.';
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason } }));
}
