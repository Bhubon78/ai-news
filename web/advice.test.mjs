import test from 'node:test';
import assert from 'node:assert/strict';
import {advise} from './advice.js';

const story = (title, topic, trust = 5, also = []) => ({title, summary: '', topic, also, source: 'Site', link: 'https://x.com', parts: [40, trust, 20, 0]});

test('links to the tool named first', () => {
  const {steps, verdict} = advise(story('ChatGPT and Claude get a Gmail connector', 'connectors', 30));
  assert.equal(steps[1].title, 'Find it in ChatGPT');
  assert.equal(verdict[0], 'Worth trying');
});
test('money claims are never recommended', () => {
  assert.equal(advise(story('Earn with Claude, a security expert says', 'earning', 30)).verdict[0], 'Be careful');
});
test('problems get their own steps', () => {
  assert.equal(advise(story('MCP server flaw found', 'connectors', 30)).verdict[0], 'Check first');
});
test('reports are not recommended as tools', () => {
  for (const title of ['Russia lured foreigners using AI tools', 'Anthropic faces criticism over Claude apps', 'Trump signs AI tools bill']) assert.equal(advise(story(title, 'productivity', 20)).verdict[0], 'Good to know', title);
});
test('different subjects get different advice', () => {
  const email = advise(story('Claude gets a Gmail connector', 'connectors')), code = advise(story('Copilot plugin for JetBrains', 'connectors'));
  assert.equal(email.use, 'Email and calendar');
  assert.equal(code.use, 'Coding');
  assert.notDeepEqual(email.steps[3], code.steps[3]);
  assert.notDeepEqual(email.swot.opportunities, code.swot.opportunities);
});
test('every kind of story has full advice', () => {
  for (const topic of ['connectors', 'productivity', 'earning', 'general']) for (const trust of [5, 20, 30]) for (const also of [[], ['B']]) {
    const {steps, swot, overview} = advise(story('News', topic, trust, also));
    assert.ok(overview.who && overview.why && overview.can.length === 3);
    assert.ok(steps.length >= 3 && steps.every(s => s.title && s.text && s.why));
    assert.ok(Object.values(swot).every(list => list.length >= 1));
  }
});
test('every subject has a tile in the app', async () => {
  const {readFile} = await import('node:fs/promises');
  const [rules, app] = await Promise.all(['advice.js', 'app.js'].map(f => readFile(new URL(f, import.meta.url), 'utf8')));
  const names = [...rules.matchAll(/^  \{name: '([^']+)', (?:news: true, )?match: .*who:/gm)].map(m => m[1]);
  assert.equal(names.length, 13);
  for (const name of [...names, 'General AI']) assert.ok(app.includes(`'${name}': ['#`), name);
});
