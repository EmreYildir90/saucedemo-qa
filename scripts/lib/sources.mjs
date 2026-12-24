// Reads the ground-truth files: PRD rules, selector contract, cases, specs.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

/** Project folder: --root <dir> if given (the self-tests use it), otherwise this repository. */
export function projectRoot(args = process.argv) {
  const at = args.indexOf('--root');
  return at > 0 && args[at + 1] ? resolve(args[at + 1]) : resolve(import.meta.dirname, '..', '..');
}

export const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : '');

export const show = (root, path) => relative(root, path).replaceAll('\\', '/');

/** Map of rule ID to rule text, from PRD lines like "- **CART-1** The cart badge ...". */
export function prdRules(root) {
  const rules = new Map();
  for (const [, id, text] of read(join(root, 'PRD.md')).matchAll(/^- \*\*([A-Z]+-\d+)\*\*\s+(.+)$/gm)) rules.set(id, text.trim());
  return rules;
}

/** The rows of contract/contract.md, and what is wrong with them. A section "## LoginPage: ..." becomes a page class. */
function contractRows(root) {
  const rows = [];
  const problems = [];
  let page;
  for (const line of read(join(root, 'contract', 'contract.md')).split(/\r?\n/)) {
    if (line.startsWith('#')) page = line.match(/^## ([A-Z][A-Za-z0-9]*):/)?.[1];
    if (!line.startsWith('|') || /^\|(?: Name \||-)/.test(line)) continue;
    const [, name, id] = line.match(/^\| `([^`]+)` \| `([^`]+)` \|/) ?? [];
    if (!name) problems.push(`cannot read this row: ${line}`);
    else if (!page) problems.push(`"${name}" is not in a section such as "## LoginPage: ..."`);
    else rows.push({ name, id, page, property: propertyName(name) });
  }
  return { rows, problems };
}

/** The property of a page class: "login-button" becomes loginButton. */
function propertyName(name) {
  const [first = '', ...rest] = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  return first + rest.map((word) => word[0].toUpperCase() + word.slice(1)).join('');
}

/** Every element the framework knows: a map of its name to { id, page, property }. */
export function readContract(root) {
  return new Map(contractRows(root).rows.map((row) => [row.name, row]));
}

/** What makes the contract unusable. Each name and each ID on the site may appear once, so there is one place to change. */
export function contractProblems(root) {
  const { rows, problems } = contractRows(root);
  if (!rows.length) problems.push('no elements found');
  const seen = new Set();
  for (const { name, id, page, property } of rows) {
    if (!/^[A-Za-z]/.test(property) || property === 'constructor') problems.push(`"${name}" cannot become a property of ${page}`);
    for (const [what, key] of [[`the name "${name}"`, `name ${name}`], [`the ID "${id}"`, `id ${id}`], [`${page}.${property}`, `property ${page}.${property}`]]) {
      if (seen.has(key)) problems.push(`${what} is used twice`);
      seen.add(key);
    }
  }
  return problems.map((p) => `contract/contract.md: ${p}`);
}

/** Every cases/<area>.json as { area, file, cases, error }. */
export function caseFiles(root) {
  const dir = join(root, 'cases');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => {
    const entry = { area: f.slice(0, -'.json'.length), file: `cases/${f}`, cases: [], error: null };
    try {
      const data = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      if (Array.isArray(data)) entry.cases = data;
      else entry.error = 'must be a JSON array';
    } catch (err) {
      entry.error = `is not valid JSON: ${err.message}`;
    }
    return entry;
  });
}

/** Every file under a folder that passes the filter, as absolute paths. */
function filesIn(dir, filter) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true }).filter((f) => filter.test(f)).sort().map((f) => join(dir, f));
}

/** Every TypeScript file under tests/. */
export const testFiles = (root) => filesIn(join(root, 'tests'), /\.[cm]?tsx?$/);

/** Everything under pages/. */
export const generatedPages = (root) => filesIn(join(root, 'pages'), /./);

/** Print the outcome of a check and end the process: 0 when there are no problems, 1 otherwise. */
export function finish(name, problems, summary) {
  if (problems.length) {
    console.log(`${name}: FAIL (${problems.length} problem${problems.length === 1 ? '' : 's'})`);
    for (const p of problems) console.log(`  - ${p}`);
    process.exit(1);
  }
  console.log(`${name}: PASS (${summary})`);
  process.exit(0);
}
