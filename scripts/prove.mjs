#!/usr/bin/env node
/**
 * Proves that every test can fail. Run: npm run prove   (or one area: npm run prove -- login)
 * Runs each case as it is, which must pass, and once more for every step left out and every expected
 * value made wrong, which must all fail. A broken version that still passes means the test checks
 * nothing there. A step that cannot be proved this way needs a "why" in its approved case.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { caseFiles, finish, projectRoot, read, readContract } from './lib/sources.mjs';
import { caseProblems, describe, variants, variantsCode } from './lib/steps.mjs';

/** What the results say about the tests. "results" maps a title to { status, error }. */
export function judge(all, results) {
  const problems = [];
  for (const v of all) {
    const r = results.get(v.title);
    if (!r || ['skipped', 'interrupted'].includes(r.status) || /net::ERR_|browserType\.launch/.test(r.error)) problems.push(`${v.id}: could not try ${v.what}; run it again`);
    else if (v.original && r.status !== 'passed') problems.push(`${v.id}: the test itself is red, so nothing about it is proved`);
    else if (!v.original && r.status === 'passed') problems.push(`${v.id}: still passes after ${v.what}`);
  }
  return problems;
}

/** The last result of each test in a Playwright report, by title. */
export function readResults(file) {
  const results = new Map();
  const walk = (suite) => {
    for (const spec of suite.specs ?? []) {
      const r = spec.tests?.[0]?.results?.at(-1);
      if (r) results.set(spec.title, { status: r.status, error: (r.errors ?? []).map((e) => e.message ?? '').join('\n') });
    }
    for (const s of suite.suites ?? []) walk(s);
  };
  for (const s of JSON.parse(read(file) || '{}').suites ?? []) walk(s);
  return results;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = projectRoot();
  const only = process.argv[2]?.startsWith('--') ? undefined : process.argv[2];
  const contract = readContract(root);
  const files = caseFiles(root).filter((f) => !only || f.area === only);
  if (only && !files.length) finish('prove', [`cases/${only}.json does not exist`], '');
  const bad = files.flatMap((f) => [...(f.error ? [`${f.file} ${f.error}`] : []), ...f.cases.flatMap((c) => caseProblems(c, contract).map((p) => `${f.file} ${c.id}: ${p}`))]);
  if (bad.length) finish('prove', bad, '');
  const cases = files.flatMap((f) => f.cases);
  if (!cases.length) finish('prove', [], 'no cases yet');

  // A new folder for each run, so an old result can never be mistaken for a new one.
  const run = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = join(root, 'artifacts', `prove-${run}`);
  mkdirSync(dir, { recursive: true });
  for (const f of files) if (f.cases.length) writeFileSync(join(dir, `${f.area}.spec.ts`), variantsCode(f.cases, contract));

  const all = cases.flatMap(variants);
  console.log(`prove: trying ${all.length} versions of ${cases.length} cases...`);
  const cli = join(dirname(createRequire(import.meta.url).resolve('@playwright/test/package.json')), 'cli.js');
  spawnSync(process.execPath, [cli, 'test', '--config', join(import.meta.dirname, 'prove.config.ts')],
    { cwd: root, env: { ...process.env, PROVE_DIR: dir }, stdio: ['ignore', 'ignore', 'inherit'] });

  for (const c of cases) c.steps.forEach((s, i) => { if (s.why) console.log(`  not proved: ${c.id} step ${i + 1} (${describe(s)}): ${s.why}`); });
  finish('prove', judge(all, readResults(join(dir, 'results.json'))), `${all.length - cases.length} broken versions of ${cases.length} cases all failed, as they should`);
}
