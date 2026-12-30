import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import bn from './bn.js';
import {t, setLanguage} from './text.js';
import {advise} from './advice.js';
import {PATHS, PROMPT_NAMES, PLAN, PLAN_END, pathFor} from './earn.js';
import WORDS, {wordsIn} from './words.js';
import {APPS, promptFor} from './guide.js';
import {TRACKS, LEVELS, SETUP} from './learn.js';
import {CHECKS, check, improve} from './prompt.js';

const file = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const BANGLA = /[\u0980-\u09ff]/;

test('every sentence on the page has a Bangla version', () => {
  const page = file('index.html').split('<body>')[1];
  const texts = [...page.matchAll(/>([^<>]+)</g), ...page.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)].map(m => m[1].trim()).filter(Boolean);
  const inCode = [...file('app.js').matchAll(/\bt`([^`$]+)`/g)].map(m => JSON.parse(`"${m[1]}"`));
  const guide = [...LEVELS.flatMap(Object.values), ...CHECKS.flatMap(c => [c.name, c.hint]), ...Object.values(SETUP).flat().map(place => place[1]),
    ...TRACKS.flatMap(g => [g.name, g.about, ...g.lessons.flatMap(l => [l.name, l.what, l.why, ...l.steps.flat(), ...l.swot])]), ...APPS.map(a => a.what), ...PROMPT_NAMES, ...PLAN.flat(), ...PLAN_END, ...WORDS.flatMap(([word, , meaning]) => [word, meaning]),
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
    const a = advise(story), {prompt, reason} = promptFor(story, a);
    const shown = [...a.verdict, a.overview.who, a.overview.why, ...a.overview.can, ...a.checks, ...a.steps.flatMap(s => [s.title, s.text, s.why, s.link?.[0] ?? s.title]), ...Object.values(a.swot).flat(), reason];
    assert.deepEqual(shown.filter(text => !BANGLA.test(text)), [], title);
    assert.ok(prompt.includes('simple Bangla'));
  }
  assert.equal(t`${12} days ago`, '\u09e7\u09e8 \u09a6\u09bf\u09a8 \u0986\u0997\u09c7');
  await setLanguage('en');
  assert.equal(t`${12} days ago`, '12 days ago');
});
test('the prompt check finds what is there and adds what is missing', () => {
  const passed = text => check(text).filter(Boolean).length;
  assert.equal(passed('cafe'), 0);
  assert.deepEqual(check('Write 3 captions for my cafe'), [true, true, false, false, false]);
  const good = 'Write 3 captions for my small cafe. Price: \u00a33.50 latte, open 8 to 5. Keep each under 12 words. Do not invent offers.';
  assert.equal(passed(good), 5);
  assert.equal(passed('Amar cafe-r jonno 3 ta caption likho, dam \u00a33 theke \u00a35, choto hobe, notun offer banabe na, dam chara kichu likhbe na'), 5);
  assert.equal(passed('\u0986\u09ae\u09be\u09b0 \u0995\u09cd\u09af\u09be\u09ab\u09c7\u09b0 \u099c\u09a8\u09cd\u09af \u099b\u09cb\u099f \u0995\u09cd\u09af\u09be\u09aa\u09b6\u09a8 \u09b2\u09bf\u0996\u09cb'), 3);
  assert.ok(!improve(good).includes('['), 'nothing is added to a full prompt');
  assert.ok(improve('cafe').includes('My goal: [') && improve('cafe').includes('Check it against my goal'));
  for (const c of CHECKS) assert.ok(c.ok(c.add) || c.name === 'Goal' || c.name === 'Facts' || c.name === 'Who it is for', c.name);
});
test('every lesson is complete', () => {
  for (const lesson of TRACKS.flatMap(g => g.lessons)) assert.ok(lesson.steps.length === 4 && lesson.swot.length === 4 && lesson.prompt, lesson.id);
});
