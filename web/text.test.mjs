import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import bn from './bn.js';
import {t, setLanguage} from './text.js';
import {advise} from './advice.js';
import {PATHS, PROMPT_NAMES, PLAN, PLAN_END, pathFor} from './earn.js';
import WORDS, {wordsIn} from './words.js';
import {MODELS, APPS, claudeFor} from './claude.js';

const file = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const BANGLA = /[\u0980-\u09ff]/;

test('every sentence on the page has a Bangla version', () => {
  const page = file('index.html').split('<body>')[1];
  const texts = [...page.matchAll(/>([^<>]+)</g), ...page.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)].map(m => m[1].trim()).filter(Boolean);
  const inCode = [...file('app.js').matchAll(/\bt`([^`$]+)`/g)].map(m => JSON.parse(`"${m[1]}"`));
  const guide = [...MODELS.flatMap(m => [m.use, m.example]), ...APPS.map(a => a.what), ...PROMPT_NAMES, ...PLAN.flat(), ...PLAN_END, ...WORDS.flatMap(([word, , meaning]) => [word, meaning]),
    ...PATHS.flatMap(p => [p.name, p.offer, p.buyers, p.demand, p.cost, p.risk, ...p.plan])];
  const same = ['Own News', 'EN', '\u09ac\u09be\u0982\u09b2\u09be', 'Claude', 'SWOT', '...'];
  assert.deepEqual([...texts, ...inCode, ...guide].filter(text => !(text in bn) && !same.includes(text)), []);
});
test('stories lead to the right guide and explain hard words', () => {
  const id = title => pathFor(title)?.id;
  assert.deepEqual(['ChatGPT adds Shopify checkout', 'Gemini can edit videos', 'New Instagram caption tool', 'Codex brings live app previews', 'Try the new Google Finance app', 'Claude lets you dictate text'].map(id), ['shop', 'video', 'social', 'web', undefined, undefined]);
  assert.deepEqual(wordsIn('An MCP connector in beta').map(([word]) => word), ['MCP', 'Connector', 'Beta or preview']);
  for (const path of PATHS) assert.equal(path.prompts.length + 1, PROMPT_NAMES.length);
});
test('no guide promises an income', () => {
  for (const path of PATHS) assert.doesNotMatch(JSON.stringify([path, bn[path.offer], bn[path.demand]]), /guarantee|get rich|easy money|passive income|you will earn|[$\u00a3\u20ac]\s?\d/i);
});
test('a translation keeps the same blanks as the English', () => {
  const blanks = text => (text.match(/\{\d\}/g) ?? []).sort().join();
  for (const [english, bangla] of Object.entries(bn)) assert.equal(blanks(bangla), blanks(english), english);
});
test('all advice is translated, and the prompt asks for a Bangla answer', async () => {
  await setLanguage('bn');
  const titles = ['Phone calls', 'Gmail', 'Notion tasks', 'Canva video', 'Marketing', 'Invoices', 'Courses', 'Security', 'GitHub', 'Data search', 'Startup funding', 'Opus model', 'Zapier workflow', 'Something else', 'Claude flaw', 'New ChatGPT Gmail beta free', 'Gemini plugin'];
  for (const title of titles) for (const topic of ['connectors', 'productivity', 'earning', 'general']) for (const trust of [5, 20, 30]) for (const us_only of [false, true]) {
    const story = {title, summary: '', topic, also: trust === 5 ? [] : ['B'], source: 'Site', link: 'https://x.com', parts: [40, trust, 20, 0], page: {opened: true, us_only}};
    const a = advise(story), {prompt, reason} = claudeFor(story, a);
    const shown = [...a.verdict, a.overview.who, a.overview.why, ...a.overview.can, ...a.checks, ...a.steps.flatMap(s => [s.title, s.text, s.why, s.link?.[0] ?? s.title]), ...Object.values(a.swot).flat(), reason];
    assert.deepEqual(shown.filter(text => !BANGLA.test(text)), [], title);
    assert.ok(prompt.includes('simple Bangla'));
  }
  assert.equal(t`${12} days ago`, '\u09e7\u09e8 \u09a6\u09bf\u09a8 \u0986\u0997\u09c7');
  await setLanguage('en');
  assert.equal(t`${12} days ago`, '12 days ago');
});
