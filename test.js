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
const weeklyReview = fs.readFileSync('scripts/weekly-review.js', 'utf8');
assert.ok(weeklyReview.includes('- Static test command: \\`npm test\\`'), 'weekly report escapes Markdown code ticks inside its template literal');
console.log('PASS: Arabic RTL, local persistence, 8 A1 steps, accessible feedback, responsive layout, standalone source, weekly report Markdown escaping');

const vm = require('node:vm');
let generatedReport = '';
let generatedPath = '';
vm.runInNewContext(weeklyReview, {
  require(name) {
    assert.equal(name, 'node:fs', 'weekly review only needs the filesystem module');
    return {
      mkdirSync() {},
      writeFileSync(path, content) {
        generatedPath = path;
        generatedReport = content;
      }
    };
  },
  Date,
  console: { log() {} }
});
assert.equal(generatedPath, 'docs/weekly-review-latest.md', 'weekly review writes the expected report');
assert.match(generatedReport, /Static test command: `npm test`/, 'generated Markdown contains literal inline code');
assert.match(generatedReport, /no server sync/i, 'generated report states the local-only persistence limitation');
console.log('PASS: weekly review source escaping and generated Markdown output');

