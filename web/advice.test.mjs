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
test('every kind of story has full advice', () => {
  for (const topic of ['connectors', 'productivity', 'earning', 'general']) for (const trust of [5, 20, 30]) for (const also of [[], ['B']]) {
    const {steps, swot} = advise(story('News', topic, trust, also));
    assert.ok(steps.length >= 3 && steps.every(s => s.title && s.text));
    assert.ok(Object.values(swot).every(list => list.length >= 1));
  }
});
