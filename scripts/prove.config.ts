// Used only by scripts/prove.mjs. The normal settings, with short waits because most of these tests must fail.
import { join } from 'node:path';
import base from '../playwright.config';

const dir = process.env.PROVE_DIR;
if (!dir) throw new Error('Run this through: npm run prove');

export default {
  ...base,
  testDir: dir,
  outputDir: join(dir, 'output'),
  reporter: [['json', { outputFile: join(dir, 'results.json') }]],
  timeout: 20_000,
  expect: { timeout: 5_000 },
  use: { ...base.use, actionTimeout: 5_000, trace: 'off', screenshot: 'off' },
};
