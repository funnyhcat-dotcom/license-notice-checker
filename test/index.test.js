import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLicense, detectLicense, formatReport } from '../src/index.js';

test('detects common licenses', () => {
  assert.equal(detectLicense('MIT License\nPermission is hereby granted'), 'MIT');
  assert.equal(detectLicense('Apache License\nVersion 2.0'), 'Apache');
});

test('good example passes', () => {
  const report = checkLicense(new URL('../examples/good', import.meta.url).pathname);
  assert.equal(report.summary.errors, 0);
  assert.equal(report.detectedLicense, 'MIT');
});

test('bad example catches mismatch', () => {
  const report = checkLicense(new URL('../examples/bad', import.meta.url).pathname);
  assert.ok(report.findings.some(f => f.code === 'license_mismatch'));
  assert.ok(report.summary.errors >= 1);
});

test('formats reports', () => {
  const report = checkLicense(new URL('../examples/good', import.meta.url).pathname);
  assert.match(formatReport(report, 'text'), /consistent/);
  assert.match(formatReport(report, 'markdown'), /License Notice/);
  assert.doesNotThrow(() => JSON.parse(formatReport(report, 'json')));
});
