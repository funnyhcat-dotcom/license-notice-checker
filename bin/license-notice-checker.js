#!/usr/bin/env node
import { checkLicense, formatReport } from '../src/index.js';

function help() {
  return `license-notice-checker\n\nCheck LICENSE, package metadata, and source notice consistency.\n\nUsage:\n  license-notice-checker [path] [options]\n  license-check-lite [path] [options]\n\nOptions:\n  --format <text|json|markdown> Output format (default: text)\n  --fail-on <none|warn|error>   Exit non-zero for warnings/errors (default: none)\n  --require-source-header       Warn when source files lack Copyright/SPDX headers\n  -h, --help                    Show help\n\nExamples:\n  license-notice-checker\n  license-notice-checker . --fail-on error\n  license-notice-checker . --format markdown > LICENSE_CHECK.md\n`;
}
const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help')) { process.stdout.write(help()); process.exit(0); }
let target = '.';
let format = 'text';
let failOn = 'none';
let requireSourceHeader = false;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--format') format = args[++i] || format;
  else if (a === '--fail-on') failOn = args[++i] || failOn;
  else if (a === '--require-source-header') requireSourceHeader = true;
  else if (!a.startsWith('-')) target = a;
  else { console.error(`Unknown option: ${a}`); process.exit(2); }
}
if (!['text', 'json', 'markdown'].includes(format)) { console.error('Invalid --format'); process.exit(2); }
if (!['none', 'warn', 'error'].includes(failOn)) { console.error('Invalid --fail-on'); process.exit(2); }
const report = checkLicense(target, { requireSourceHeader });
process.stdout.write(formatReport(report, format));
if (failOn === 'error' && report.summary.errors) process.exit(1);
if (failOn === 'warn' && (report.summary.errors || report.summary.warnings)) process.exit(1);
