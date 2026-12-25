#!/usr/bin/env node
/**
 * Test closure report for one area, or for "project". Run: npm run closure -- <area>
 *   node scripts/closure.mjs <area>         write the facts into docs/closure/<area>.md
 *   node scripts/closure.mjs check <area>   fail if the facts were changed or the conclusion contradicts them
 * Every number comes from the last test run, the last prove run and the approval lock. closure-reporter adds
 * what only Jira knows, and a conclusion. The decision belongs to a person.
 */
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caseFiles, finish, prdRules, projectRoot, read, readContract } from './lib/sources.mjs';
import { caseProblems, variants, variantsCode } from './lib/steps.mjs';
import { lockProblems } from './lock.mjs';
import { judge, readResults } from './prove.mjs';

const START = '<!-- facts: written by npm run closure, do not edit -->';
const END = '<!-- end of facts -->';
const TODO = '_To be filled in by closure-reporter._';

const root = projectRoot();
const args = process.argv.slice(2).filter((a, i, all) => a !== '--root' && all[i - 1] !== '--root');
const checking = args[0] === 'check';
const area = args[checking ? 1 : 0] ?? '';
const name = checking ? 'closure:check' : 'closure';
const whole = area === 'project';
const files = caseFiles(root).filter((f) => whole || f.area === area);
const contract = readContract(root);

if (!/^[a-z][a-z0-9-]*$/.test(area) || !files.length) finish(name, ['name an area that has approved cases, or "project", for example: npm run closure -- login'], '');
const unusable = files.flatMap((f) => (f.error ? [`${f.file} ${f.error}`] : f.cases.flatMap((c) => caseProblems(c, contract).map((p) => `${f.file} ${c.id}: ${p}`))));
if (unusable.length) finish(name, unusable, '');
const cases = files.flatMap((f) => f.cases);
if (!cases.length) finish(name, [`there are no approved cases for ${area}`], '');

// ---------- the last test run ----------
const resultFile = join(root, 'artifacts', 'results.json');
const started = JSON.parse(read(resultFile) || '{}').stats?.startTime;
const results = readResults(resultFile);
function outcome(c) {
  const spec = join(root, 'tests', `${c.area}.spec.ts`);
  const status = results.get(`${c.id} [${c.rule}] ${c.title}`)?.status;
  // A result older than its test says nothing about the test as it is now.
  if (!status || ['skipped', 'interrupted'].includes(status) || !existsSync(spec) || statSync(spec).mtime > new Date(started)) return 'not run';
  return status === 'passed' ? 'passed' : 'FAILED';
}
const outcomes = new Map(cases.map((c) => [c.id, outcome(c)]));
const count = (what) => [...outcomes.values()].filter((o) => o === what).length;
const idsThat = (what) => [...outcomes].filter(([, o]) => o === what).map(([id]) => id).join(', ');

// ---------- the last prove run of each area, if it tried exactly these cases ----------
const artifacts = join(root, 'artifacts');
const runs = existsSync(artifacts) ? readdirSync(artifacts).filter((d) => d.startsWith('prove-')).sort().reverse() : [];
function proofProblems(f) {
  const run = runs.find((d) => existsSync(join(artifacts, d, `${f.area}.spec.ts`)));
  if (!run || read(join(artifacts, run, `${f.area}.spec.ts`)) !== variantsCode(f.cases, contract)) return [`not proved since the cases changed; run: npm run prove -- ${f.area}`];
  return judge(f.cases.flatMap(variants), readResults(join(artifacts, run, 'results.json')));
}
const unproved = files.filter((f) => f.cases.length).flatMap(proofProblems);
const broken = cases.flatMap(variants).length - cases.length;
const excused = cases.flatMap((c) => c.steps.flatMap((s, i) => (s.why ? [`${c.id} step ${i + 1}`] : [])));

const unapproved = lockProblems(root).filter((p) => whole || p.startsWith(`cases/${area}.json `) || p.startsWith(`tests/${area}.spec.ts `) || p.startsWith('pages/'));
const rules = prdRules(root);
const uncovered = [...rules.keys()].filter((r) => !cases.some((c) => c.rule === r));

const brief = (list) => (list.length > 3 ? `${list.slice(0, 3).join('; ')}; and ${list.length - 3} more` : list.join('; '));
const criteria = [
  ['Every case was run', !count('not run'), count('not run') ? `not run since the test was written: ${idsThat('not run')}` : `${cases.length} cases`],
  ['Every test passed', count('passed') === cases.length, `${count('passed')} of ${cases.length} passed${count('FAILED') ? `; failed: ${idsThat('FAILED')}` : ''}`],
  ['Every test can fail', !unproved.length, brief(unproved) || `${broken} broken versions all failed${excused.length ? `; not proved, with an approved reason: ${excused.join(', ')}` : ''}`],
  ['A person approved the cases, tests and page classes', !unapproved.length, brief(unapproved) || 'everything matches its approval'],
  ...(whole ? [['Every rule has a case', !uncovered.length, uncovered.length ? `no case: ${uncovered.join(', ')}` : `${rules.size} rules`]] : []),
];

const cell = (text) => String(text).replaceAll('|', '/').replace(/\s+/g, ' ');
const facts = `${START}
## Results

Test run: ${count('not run') === cases.length ? 'none' : started}

| Rule | Case | Checks that | Result |
|---|---|---|---|
${cases.map((c) => `| ${c.rule} | ${c.id} | ${cell(c.title)} | ${outcomes.get(c.id)} |`).join('\n')}

## Exit criteria checked by script

| Criterion | Met | Detail |
|---|---|---|
${criteria.map(([what, met, detail]) => `| ${what} | ${met ? 'Yes' : '**No**'} | ${cell(detail)} |`).join('\n')}
${END}`;

const file = `docs/closure/${area}.md`;
const now = read(join(root, file)).replaceAll('\r\n', '\n');
const [from, to] = [now.indexOf(START), now.indexOf(END)];
const met = criteria.filter(([, ok]) => ok).length;

if (checking) {
  const problems = [];
  if (from < 0 || to < from) finish(name, [`${file} has no facts; run: npm run closure -- ${area}`], '');
  if (now.slice(from, to + END.length) !== facts) problems.push(`the facts in ${file} differ from the latest results; run: npm run closure -- ${area}`);
  if (now.includes(TODO)) problems.push(`${file} still has a part to fill in`);
  const answers = [...now.matchAll(/^\*\*Exit criteria met:\*\* (.+)$/gm)].map((m) => m[1].trim());
  if (answers.length !== 1 || !['Yes', 'No'].includes(answers[0])) problems.push('there must be one line "**Exit criteria met:** Yes" or "**Exit criteria met:** No"');
  else if (answers[0] === 'Yes' && met < criteria.length) problems.push(`the conclusion says Yes, but ${criteria.length - met} of the script's criteria are not met`);
  finish(name, problems, `${file} matches the results`);
}

const report = from >= 0 && to > from ? now.slice(0, from) + facts + now.slice(to + END.length) : `# Test closure report: ${area}

${facts}

## Jira

${TODO}

## Conclusion

**Exit criteria met:** ${TODO}

## Decision

A person decides whether testing is finished.

- Decision:
- Name and date:
`;
mkdirSync(join(root, 'docs', 'closure'), { recursive: true });
writeFileSync(join(root, file), report);
finish(name, [], `${file} written; ${met} of ${criteria.length} exit criteria met`);
