import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('CLI emits valid JSON', () => {
  const r = spawnSync(process.execPath, ['bin/license-notice-checker.js', 'examples/good', '--format', 'json'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).detectedLicense, 'MIT');
});

test('CLI fails on mismatch with fail-on error', () => {
  const r = spawnSync(process.execPath, ['bin/license-notice-checker.js', 'examples/bad', '--fail-on', 'error'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
});
