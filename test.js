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
console.log('PASS: Arabic RTL, local persistence, 8 A1 steps, accessible feedback, responsive layout, standalone source');


const inlineScript = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(inlineScript, 'learner script exists');

function createLearnerHarness() {
  const makeElement = id => ({
    id,
    textContent: '',
    style: {},
    children: [],
    listeners: Object.create(null),
    attributes: Object.create(null),
    disabled: false,
    hidden: false,
    addEventListener(type, handler) { this.listeners[type] = handler; },
    append(child) { this.children.push(child); },
    replaceChildren(...children) { this.children = children; },
    setAttribute(name, value) { this.attributes[name] = String(value); }
  });
  const ids = ['step-label', 'score-label', 'progress', 'lesson-title', 'question', 'answers', 'feedback', 'next', 'reset', 'saved'];
  const elements = Object.fromEntries(ids.map(id => [id, makeElement(id)]));
  const progressbar = makeElement('progressbar');
  let buttonNumber = 0;
  const document = {
    getElementById(id) { return elements[id]; },
    createElement(tag) { return makeElement(tag + '-' + (++buttonNumber)); },
    querySelector(selector) {
      assert.equal(selector, '[role=progressbar]');
      return progressbar;
    }
  };
  const store = new Map();
  const localStorage = {
    getItem(key) { return store.has(key) ? store.get(key) : null; },
    setItem(key, value) { store.set(key, value); },
    removeItem(key) { store.delete(key); }
  };
  vm.runInNewContext(inlineScript[1], { document, localStorage, Date, console });
  return { elements, progressbar, store };
}

const learner = createLearnerHarness();
assert.equal(learner.elements.progress.style.width, '0%', 'progress starts at zero');
assert.equal(learner.progressbar.attributes['aria-valuenow'], '0', 'initial numeric progress is zero');
assert.equal(learner.progressbar.attributes['aria-valuetext'], 'عدد الأسئلة التي تمت محاولة الإجابة عنها: 0 من 8', 'initial progress clearly describes attempted questions');

learner.elements.answers.children[0].listeners.click();
assert.equal(learner.elements.progress.style.width, '12.5%', 'progress advances immediately after a correct answer');
assert.equal(learner.progressbar.attributes['aria-valuenow'], '1', 'correct answer updates numeric progress');
assert.equal(learner.progressbar.attributes['aria-valuetext'], 'عدد الأسئلة التي تمت محاولة الإجابة عنها: 1 من 8', 'correct answer updates attempted-question text');
assert.equal(learner.elements['score-label'].textContent, 'الإجابات الصحيحة: 1', 'correct answer updates score');
const afterCorrectSave = JSON.parse(learner.store.get('verbasprout-progress'));
assert.equal(afterCorrectSave.step, 0, 'progress save records the current question immediately after a correct answer');
assert.equal(afterCorrectSave.score, 1, 'progress save records the updated score immediately after a correct answer');
assert.equal(afterCorrectSave.completed, false, 'progress save does not mark an unfinished lesson complete');

learner.elements.next.listeners.click();
assert.equal(learner.elements.progress.style.width, '12.5%', 'moving to the next question does not double-count progress');
learner.elements.answers.children[1].listeners.click();
assert.equal(learner.elements.progress.style.width, '25%', 'a wrong answer also counts as an attempted question');
assert.equal(learner.progressbar.attributes['aria-valuenow'], '2', 'wrong answer updates numeric progress');
assert.equal(learner.progressbar.attributes['aria-valuetext'], 'عدد الأسئلة التي تمت محاولة الإجابة عنها: 2 من 8', 'wrong answer updates attempted-question text');
assert.equal(learner.elements['score-label'].textContent, 'الإجابات الصحيحة: 1', 'wrong answer does not increase the correct-answer score');
const afterWrongSave = JSON.parse(learner.store.get('verbasprout-progress'));
assert.equal(afterWrongSave.step, 1, 'progress save records the current question immediately after a wrong answer');
assert.equal(afterWrongSave.score, 1, 'progress save preserves the correct-answer score after a wrong answer');

learner.elements.reset.listeners.click();
assert.equal(learner.elements.progress.style.width, '0%', 'reset clears visual progress');
assert.equal(learner.progressbar.attributes['aria-valuenow'], '0', 'reset clears numeric progress');
assert.equal(learner.progressbar.attributes['aria-valuetext'], 'عدد الأسئلة التي تمت محاولة الإجابة عنها: 0 من 8', 'reset clears attempted-question text');

console.log('PASS: answered-question progress updates immediately for correct and incorrect answers, remains stable on Next, exposes Arabic progress text, and resets cleanly');

const completedLearner = createLearnerHarness();
const correctAnswers = [0, 0, 1, 1, 0, 1, 2, 1];
for (let question = 0; question < correctAnswers.length; question++) {
  completedLearner.elements.answers.children[correctAnswers[question]].listeners.click();
  assert.equal(
    completedLearner.progressbar.attributes['aria-valuenow'],
    String(question + 1),
    'each answered question advances progress exactly once'
  );
  if (question < correctAnswers.length - 1) {
    completedLearner.elements.next.listeners.click();
  }
}
assert.equal(completedLearner.elements.progress.style.width, '100%', 'answering the final question reaches 100%');
assert.equal(completedLearner.progressbar.attributes['aria-valuetext'], 'عدد الأسئلة التي تمت محاولة الإجابة عنها: 8 من 8', 'completed progress is announced as eight attempted questions');
completedLearner.elements.next.listeners.click();
assert.match(completedLearner.elements['lesson-title'].textContent, /أحسنت/, 'Next after the final answer shows completion');
const completedSave = JSON.parse(completedLearner.store.get('verbasprout-progress'));
assert.equal(completedSave.step, 8, 'completed lesson persists the terminal step');
assert.equal(completedSave.score, 8, 'completed lesson persists the correct-answer score');
assert.equal(completedSave.completed, true, 'completed lesson is persisted as complete');

console.log('PASS: full eight-question completion reaches 100%, announces 8/8, and persists completion');
