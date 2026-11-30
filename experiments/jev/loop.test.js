'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const lp = require('./loop');

test('rulesOf keeps bullets and paragraphs with their first line and skips headings, tables, code and frontmatter', () => {
  const md = ['---', 'paths: x', '---', '# Title', 'A prose rule that wraps', 'onto a second line.', '', '- First bullet rule here', '  continues here.',
    '| a | b |', '\x60\x60\x60', '- not a rule, inside code', '\x60\x60\x60', '1. **Numbered rule** text', '@~/.claude/OTHER.md'].join('\n');
  assert.deepEqual(lp.rulesOf('f.md', md).map(rule => [rule.line, rule.text]), [
    [5, 'A prose rule that wraps onto a second line.'],
    [8, 'First bullet rule here continues here.'],
    [14, '**Numbered rule** text'],
  ]);
});

test('bm25 ranks the rule that shares the rare query term first', () => {
  const scores = lp.bm25('the map is not up', ['commit messages use a file', 'look at the map in a screenshot', 'the the the and the']);
  assert.equal(scores.indexOf(Math.max(...scores)), 1);
});

test('attributed takes the highest Noul at or above the cutoff and abstains below it', () => {
  assert.equal(lp.attributed([0.2, 0.7, 0.6]), 1);
  assert.equal(lp.attributed([0.5, 0.1]), 0);
  assert.equal(lp.attributed([0.2, 0.49]), null);
});

const bigRules = Array.from({ length: 100 }, (_, i) => ({ text: 'rule number ' + i + ' ' + 'x'.repeat(3000) }));

test('attributeRequests stays under the size cap and asks about every rule once, with the rule text in the question', () => {
  const requests = lp.attributeRequests({ assistant: 'a', user: 'u' }, bigRules);
  assert.ok(requests.length > 1);
  for (const request of requests) assert.ok(JSON.stringify(request).length <= lp.MAX_REQUEST_CHARS);
  assert.deepEqual(requests.flatMap(request => Object.keys(request.questions)), bigRules.map((_, i) => 'r' + i));
  assert.ok(requests[1].questions[Object.keys(requests[1].questions)[0]].instructions.includes('rule number'));
});

test('judge merges the answers of every request into one Noul per rule', async () => {
  const client = { systemOne: async request => ({
    answers: Object.fromEntries(Object.keys(request.questions).map(key => [key, { type: 'noul', noul: key === 'r77' ? 0.9 : 0.1 }])),
    usage: { input_tokens: 10, output_tokens: 0 } }) };
  const judged = await lp.judge(client, { assistant: 'a', user: 'u' }, bigRules);
  assert.equal(judged.p.length, 100);
  assert.equal(lp.attributed(judged.p), 77);
  assert.ok(judged.inputTokens >= 20);
});

test('checkGold refuses a gold entry the corpus does not contain', () => {
  const rules = [{ file: '/a.md', line: 1, text: 'Be concise; lead with the outcome.' }];
  lp.checkGold({ items: { x: { acceptable: [['/a.md', 'Be concise']] } } }, rules);
  assert.throws(() => lp.checkGold({ items: { x: { acceptable: [['/a.md', 'Put the result']] } } }, rules), /corpus lacks/);
});

test('repeats counts only habit corrections tied to a rule, and names the action by how the rule loads', () => {
  const rule = (file, text) => ({ file, line: 1, text, p: 0.9 });
  const loaded = rule('/root/.claude/CLAUDE.md', 'Be concise; lead with the outcome.');
  const onDemand = rule('/root/agent-skills/lessons/SKILL.md', 'Asking for a ruling is stalling.');
  const row = (r, extra = {}) => ({ correction: 0.9, habit: 0.8, rule: r, loaded: r.file.endsWith('CLAUDE.md'), ...extra });
  const out = lp.repeats([row(loaded), row(loaded), row(loaded, { habit: 0.2 }), row(onDemand), row(onDemand), row(onDemand, { correction: 0.3 }),
    { correction: 0.9, habit: 0.9, rule: null, loaded: null }]);
  assert.deepEqual(out.map(entry => [entry.rule.text, entry.count, entry.action.startsWith('in context')]),
    [['Be concise; lead with the outcome.', 2, true], ['Asking for a ruling is stalling.', 2, false]]);
});
