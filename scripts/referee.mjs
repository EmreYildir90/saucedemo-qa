#!/usr/bin/env node
/**
 * Did a person approve the changes to protected files in this pull request?
 * GitHub runs this from main (.github/workflows/referee.yml), so a pull request cannot change its own judge.
 *
 * Only drafts and documentation are free to change. Anything else needs the label "referee-approved", and only
 * the act of adding it passes: a later push turns the check red until the label is removed and added again.
 *
 * Input: one JSON array of file names per line on stdin. ACTION and LABEL describe the event.
 */
import { readFileSync } from 'node:fs';

const APPROVAL = 'referee-approved';
const FREE = [/^pipeline\/(?!package\.json$|tsconfig\.json$)[a-z][a-z0-9-]*\.json$/, /^docs\/(?:[\w-]+\/)*[\w-]+\.md$/i, /^README\.md$/];
const GITHUB_LIMIT = 3000; // GitHub lists no more files than this, so a longer change cannot be judged

const lines = readFileSync(0, 'utf8').split('\n').filter((l) => l.trim());
// A renamed file has two names, and both count.
const names = [...new Set(lines.flatMap((l) => JSON.parse(l)).filter(Boolean))];
const guarded = names.filter((n) => !FREE.some((f) => f.test(n))).sort();

if (!names.length || lines.length >= GITHUB_LIMIT) {
  console.log(`referee: FAIL (${lines.length} files listed; cannot judge this pull request)`);
  process.exit(1);
}
if (!guarded.length) {
  console.log(`referee: PASS (${names.length} files, all drafts or documentation)`);
  process.exit(0);
}
console.log('Protected files changed:');
for (const name of guarded) console.log(`  ${JSON.stringify(name)}`);
if (process.env.ACTION === 'labeled' && process.env.LABEL === APPROVAL) {
  console.log(`referee: PASS (${guarded.length} protected files, approved with the label ${APPROVAL})`);
  process.exit(0);
}
console.log(`Read each change. If you agree, add the label ${APPROVAL}. If the label is already there, remove it and add it again.`);
console.log(`referee: FAIL (${guarded.length} protected files need a person)`);
process.exit(1);
