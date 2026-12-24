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

/** Set of data-test IDs: the first column of every table in contract/contract.md. */
export function contractIds(root) {
  return new Set([...read(join(root, 'contract', 'contract.md')).matchAll(/^\| `([^`]+)` \|/gm)].map((m) => m[1]));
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

/** Every TypeScript file under tests/, as absolute paths. */
export function testFiles(root) {
  const dir = join(root, 'tests');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true }).filter((f) => /\.[cm]?tsx?$/.test(f)).sort().map((f) => join(dir, f));
}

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
