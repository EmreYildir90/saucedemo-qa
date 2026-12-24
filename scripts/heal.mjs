#!/usr/bin/env node
/**
 * Repair drill and repair check: a healed spec may differ from before only in its test IDs.
 *   node scripts/heal.mjs snapshot        remember the specs as they are now
 *   node scripts/heal.mjs drill <area>    snapshot, then break one test ID in tests/<area>.spec.ts
 *   node scripts/heal.mjs check           compare the specs with the snapshot
 * Steps, input data, assertions, matchers and timeouts must all be unchanged.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { contractIds, finish, projectRoot, read, show, testFiles } from './lib/sources.mjs';

const root = projectRoot();
const contract = contractIds(root);
const baseline = join(root, 'artifacts', 'heal-baseline.json');
const ID = /getByTestId\(\s*(['"])(.*?)\1\s*\)/g;

const idsOf = (text) => [...text.matchAll(ID)].map((m) => m[2]);
const mask = (text) => text.replaceAll('\r\n', '\n').replace(ID, 'getByTestId(#)');
const specs = () => Object.fromEntries(testFiles(root).map((f) => [show(root, f), read(f)]));
const unknown = (all) => Object.entries(all).flatMap(([file, text]) => idsOf(text).filter((id) => !contract.has(id)).map((id) => `${file}: "${id}" is not in the contract`));

function snapshot() {
  const all = specs();
  // A snapshot of already broken specs would make the break look correct.
  const broken = unknown(all);
  if (broken.length) finish('heal snapshot', broken, '');
  mkdirSync(join(root, 'artifacts'), { recursive: true });
  writeFileSync(baseline, JSON.stringify(all, null, 2));
  return all;
}

const [command, area] = process.argv.slice(2);

if (command === 'snapshot') {
  finish('heal snapshot', [], `${Object.keys(snapshot()).length} specs remembered`);
} else if (command === 'drill') {
  const file = `tests/${area}.spec.ts`;
  if (!read(join(root, file))) finish('heal drill', [`${file} does not exist`], '');
  const all = snapshot();
  const id = idsOf(all[file])[0];
  if (!id) finish('heal drill', [`${file} has no test ID to break`], '');
  const next = all[file].replace(ID, (match, quote, found) => (found === id ? match.replace(id, `${id}-old`) : match));
  writeFileSync(join(root, file), next);
  finish('heal drill', [], `${file} now looks for "${id}-old" instead of "${id}". Run the tests, then the investigator and healer, then: node scripts/heal.mjs check`);
} else if (command === 'check') {
  const saved = read(baseline);
  if (!saved) finish('heal check', ['no snapshot; run: node scripts/heal.mjs snapshot'], '');
  const before = JSON.parse(saved);
  const now = specs();
  const problems = unknown(now);
  const changes = [];
  for (const file of new Set([...Object.keys(before), ...Object.keys(now)])) {
    if (!(file in now)) problems.push(`${file} was removed`);
    else if (!(file in before)) problems.push(`${file} is new`);
    else if (mask(before[file]) !== mask(now[file])) {
      const a = mask(before[file]).split('\n');
      const b = mask(now[file]).split('\n');
      const at = a.findIndex((line, i) => line !== b[i]);
      problems.push(`${file}:${(at < 0 ? a.length : at) + 1} changed something other than a test ID`);
    } else {
      const old = idsOf(before[file]);
      idsOf(now[file]).forEach((id, i) => { if (id !== old[i]) changes.push(`${file}: "${old[i]}" -> "${id}"`); });
    }
  }
  for (const change of new Set(changes)) console.log(`  changed ${change}`);
  finish('heal check', problems, changes.length ? 'only test IDs changed; confirm each one above, then run npm run trace' : 'specs match the snapshot');
} else {
  console.log('Usage: node scripts/heal.mjs snapshot | drill <area> | check');
  process.exit(1);
}
