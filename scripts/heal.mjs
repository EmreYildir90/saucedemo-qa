#!/usr/bin/env node
/**
 * Repair drill and repair check: a repaired locator may change only an "ID on the site" in the contract.
 *   node scripts/heal.mjs snapshot        remember the contract, cases and tests as they are now
 *   node scripts/heal.mjs drill <area>    snapshot, then break the ID of one element that <area> uses
 *   node scripts/heal.mjs check           compare them with the snapshot
 * Names, cases, steps, input data and expected values must all be unchanged.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caseFiles, contractProblems, finish, projectRoot, read, readContract, show, testFiles } from './lib/sources.mjs';

const CONTRACT = 'contract/contract.md';
const root = projectRoot();
const baseline = join(root, 'artifacts', 'heal-baseline.json');
const lf = (text) => text.replaceAll('\r\n', '\n');

/** The contract with every ID on the site hidden, so that only other changes show. */
const mask = (text) => text.replace(/^(\| `[^`]+` \| )`[^`]+`( \|)/gm, '$1#$2');

function current() {
  const files = [CONTRACT, ...caseFiles(root).map((f) => f.file), ...testFiles(root).map((f) => show(root, f))];
  return Object.fromEntries(files.map((f) => [f, lf(read(join(root, f)))]));
}

function snapshot() {
  const problems = contractProblems(root);
  if (problems.length) finish('heal snapshot', problems, '');
  const all = { files: current(), ids: Object.fromEntries([...readContract(root)].map(([name, l]) => [name, l.id])) };
  mkdirSync(join(root, 'artifacts'), { recursive: true });
  writeFileSync(baseline, JSON.stringify(all, null, 2));
  return all;
}

const [command, area] = process.argv.slice(2);

if (command === 'snapshot') {
  finish('heal snapshot', [], `${Object.keys(snapshot().files).length} files remembered`);
} else if (command === 'drill') {
  const cases = caseFiles(root).find((f) => f.area === area)?.cases ?? [];
  const name = cases.flatMap((c) => [...c.steps, ...c.expected]).find((s) => s.testId)?.testId;
  if (!name) finish('heal drill', [`cases/${area}.json has no element to break`], '');
  const { files, ids } = snapshot();
  const row = `| \`${name}\` | \`${ids[name]}\` |`;
  writeFileSync(join(root, CONTRACT), files[CONTRACT].replace(row, () => `| \`${name}\` | \`${ids[name]}-old\` |`));
  finish('heal drill', [], `the contract now looks for "${ids[name]}-old" instead of "${ids[name]}". Run npm run generate and the tests, then the investigator and healer, then npm run heal:check`);
} else if (command === 'check') {
  const saved = read(baseline);
  if (!saved) finish('heal check', ['no snapshot; run: node scripts/heal.mjs snapshot'], '');
  const { files: before, ids } = JSON.parse(saved);
  const now = current();
  const problems = contractProblems(root);
  for (const file of new Set([...Object.keys(before), ...Object.keys(now)])) {
    if (!(file in now)) { problems.push(`${file} was removed`); continue; }
    if (!(file in before)) { problems.push(`${file} is new`); continue; }
    const [a, b] = (file === CONTRACT ? [mask(before[file]), mask(now[file])] : [before[file], now[file]]).map((t) => t.split('\n'));
    if (a.join('\n') === b.join('\n')) continue;
    const at = a.findIndex((line, i) => line !== b[i]);
    problems.push(`${file}:${(at < 0 ? a.length : at) + 1} changed something other than an ID on the site`);
  }
  const changes = [...readContract(root)].filter(([name, l]) => name in ids && ids[name] !== l.id);
  for (const [name, l] of changes) console.log(`  changed ${name}: "${ids[name]}" -> "${l.id}"`);
  finish('heal check', problems, changes.length ? 'only IDs on the site changed; confirm each one above' : 'everything matches the snapshot');
} else {
  console.log('Usage: node scripts/heal.mjs snapshot | drill <area> | check');
  process.exit(1);
}
