// The language of a test case: what a step may do, what a check may compare, and the Playwright code
// each one becomes. Nothing outside this file can end up in a generated test.

const CREDENTIAL = /^\$(standard|lockedOut)\.(username|password)$/;
const isText = (v) => typeof v === 'string' && v.trim() !== '';

/** What each matcher may compare with. A matcher that is not listed here is rejected. */
export const MATCHERS = new Map([
  ['toBeVisible', (v) => v === null],
  ['toHaveCount', (v) => Number.isInteger(v) && v >= 0],
  ['toHaveText', (v) => isText(v) || (Array.isArray(v) && v.length > 0 && v.every(isText))],
  ['toHaveURL', (v) => isText(v) && v.startsWith('/')],
  ['toHaveValue', (v) => typeof v === 'string'],
]);

/** Who opens the browser: a visitor starts on an empty page, a shopper is signed in on the products page. */
export const STARTS = new Map([['visitor', '{ page }'], ['shopper', '{ shopper: page }']]);

/** The keys each action needs besides "do". Any action may also have "why"; see prove.mjs. */
const ACTIONS = new Map([
  ['open', ['path']],
  ['click', ['testId']],
  ['fill', ['testId', 'value']],
  ['select', ['testId', 'value']],
  ['menu', []],
  ['reload', []],
  ['expect', ['testId', 'assert', 'value']],
]);

export function checkProblems(e, contract) {
  if (e === null || typeof e !== 'object') return ['a check must be an object'];
  const allowed = MATCHERS.get(e.assert);
  if (!allowed) return [`"${e.assert}" is not an accepted matcher; use one of ${[...MATCHERS.keys()].join(', ')}`];
  const out = [];
  if (!allowed(e.value)) out.push(`${e.assert} cannot compare with ${JSON.stringify(e.value)}`);
  if (e.assert === 'toHaveURL') { if (e.testId) out.push('toHaveURL is about the page; leave testId null'); }
  else if (!e.testId) out.push(`${e.assert} needs a testId`);
  if (e.testId && !contract.has(e.testId)) out.push(`test ID "${e.testId}" is not in the contract`);
  return out;
}

export function stepProblems(step, contract) {
  if (typeof step === 'string') return [`"${step}" is plain text; automation-engineer must make it an exact step`];
  if (step === null || typeof step !== 'object') return ['a step must be an object'];
  const keys = ACTIONS.get(step.do);
  if (!keys) return [`"${step.do}" is not an action; use one of ${[...ACTIONS.keys()].join(', ')}`];
  const out = [];
  for (const key of Object.keys(step)) if (!['do', 'why', ...keys].includes(key)) out.push(`${step.do} does not take "${key}"`);
  if ('why' in step && !isText(step.why)) out.push('"why" must say why the step cannot be proved');
  if (step.do === 'expect') return [...out, ...checkProblems(step, contract)];
  if (keys.includes('path') && !/^\/(?!\/)/.test(step.path ?? '')) out.push('path must start with a single /');
  if (keys.includes('testId') && !contract.has(step.testId)) out.push(`test ID "${step.testId}" is not in the contract`);
  if (keys.includes('value') && !isText(step.value)) out.push('value must be a text');
  else if (keys.includes('value') && step.value.startsWith('$') && !CREDENTIAL.test(step.value)) out.push(`"${step.value}" is not a known login; use $standard or $lockedOut with .username or .password`);
  if (step.do === 'click' && step.testId === 'open-menu') out.push('use the menu action instead of clicking open-menu');
  return out;
}

/** Everything that stops a case from becoming a test. */
export function caseProblems(c, contract) {
  const out = [];
  if (!STARTS.has(c.start)) out.push(`"start" must be one of ${[...STARTS.keys()].join(', ')}`);
  if (typeof c.title !== 'string' || /[\r\n]/.test(c.title)) out.push('title must be one line of text');
  (Array.isArray(c.steps) ? c.steps : []).forEach((s, i) => out.push(...stepProblems(s, contract).map((p) => `step ${i + 1}: ${p}`)));
  (Array.isArray(c.expected) ? c.expected : []).forEach((e, i) => out.push(...checkProblems(e, contract).map((p) => `expected ${i + 1}: ${p}`)));
  return out;
}

const describeCheck = (e) => `${e.testId ?? 'the page'} ${e.assert}${e.value === null ? '' : ` ${JSON.stringify(e.value)}`}`;

/** A step in words, for the person who approves it. */
export function describe(s) {
  if (s.do === 'expect') return `check ${describeCheck(s)}`;
  if (s.do === 'open') return `open ${s.path}`;
  if (s.do === 'click') return `click ${s.testId}`;
  if (s.do === 'fill') return `fill ${s.testId} with ${JSON.stringify(s.value)}`;
  if (s.do === 'select') return `choose ${JSON.stringify(s.value)} in ${s.testId}`;
  return s.do === 'menu' ? 'open the side menu' : 'reload the page';
}

/** A value as TypeScript source. Text from a case or the contract always stays text. */
export function quote(v) {
  if (Array.isArray(v)) return `[${v.map(quote).join(', ')}]`;
  if (typeof v !== 'string') return String(v);
  return v.includes("'") ? JSON.stringify(v) : `'${JSON.stringify(v).slice(1, -1).replaceAll('\\"', '"')}'`;
}

const variable = (page) => page[0].toLowerCase() + page.slice(1);

/** An element as the property of its page class: login-button is loginPage.loginButton. */
function locate(name, contract) {
  const { page, property } = contract.get(name);
  return `${variable(page)}.${property}`;
}

function checkCode({ testId, assert, value }, wrong, contract) {
  const subject = assert === 'toHaveURL' ? 'page' : locate(testId, contract);
  if (assert === 'toBeVisible') return `await expect(${subject})${wrong ? '.not' : ''}.toBeVisible();`;
  let v = value;
  if (wrong) {
    if (typeof v === 'number') v += 1;
    else if (Array.isArray(v)) v = [`${v[0]} !`, ...v.slice(1)];
    else v = assert === 'toHaveURL' ? '/not-this-page' : `${v} !`;
  }
  return `await expect(${subject}).${assert}(${quote(v)});`;
}

function stepCode(s, wrong, contract) {
  if (s.do === 'expect') return checkCode(s, wrong, contract);
  const value = CREDENTIAL.test(s.value ?? '') ? `users.${s.value.slice(1)}` : quote(s.value);
  if (s.do === 'open') return `await open(page, ${quote(s.path)});`;
  if (s.do === 'click') return `await ${locate(s.testId, contract)}.click();`;
  if (s.do === 'fill') return `await ${locate(s.testId, contract)}.fill(${value});`;
  if (s.do === 'select') return `await ${locate(s.testId, contract)}.selectOption(${value});`;
  return s.do === 'menu' ? 'await openMenu(page);' : 'await page.reload();';
}

/** One case as Playwright code. "broken" leaves out one line, or makes one check expect something wrong. */
function testCode(c, title, contract, broken = {}) {
  const steps = [...c.steps, ...c.expected.map((e) => ({ ...e, do: 'expect' }))];
  const lines = steps.map((s, i) => (i === broken.without ? null : `  ${stepCode(s, i === broken.wrong, contract)}`)).filter(Boolean);
  const pages = new Set(steps.filter((s, i) => s.testId && i !== broken.without).map((s) => contract.get(s.testId).page));
  const objects = [...pages].map((p) => `  const ${variable(p)} = new ${p}(page);\n`).join('');
  return `test(${quote(title)}, async (${STARTS.get(c.start)}) => {\n${objects}${objects && '\n'}${lines.join('\n')}\n});\n`;
}

/** A whole test file. "up" leads from its folder to the project folder. */
function fileCode(header, up, tests) {
  const body = tests.join('\n');
  const names = ['expect', 'open', 'openMenu', 'test', 'users'].filter((n) => new RegExp(`\\b${n}[(.]`).test(body));
  const pages = new Set([...body.matchAll(/^ {2}const \w+ = new (\w+)\(page\);$/gm)].map((m) => m[1]));
  const imports = [...pages].sort().map((p) => `import { ${p} } from '${up}/pages/${p}';\n`).join('');
  return `${header}\nimport { ${names.join(', ')} } from '${up}/fixtures';\n${imports}\n${body}`;
}

/** The test file for one area. The same cases always give the same text. */
export function specCode(area, cases, contract) {
  return fileCode(`// Generated from cases/${area}.json by: npm run generate. Do not edit; change the case instead.`,
    '..', cases.map((c) => testCode(c, `${c.id} [${c.rule}] ${c.title}`, contract)));
}

/** Every deliberately broken version of a case, and the case itself. All but the original must fail. */
export function variants(c) {
  const all = [...c.steps, ...c.expected.map((e) => ({ ...e, do: 'expect' }))];
  const out = [{ title: `${c.id} | original`, what: 'the test itself', broken: {}, original: true }];
  all.forEach((s, i) => {
    const n = i < c.steps.length ? `step ${i + 1}` : `expected ${i - c.steps.length + 1}`;
    if (s.do === 'expect') out.push({ title: `${c.id} | wrong ${n}`, what: `a wrong value in ${n} (${describe(s)})`, broken: { wrong: i } });
    else if (!s.why) out.push({ title: `${c.id} | without ${n}`, what: `leaving out ${n} (${describe(s)})`, broken: { without: i } });
  });
  return out.map((v) => ({ ...v, id: c.id }));
}

export const variantsCode = (cases, contract) => fileCode('// Written by scripts/prove.mjs. Broken on purpose.', '../..',
  cases.flatMap((c) => variants(c).map((v) => testCode(c, v.title, contract, v.broken))));
