'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const html = fs.readFileSync('index.html', 'utf8');
assert.match(html, /<html lang="ar" dir="rtl">/, 'Arabic RTL document');
assert.match(html, /verbasprout-progress/, 'local progress persistence');
assert.match(html, /const lessons=\[/, 'lesson data exists');
assert.equal((html.match(/\{q:'/g) || []).length, 8, 'eight A1 lesson steps');
assert.match(html, /role="status"/, 'accessible feedback region');
assert.match(html, /@media|auto-fit/, 'responsive layout');
assert.doesNotMatch(html, /<script[^>]+src=/i, 'no external script dependencies');
assert.doesNotMatch(html, /lisanora/i, 'no Lisanora integration');

const uptimeWorkflow = fs.readFileSync('.github/workflows/uptime-smoke.yml', 'utf8');
assert.match(uptimeWorkflow, /name: Report skipped check when SITE_URL is not configured/, 'missing endpoint has an explicit step');
assert.match(uptimeWorkflow, /::warning title=Uptime check not configured::/, 'missing endpoint emits a visible warning annotation');
assert.match(uptimeWorkflow, /Uptime smoke check skipped/, 'skipped endpoint check is recorded in the job summary');
assert.match(uptimeWorkflow, /no HTTP request was made/, 'summary does not imply an endpoint was checked');
assert.match(uptimeWorkflow, /GITHUB_STEP_SUMMARY/, 'workflow writes an explicit job summary');
assert.match(uptimeWorkflow, /name: Check deployed endpoint/, 'configured endpoint check remains present');
assert.match(uptimeWorkflow, /curl --proto '=https' --proto-redir '=https' --fail --silent --show-error --location/, 'endpoint and redirects are restricted to HTTPS');
assert.match(uptimeWorkflow, /grep --quiet --ignore-case 'VerbaSprout'/, 'successful HTTP response must contain the VerbaSprout page marker');
assert.match(uptimeWorkflow, /does not contain the VerbaSprout page marker/, 'unexpected page content fails with a clear error');
assert.match(uptimeWorkflow, /Uptime smoke check passed/, 'successful endpoint check has a distinct summary');
assert.match(uptimeWorkflow, /containing the VerbaSprout page marker/, 'success summary confirms expected page content');

console.log('PASS: Arabic RTL, local persistence, 8 A1 steps, accessible feedback, responsive layout, standalone source, and HTTPS/content-verified uptime reporting');
