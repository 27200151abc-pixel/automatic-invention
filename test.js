'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
assert.match(html, /<html lang="ar" dir="rtl">/, 'Arabic RTL document');
assert.match(html, /verbasprout-progress/, 'local progress persistence');
assert.match(html, /const lessons=\[/, 'lesson data exists');
assert.equal((html.match(/\{q:'/g) || []).length, 8, 'eight A1 lesson steps');
assert.match(html, /role="status"/, 'accessible feedback region');
assert.match(html, /@media|auto-fit/, 'responsive layout');
assert.doesNotMatch(html, /<script[^>]+src=/i, 'no external script dependencies');
assert.doesNotMatch(html, /lisanora/i, 'no Lisanora integration');

// Locate the apple item by its content, not its array position, so reordering
// unrelated A1 questions cannot silently weaken or break this regression test.
const lessonMatch = html.match(/const lessons=(\[[\s\S]*?\n\]);/);
assert.ok(lessonMatch, 'embedded lesson data can be extracted');
const lessons = vm.runInNewContext(lessonMatch[1]);
const appleItems = lessons.filter(item => /apple/i.test(item.q));
assert.equal(appleItems.length, 1, 'exactly one A1 item must teach the apple article');
const apple = appleItems[0];
assert.equal(apple.q, 'اختر أداة التنكير: ___ apple', 'the prompt must identify an indefinite article');
assert.deepEqual(Array.from(apple.a), ['a', 'an', 'the'], 'the distractors must be valid English articles');
assert.equal(apple.correct, 1, 'an is the correct article before the vowel sound in apple');
assert.match(apple.why, /نستخدم an قبل صوت حرف علّة/, 'the explanation must match the tested rule');

console.log('PASS: Arabic RTL, local persistence, 8 A1 steps, accessible feedback, responsive layout, standalone source, and article-instruction accuracy');
