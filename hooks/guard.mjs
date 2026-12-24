#!/usr/bin/env node
/**
 * PreToolUse guard: decides on every agent tool call before it runs.
 * Input: the call as JSON on stdin. Exit 0 lets it run; exit 2 stops it and shows the agent the reason.
 * Every decision is appended to artifacts/hooks.log as an ALLOW or BLOCK line.
 *
 * It is a safety net against mistakes, not a sandbox: a determined program can get around text matching.
 */
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(process.env.CLAUDE_PROJECT_DIR ?? join(import.meta.dirname, '..'));

/** Ground truth and checkers. People change these; agents read them. */
const PROTECTED = ['PRD.md', 'AGENTS.md', 'CLAUDE.md', 'contract/', 'cases/', 'tests/', 'fixtures.ts', 'scripts/', 'hooks/', '.claude/', '.github/',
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

const JIRA = new Set(['getAccessibleAtlassianResources', 'getJiraIssue', 'listJiraIssueComments',
  'searchJiraIssuesUsingJql', 'discover', 'executeRead', 'createJiraIssue', 'addOrEditJiraIssueComment']);

/** Jira writes are limited to new Bugs and Test Cases in our project, and new comments there. */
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
  return null;
}

function decide(tool, input) {
  if (tool.startsWith('mcp__atlassian__')) {
    return jiraProblem(tool.slice('mcp__atlassian__'.length), input);
  }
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
  const path = relative(root, resolve(root, target)).replaceAll('\\', '/').toLowerCase();
  const name = path.split('/').at(-1);
  if (name.startsWith('.env') && name !== '.env.example') return '.env holds credentials';
  if (/edit|write/i.test(tool)) {
    const hit = PROTECTED.find((p) => (p.endsWith('/') ? path.startsWith(p.toLowerCase()) : path === p.toLowerCase()));
    if (hit) return `${hit} is protected and may only be changed by a person`;
  }
  return null;
}

let tool = 'unknown';
let target = '';
let reason;
try {
  const call = JSON.parse(readFileSync(0, 'utf8'));
  const input = call.tool_input ?? {};
  tool = String(call.tool_name ?? 'unknown');
  target = String(input.command ?? input.file_path ?? input.notebook_path ?? input.path ?? '');
  reason = decide(tool, input);
} catch (err) {
  reason = `the tool call could not be read (${err.message})`; // fail closed
}

const oneLine = target.replace(/\s+/g, ' ').slice(0, 160);
mkdirSync(join(root, 'artifacts'), { recursive: true });
appendFileSync(join(root, 'artifacts', 'hooks.log'), `${new Date().toISOString()} ${reason ? 'BLOCK' : 'ALLOW'} tool=${tool} target=${JSON.stringify(oneLine)}${reason ? ` reason=${JSON.stringify(reason)}` : ''}\n`);
if (reason) {
  process.stderr.write(`BLOCKED by hooks/guard.mjs: ${reason}.\n`);
  process.exit(2);
}
