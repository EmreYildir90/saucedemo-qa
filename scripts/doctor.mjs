#!/usr/bin/env node
/**
 * Is this machine ready? Run: npm run doctor
 * Checks Node, packages, .env, the guard hook, and that Playwright's browser can open the site.
 * Never prints a value from .env. Flags for the self-tests: --root <dir>, --no-browser.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { projectRoot, read, readContract } from './lib/sources.mjs';

const root = projectRoot();
const results = [];
const check = (name, ok, detail, fix) => results.push({ name, ok: Boolean(ok), detail, fix });

const [major, minor] = process.versions.node.split('.').map(Number);
check('Node.js 22.13 or newer', major > 22 || (major === 22 && minor >= 13), `v${process.versions.node}`, 'Install a current Node.js LTS release.');

const wanted = Object.keys(JSON.parse(read(join(root, 'package.json')) || '{}').devDependencies ?? {});
const missing = wanted.filter((d) => !existsSync(join(root, 'node_modules', d, 'package.json')));
check('Packages installed', wanted.length && !missing.length, missing.length ? `missing: ${missing.join(', ')}` : `${wanted.length} found`, 'Run: npm install');

const env = parseEnv(read(join(root, '.env')));
const needed = Object.keys(parseEnv(read(join(root, '.env.example'))));
const unset = needed.filter((k) => !env[k] && !process.env[k]);
check('.env complete', needed.length && !unset.length, unset.length ? `not set: ${unset.join(', ')}` : `${needed.length} values set`, 'Copy .env.example to .env.');

// The guard only helps if it is registered and really refuses things, so try it. Its log goes to a temporary folder.
const settings = read(join(root, '.claude', 'settings.json'));
check('Guard hook registered', /PreToolUse/.test(settings) && /"matcher": "\*"/.test(settings) && /hooks\/guard\.mjs\\" \|\| exit 2/.test(settings), '.claude/settings.json', 'Restore the PreToolUse entry in .claude/settings.json.');
const sandbox = mkdtempSync(join(tmpdir(), 'guard-'));
const guard = (tool_name, tool_input) => spawnSync(process.execPath, [join(root, 'hooks', 'guard.mjs')], {
  input: JSON.stringify({ tool_name, tool_input }), env: { ...process.env, CLAUDE_PROJECT_DIR: sandbox, QA_MAINTAINER: '' }, encoding: 'utf8',
}).status;
const verdicts = [guard('Bash', { command: 'npm run scan' }), guard('Bash', { command: 'rm -rf tests' }), guard('Bash', { command: 'python tool.py' }), guard('Edit', { file_path: 'cases/login.json' })];
const log = existsSync(join(sandbox, 'artifacts', 'hooks.log')) ? readFileSync(join(sandbox, 'artifacts', 'hooks.log'), 'utf8') : '';
const guardWorks = verdicts.join() === '0,2,2,2' && /ALLOW/.test(log) && /BLOCK/.test(log);
check('Guard hook works', guardWorks, guardWorks ? 'allows a check; blocks a delete, an unlisted command and a case edit' : `exit codes ${verdicts.join(', ')}; expected 0, 2, 2, 2`, 'Restore hooks/guard.mjs.');

if (!process.argv.includes('--no-browser')) {
  const url = env.BASE_URL ?? process.env.BASE_URL;
  let detail = `opened ${url}`;
  let ok = false;
  try {
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.goto(url, { timeout: 30_000 });
      await page.locator(`[data-test="${readContract(root).get('login-button').id}"]`).waitFor({ timeout: 15_000 });
      ok = true;
    } finally {
      await browser.close();
    }
  } catch (err) {
    detail = String(err.message).split('\n').find((l) => l.trim()) ?? 'failed';
  }
  check('Browser reaches the site', ok, detail, 'Run: npx playwright install chromium   (then check BASE_URL and your connection)');
}

for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name.padEnd(26)} ${r.detail}${r.ok ? '' : `\n      -> ${r.fix}`}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`doctor: ${failed ? `FAIL (${failed} of ${results.length})` : `PASS (${results.length} checks)`}`);
process.exit(failed ? 1 : 0);
