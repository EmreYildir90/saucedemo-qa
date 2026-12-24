// Turns a spec file into facts, using the TypeScript parser instead of regular expressions, so a
// comment never triggers a finding and formatting never hides one.
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const HIDERS = new Set(['only', 'skip', 'fixme', 'fail']);

/** The value of a literal, or undefined when it is only known at run time. */
function literal(node) {
  if (!node) return undefined;
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (ts.isArrayLiteralExpression(node)) {
    const items = node.elements.map(literal);
    return items.includes(undefined) ? undefined : items;
  }
  return undefined;
}

/** a.b.c or a['b'].c as ['a', 'b', 'c']. A call in the chain is skipped: expect(x).not.toBe -> expect, not, toBe. */
function chain(node) {
  if (ts.isIdentifier(node)) return [node.text];
  if (ts.isPropertyAccessExpression(node)) return [...chain(node.expression), node.name.text];
  if (ts.isElementAccessExpression(node)) return [...chain(node.expression), String(literal(node.argumentExpression) ?? '?')];
  if (ts.isCallExpression(node) || ts.isNonNullExpression(node) || ts.isParenthesizedExpression(node)) return chain(node.expression);
  return ['?'];
}

const isFunction = (n) => ts.isArrowFunction(n) || ts.isFunctionExpression(n) || ts.isFunctionDeclaration(n);

export function parseSpec(file) {
  const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
  const spec = { file, imports: [], calls: [], ids: [], hiders: [], tests: [], machine: [] };
  const testNodes = [];
  const hooks = [];

  const visit = (node) => {
    if (ts.isIdentifier(node) && ['process', 'require', 'eval', 'globalThis', 'Function', 'fetch', 'XMLHttpRequest', 'WebSocket'].includes(node.text)) {
      const owner = node.parent;
      const isMember = (ts.isPropertyAccessExpression(owner) || ts.isPropertyAssignment(owner)) && owner.name === node;
      if (!isMember) spec.machine.push({ name: node.text, line: lineOf(node) });
    }
    const reached = ts.isIdentifier(node) ? node.text
      : ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression) ? node.argumentExpression.text : '';
    if (reached === 'request' || reached === 'constructor') spec.machine.push({ name: reached, line: lineOf(node) });
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      spec.imports.push({ from: node.moduleSpecifier.text, line: lineOf(node) });
    }
    if (ts.isCallExpression(node)) {
      const names = chain(node.expression);
      const name = names.at(-1);
      const line = lineOf(node);
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) spec.imports.push({ from: String(literal(node.arguments[0]) ?? '?'), line });
      spec.calls.push({ name, line, args: node.arguments.map(literal) });
      if (name === 'getByTestId') spec.ids.push({ id: literal(node.arguments[0]), line });
      if (names[0] === 'test') {
        if (names.some((n) => HIDERS.has(n))) spec.hiders.push({ what: names.join('.'), line });
        if (name === 'configure' && /\bretries\b/.test(node.getText(sf))) spec.hiders.push({ what: 'configure({ retries })', line });
        if (name === 'beforeEach') hooks.push(node);
        const body = node.arguments.at(-1);
        if (name !== 'describe' && !names.includes('describe') && node.arguments.length >= 2 && ts.isStringLiteralLike(node.arguments[0]) && isFunction(body)) testNodes.push(node);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);

  // Names a test may refer to: constants and helper functions. A test's own constants win over the file's.
  const declarations = (scope, into) => {
    const walk = (node) => {
      if (scope === sf && node !== sf && ts.isCallExpression(node)) return;
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) into.set(node.name.text, node.initializer);
      if (ts.isFunctionDeclaration(node) && node.name) into.set(node.name.text, node);
      ts.forEachChild(node, walk);
    };
    walk(scope);
    return into;
  };
  const fileNames = declarations(sf, new Map());

  for (const node of testNodes) {
    const names = declarations(node, new Map(fileNames));
    const idsIn = (start) => {
      const found = new Set();
      const seen = new Set();
      const walk = (n) => {
        if (ts.isCallExpression(n) && chain(n.expression).at(-1) === 'getByTestId') {
          const id = literal(n.arguments[0]);
          if (typeof id === 'string') found.add(id);
        }
        if (ts.isIdentifier(n) && names.has(n.text) && !seen.has(n.text)) {
          seen.add(n.text);
          walk(names.get(n.text));
        }
        ts.forEachChild(n, walk);
      };
      walk(start);
      return found;
    };

    const assertions = [];
    const findAssertions = (n) => {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) {
        const parts = chain(n.expression);
        let subject = n.expression.expression;
        while (ts.isPropertyAccessExpression(subject)) subject = subject.expression;
        if (parts[0] === 'expect' && ts.isCallExpression(subject)) {
          const matcher = `${parts.includes('not') ? 'not.' : ''}${parts.at(-1)}`;
          assertions.push({ matcher, ids: idsIn(subject), value: literal(n.arguments[0]) ?? null });
        }
      }
      ts.forEachChild(n, findAssertions);
    };
    findAssertions(node);

    const title = literal(node.arguments[0]);
    spec.tests.push({
      title,
      line: lineOf(node),
      caseId: title.match(/^([A-Z]+(?:-[A-Z]+)*-\d+)\b/)?.[1] ?? null,
      rules: [...title.matchAll(/\[([A-Z]+-\d+)\]/g)].map((m) => m[1]),
      ids: new Set([node, ...hooks].flatMap((n) => [...idsIn(n)])),
      assertions,
    });
  }
  return spec;
}
