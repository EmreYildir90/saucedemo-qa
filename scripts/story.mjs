#!/usr/bin/env node
/**
 * Everything one area needs after its cases are approved. Run: npm run story -- <area>
 * Generates the tests, checks them, runs them against the site and proves that they can fail.
 * Stops at the first step that fails, and shows the command that repeats only that step.
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { caseFiles, finish, projectRoot } from './lib/sources.mjs';

const root = projectRoot();
const area = process.argv[2] ?? '';
const entry = caseFiles(root).find((f) => f.area === area);
if (!/^[a-z][a-z0-9-]*$/.test(area) || !entry) finish('story', ['name an area that has approved cases, for example: npm run story -- login'], '');
if (entry.error || !entry.cases.length) finish('story', [`${entry.file} ${entry.error ?? 'has no cases'}`], '');

const script = (name, ...args) => [join(import.meta.dirname, name), ...args, '--root', root];
const playwright = join(dirname(createRequire(import.meta.url).resolve('@playwright/test/package.json')), 'cli.js');
const spec = `tests/${area}.spec.ts`;

for (const [what, args, again] of [
  ['write the tests', script('generate.mjs'), 'npm run generate'],
  ['check the tests', script('scan.mjs'), 'npm run scan'],
  ['run the tests', [playwright, 'test', spec], `npm test -- ${spec}`],
  ['prove the tests can fail', script('prove.mjs', area), `npm run prove -- ${area}`],
]) {
  console.log(`\nstory: ${what}`);
  if (spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' }).status !== 0) finish('story', [`stopped at: ${what}. To repeat only this step: ${again}`], '');
}
console.log('');
finish('story', [], `${entry.cases.length} ${area} cases. A person now reviews the tests, then runs: npm run lock -- save`);
