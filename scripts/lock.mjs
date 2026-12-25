#!/usr/bin/env node
/**
 * Approval lock: approved cases, reviewed tests and their page classes must not change unnoticed.
 *   node scripts/lock.mjs        fail if one of them differs from what a person approved
 *   node scripts/lock.mjs save   record the current ones as approved (a person, in a terminal)
 * The record is cases/approved.lock, which agents may not edit. Commit it with the change.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { caseFiles, finish, generatedPages, projectRoot, read, show, testFiles } from './lib/sources.mjs';

const hash = (text) => createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex').slice(0, 16);

/** One entry per approved case, test file and page class. */
export function fingerprints(root) {
  const out = {};
  for (const { file, cases, error } of caseFiles(root)) {
    if (error) out[file] = 'unreadable';
    for (const c of cases) out[`${file} ${c.id}`] = hash(JSON.stringify(c));
  }
  for (const f of [...testFiles(root), ...generatedPages(root)]) out[show(root, f)] = hash(read(f));
  return out;
}

/** Everything that is not as a person approved it. */
export function lockProblems(root) {
  const saved = JSON.parse(read(join(root, 'cases', 'approved.lock')) || '{}');
  const now = fingerprints(root);
  const problems = [];
  for (const key of new Set([...Object.keys(saved), ...Object.keys(now)])) {
    if (!(key in saved)) problems.push(`${key} is not approved yet`);
    else if (!(key in now)) problems.push(`${key} was removed after approval`);
    else if (saved[key] !== now[key]) problems.push(`${key} changed after approval`);
  }
  return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = projectRoot();
  const file = join(root, 'cases', 'approved.lock');
  const now = fingerprints(root);

  if (process.argv[2] === 'save') {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      console.log('lock: only a person in a terminal may approve');
      process.exit(2);
    }
    mkdirSync(join(root, 'cases'), { recursive: true });
    writeFileSync(file, `${JSON.stringify(now, null, 2)}\n`);
    finish('lock', [], `${Object.keys(now).length} cases, tests and page classes recorded as approved`);
  }

  const problems = lockProblems(root);
  if (problems.length) problems.push('review the change, then run: npm run lock -- save');
  finish('lock', problems, `${Object.keys(now).length} cases, tests and page classes match their approval`);
}
