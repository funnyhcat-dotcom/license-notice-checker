import fs from 'node:fs';
import path from 'node:path';

const LICENSE_IDS = {
  MIT: /MIT License|Permission is hereby granted/i,
  Apache: /Apache License|Version 2\.0/i,
  ISC: /ISC License|Permission to use, copy, modify/i,
  BSD: /Redistribution and use in source and binary forms/i,
  GPL: /GNU GENERAL PUBLIC LICENSE/i
};

function exists(root, name) { return fs.existsSync(path.join(root, name)); }
function read(root, name) { try { return fs.readFileSync(path.join(root, name), 'utf8'); } catch { return ''; } }
function json(root, name) { try { return JSON.parse(read(root, name)); } catch { return null; } }

export function detectLicense(text) {
  for (const [id, re] of Object.entries(LICENSE_IDS)) if (re.test(text)) return id;
  return text.trim() ? 'Unknown' : null;
}

export function checkLicense(root = process.cwd(), options = {}) {
  const findings = [];
  const licenseFile = ['LICENSE', 'LICENSE.md', 'COPYING'].find(name => exists(root, name));
  const licenseText = licenseFile ? read(root, licenseFile) : '';
  const detected = detectLicense(licenseText);
  const pkg = json(root, 'package.json');

  if (!licenseFile) findings.push(error('missing_license_file', 'No LICENSE file found.', 'Add a LICENSE file at the repository root.'));
  else if (detected === 'Unknown') findings.push(warn('unknown_license_text', 'LICENSE exists but the license type was not recognized.', 'Use a standard OSI license text.'));

  if (pkg) {
    if (!pkg.license) findings.push(error('missing_package_license', 'package.json has no license field.', 'Add "license" to package.json.'));
    else if (detected && detected !== 'Unknown' && !sameLicense(pkg.license, detected)) findings.push(error('license_mismatch', `package.json license (${pkg.license}) does not match LICENSE (${detected}).`, 'Make package.json license match the LICENSE file.'));
    if (!pkg.author) findings.push(warn('missing_author', 'package.json has no author field.', 'Add an author or organization name.'));
  } else if (options.expectPackage !== false) {
    findings.push(warn('missing_package_json', 'No package.json found.', 'Skip this warning for non-Node projects or add package metadata.'));
  }

  const noticeFile = ['NOTICE', 'NOTICE.md'].find(name => exists(root, name));
  if (/apache/i.test(pkg?.license || '') && !noticeFile) findings.push(warn('apache_without_notice', 'Apache-style packages often include NOTICE when attribution is needed.', 'Add NOTICE if your project carries required notices.'));

  if (options.requireSourceHeader) {
    const sourceFiles = listSource(root).slice(0, 200);
    const missing = sourceFiles.filter(file => !/Copyright|SPDX-License-Identifier/i.test(fs.readFileSync(file, 'utf8')));
    if (missing.length) findings.push(warn('missing_source_headers', `${missing.length} source files have no copyright or SPDX header.`, 'Add SPDX-License-Identifier comments or disable --require-source-header.'));
  }

  return { root: path.resolve(root), licenseFile: licenseFile || null, detectedLicense: detected, packageLicense: pkg?.license || null, findings, summary: summarize(findings) };
}

function sameLicense(pkgLicense, detected) {
  const n = String(pkgLicense).toLowerCase();
  if (detected === 'Apache') return n.includes('apache');
  return n === detected.toLowerCase();
}
function error(code, message, suggestion) { return { level: 'error', code, message, suggestion }; }
function warn(code, message, suggestion) { return { level: 'warning', code, message, suggestion }; }
function summarize(findings) { return { errors: findings.filter(f => f.level === 'error').length, warnings: findings.filter(f => f.level === 'warning').length }; }
function listSource(root) {
  const out = [];
  const skip = new Set(['.git', 'node_modules', 'coverage', 'dist', 'build']);
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(ent.name)) continue;
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (/\.(js|ts|jsx|tsx|mjs|cjs)$/i.test(ent.name)) out.push(p);
    }
  }
  try { walk(root); } catch {}
  return out;
}

export function formatReport(report, format = 'text') {
  if (format === 'json') return `${JSON.stringify(report, null, 2)}\n`;
  if (format === 'markdown') {
    const lines = ['# License Notice Check', '', `Detected license: ${report.detectedLicense || 'none'}`, `Package license: ${report.packageLicense || 'none'}`, '', `Summary: ${report.summary.errors} errors, ${report.summary.warnings} warnings`, ''];
    if (!report.findings.length) lines.push('✅ License metadata looks consistent.');
    for (const f of report.findings) lines.push(`- **${f.level}** \`${f.code}\`: ${f.message} ${f.suggestion}`);
    return `${lines.join('\n')}\n`;
  }
  const lines = [`License Notice Check: ${report.summary.errors} errors, ${report.summary.warnings} warnings`, `Detected: ${report.detectedLicense || 'none'} · package.json: ${report.packageLicense || 'none'}`];
  if (!report.findings.length) lines.push('✓ License metadata looks consistent.');
  for (const f of report.findings) lines.push(`${f.level === 'error' ? '✖' : '~'} ${f.level} ${f.code} — ${f.message}\n  fix: ${f.suggestion}`);
  return `${lines.join('\n')}\n`;
}
