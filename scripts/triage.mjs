#!/usr/bin/env node
/**
 * Failure sorter. Run after a test run: node scripts/triage.mjs
 * Reads artifacts/results.json and writes artifacts/triage.md. It says what kind of failure each red
 * test is; whether the product or the test is wrong is still for failure-investigator and a person.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { projectRoot, read, show } from './lib/sources.mjs';

const root = projectRoot();
const text = read(join(root, 'artifacts', 'results.json'));
if (!text) {
  console.log('triage: no artifacts/results.json; run npm test first');
  process.exit(1);
}

const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
const line = (error, label) => error.match(new RegExp(`^\\s*${label}[^:\\n]*:\\s*(.+)$`, 'm'))?.[1].trim();

function kindOf(error) {
  if (/net::ERR_|NS_ERROR_/.test(error)) return 'network';
  if (/element\(s\) not found/.test(error)) return 'element not found';
  if (line(error, 'Expected') && line(error, 'Received')) return 'wrong value';
  if (/waiting for .*getByTestId/.test(error)) return 'element not found';
  if (/timeout|timed out/i.test(error)) return 'timeout';
  return 'other';
}

const red = [];
function walk(suite) {
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      const result = t.results?.at(-1);
      if (!result || ['passed', 'skipped'].includes(result.status)) continue;
      const error = (result.errors ?? []).map((e) => e.message ?? '').join('\n').replace(ANSI, '');
      const trace = result.attachments?.find((a) => a.name === 'trace')?.path;
      red.push({
        title: spec.title,
        kind: kindOf(error),
        expected: line(error, 'Expected'),
        received: line(error, 'Received'),
        trace: trace ? show(root, trace) : undefined,
      });
    }
  }
  for (const child of suite.suites ?? []) walk(child);
}

const report = JSON.parse(text);
for (const suite of report.suites ?? []) walk(suite);
// A run that could not start has errors but no tests, and must not read as green.
const broken = (report.errors ?? []).map((e) => String(e.message ?? '').replace(ANSI, '').split('\n')[0]);

const md = ['# Triage', '', `${red.length} red test${red.length === 1 ? '' : 's'}.`, ''];
for (const f of red) {
  md.push(`## ${f.title}`, '', `- Kind: ${f.kind}`, `- Expected: ${f.expected ?? 'not reported'}`, `- Actual: ${f.received ?? 'not reported'}`, `- Trace: ${f.trace ?? 'none'}`, '');
}
for (const e of broken) md.push(`- Run error: ${e}`);
writeFileSync(join(root, 'artifacts', 'triage.md'), `${md.join('\n')}\n`);

for (const f of red) console.log(`  ${f.kind.padEnd(18)} ${f.title}`);
for (const e of broken) console.log(`  run error          ${e}`);
console.log(`triage: ${red.length} red, details in artifacts/triage.md`);
process.exit(red.length || broken.length ? 1 : 0);
