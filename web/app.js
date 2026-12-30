import {advise as explain} from './advice.js';
import {play} from './sound.js';
import {APPS, buildPrompt, promptFor} from './guide.js';
import {TRACKS, LEVELS, SETUP} from './learn.js';
import {CHECKS, check, improve} from './prompt.js';
import {showDots} from './dots.js';
import {cover} from './covers.js';
import {t, language, setLanguage} from './text.js';
import {PATHS, SOURCE, PROMPT_NAMES, OFFER_PROMPT, PLAN, PLAN_END} from './earn.js';
import {wordsIn} from './words.js';

const $ = id => document.getElementById(id);
// Saved stories, ticked steps and settings stay on this device only.
function stored(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key)) ?? {};
    localStorage.setItem(key, JSON.stringify(value));
  } catch { return {}; }
}
// The language is set before anything else runs, so changing it reloads the page.
await setLanguage(stored('language').code ?? (navigator.language.startsWith('bn') ? 'bn' : 'en'));
const DAY = 864e5, PAGE = 30;
const PARTS = [t`Topic`, t`Source`, t`Freshness`, t`Other reports`], MAX = [40, 30, 20, 10];
const TOPIC = {connectors: t`Plugins and connectors`, earning: t`Earning`, productivity: t`Productivity`, general: t`General AI news`};
const TRUST = {30: t`Official company source`, 20: t`Established publisher`, 5: t`Site not rated, so check it yourself`};
const SWOT = {strengths: t`Strengths`, weaknesses: t`Weaknesses`, opportunities: t`Opportunities`, threats: t`Threats`};
const TITLES = {earn: t`Earn with AI skills`, learn: t`Learn AI for free`, saved: t`Saved`, settings: t`Settings`, about: t`About`};
// Which kinds of story each tab shows. The first tab holds only stories you can act on.
const KINDS = {'': ['connectors', 'productivity'], connectors: ['connectors'], productivity: ['productivity'], general: ['general', 'problem']};
const WORDS = {news: t`AI News`, earn: t`Earn`, search: t`Search`, learn: t`Learn`, saved: t`Saved`, settings: t`Settings`, about: 'Rohanul'}; // the word the dots form
const PAGES = ['earn', 'learn', 'settings', 'about']; // views that are not a list of stories
const EMPTY = {
  news: [t`No story passed the checks on this topic in this period.`, t`Show the last 30 days`, () => { state.days = 30; render(); }],
  earning: [t`No checked news about earning skills in this period. The guides work without news.`, t`Open the Earn guides`, () => go('earn')],
  search: [t`No stories match. Try one word, such as \u201cGmail\u201d.`],
  saved: [t`Nothing saved yet. Open a story and tap Save.`, t`Browse news`, () => go('news')],
};
const LOCALE = {en: 'en-GB', bn: 'bn-BD'}[language];
const PATH_ART = {video: 'Video and images', social: 'Marketing and sales', web: 'Coding', shop: 'Earning'};
const state = {view: 'news', days: 1, topic: '', limit: PAGE};
let news = {stories: []};

// The words written in index.html are translated once, here.
if (language !== 'en') {
  document.documentElement.lang = language;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) { const node = walker.currentNode, text = node.data.trim(); if (text) node.data = node.data.replace(text, () => t(text)); }
  document.querySelectorAll('[aria-label]').forEach(e => e.setAttribute('aria-label', t(e.getAttribute('aria-label'))));
  document.querySelectorAll('[placeholder]').forEach(e => { e.placeholder = t(e.placeholder); });
}

let saved = stored('saved'), ticks = stored('ticks'), introSeen = stored('intro').seen === true, sound = stored('sound').on === true, motion = stored('motion').on !== false;

// Text always goes in as text, never as HTML, because it comes from other sites.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name in node) node[name] = value; else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}
function varied(node, name, value) { node.style.setProperty(name, value); return node; }
const link = ([text, href], className = '') => el('a', {href, className, target: '_blank', rel: 'noopener noreferrer'}, text);
const part = (title, ...children) => el('section', {}, el('h3', {}, title), ...children);
const list = items => el('ul', {}, ...items.map(item => el('li', {}, item)));

function ago(date) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(date)) / 6e4));
  if (minutes < 60) return t`${minutes} min ago`;
  if (minutes < 1440) return t`${Math.floor(minutes / 60)} hr ago`;
  const n = Math.floor(minutes / 1440);
  return n === 1 ? t`Yesterday` : t`${n} days ago`;
}
const meta = (story, {kind, verdict}) => el('p', {className: 'meta'}, el('b', {className: kind === 'general' ? 'plain' : ''}, verdict[0]), el('span', {}, story.source), el('span', {}, ago(story.date)));
const art = (story, {kind, use}) => cover(kind === 'earning' ? 'Earning' : use, story.link);

// Each story is explained once, because the rules run over every story in the list.
const explained = new WeakMap();
function advise(story) {
  if (!explained.has(story)) explained.set(story, explain(story));
  return explained.get(story);
}

function row(story, lead) {
  const advice = advise(story), {model, prompt} = promptFor(story, advice);
  return el('article', {className: lead ? 'story lead' : 'story'},
    el('button', {className: 'open', onclick: () => open(story)}, art(story, advice),
      el('div', {}, el('h2', {}, story.title), ...(lead ? [el('p', {className: 'intro'}, story.summary || t`For: ${advice.overview.who}`)] : []), meta(story, advice))),
    copyButton(prompt, t`Copy prompt`, {className: 'quick', 'aria-label': t`Copy prompt for: ${story.title}`}), el('small', {className: 'for'}, t(model.name)));
}

function matches() {
  if (state.view === 'saved') return Object.values(saved).reverse();
  if (state.view === 'search') {
    const words = $('query').value.toLowerCase().split(/\s+/).filter(Boolean);
    return news.stories.filter(s => { if (!advise(s).verified) return false; const text = `${s.title} ${s.summary} ${s.source}`.toLowerCase(); return words.every(w => text.includes(w)); });
  }
  const cutoff = Date.now() - state.days * DAY;
  return news.stories.filter(s => {
    const {kind, verified, path} = advise(s);
    return verified && (state.topic === 'earning' ? kind === 'earning' || path : KINDS[state.topic].includes(kind)) && new Date(s.date) > cutoff;
  });
}
function press(selector, key, value) {
  document.querySelectorAll(selector).forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === String(value)));
}
function copyButton(text, label, props = {}, box) {
  const button = el('button', {className: 'copy', ...props, onclick: async () => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = t`Copied. Paste it in your AI app`;
    } catch {
      if (box) getSelection().selectAllChildren(box);
      button.textContent = box ? t`Selected. Now tap Copy.` : t`Open the story to copy`;
    }
    setTimeout(() => { button.textContent = label; }, 2500);
  }}, label);
  button.setAttribute('aria-live', 'polite');
  return button;
}
// A prompt or command in a box with a Copy button.
function copyBox(text, label = t`Copy prompt`) {
  const box = el('pre', {}, text);
  return el('div', {className: 'prompt'}, box, copyButton(text, label, {}, box));
}
function render() {
  press('[data-view]', 'view', state.view);
  press('[data-days]', 'days', state.days);
  press('[data-topic]', 'topic', state.topic);
  const page = PAGES.includes(state.view);
  $('period').hidden = $('topics').hidden = state.view !== 'news';
  $('searchbox').hidden = state.view !== 'search';
  PAGES.forEach(id => { $(id).hidden = id !== state.view; });
  $('list').hidden = $('status').hidden = page;
  $('title').hidden = !($('title').textContent = TITLES[state.view] ?? '');
  $('intro').hidden = state.view !== 'news' || introSeen;
  showDots(motion ? WORDS[state.view] : '');
  if (page) return;
  const found = matches(), shown = found.slice(0, state.limit);
  $('count').textContent = found.length ? found.length === 1 ? t`1 story` : t`${found.length} stories` : '';
  $('list').replaceChildren(...shown.map((s, i) => row(s, i === 0 && state.view === 'news')));
  if (found.length > shown.length) $('list').append(el('button', {className: 'more', onclick: () => { state.limit += PAGE; render(); }}, t`Show more stories`));
  if (state.view === 'news' && found.length && !state.topic && state.days < 30 && found.length <= shown.length) {
    const next = state.days === 1 ? 7 : 30;
    $('list').append(el('button', {className: 'more', onclick: () => { Object.assign(state, {days: next, limit: PAGE}); render(); scrollTo(0, 0); }}, next === 7 ? t`See the whole week` : t`See the whole month`));
  }
  if (!found.length && (news.updated || state.view === 'saved')) {
    const [text, action, onclick] = state.view === 'news' && state.topic === 'earning' ? EMPTY.earning : EMPTY[state.view];
    $('list').append(el('div', {className: 'empty'}, text, ...(action && !(state.view === 'news' && state.topic !== 'earning' && state.days === 30) ? [el('button', {onclick}, action)] : [])));
  }
}
function go(view) {
  if (location.hash) history.replaceState(null, '', location.pathname);
  Object.assign(state, {view, limit: PAGE});
  render();
  scrollTo(0, 0);
  if (view === 'search') $('query').focus();
}

// Any AI app works, so the three with a free plan are offered side by side.
const aiLinks = () => el('p', {className: 'links'}, ...[['Claude', 'https://claude.ai/new'], ['ChatGPT', 'https://chatgpt.com'], ['Gemini', 'https://gemini.google.com']].map(ai => link(ai, 'inline')));
const setupList = kind => el('dl', {}, ...SETUP[kind].map(([name, where, guide]) => el('div', {className: 'place'}, el('dt', {}, name), el('dd', {}, t(where) + ' ', link([t`Official guide`, guide], 'inline')))));
const swotGrid = swot => el('div', {className: 'swot'}, ...Object.entries(SWOT).map(([key, name]) => part(name, ...swot[key].map(line => el('p', {}, line)))));
function promptPanel(story, advice) {
  const {model, reason, app, command, prompt} = promptFor(story, advice);
  return el('div', {className: 'overview'},
    part(t`Paste this in your AI app`, el('p', {}, el('b', {}, t`Use: ${t(model.name)}.`), ' ' + reason), copyBox(prompt), aiLinks()),
    ...(app ? [part(t`Connect first: ${app.name}`, el('p', {}, t`You do this once, in the AI app you use.`), setupList('apps'))] : []),
    ...(command ? [part(t`Connect command from the article`, el('p', {}, t`For Claude Code. The app found it on the publisher\u2019s page and has not tested it, so let the prompt check it first.`), copyBox(command, t`Copy command`))] : []),
    part(t`Why this story is here`, list(advice.checks)),
    link([t`Report a problem with this story`, 'https://github.com/Bhubon78/ai-news/issues/new?title=' + encodeURIComponent('Problem: ' + story.title) + '&body=' + encodeURIComponent(story.link + '\n\nWhat is wrong?\n')], 'inline'));
}
function stepsPanel(story, steps) {
  const done = new Set(ticks[story.link]);
  const label = el('span'), bar = el('i');
  const update = () => { label.textContent = t`${done.size} of ${steps.length} done`; varied(bar, '--done', done.size / steps.length); };
  update();
  return el('div', {}, el('div', {className: 'progress'}, bar, label), el('ol', {}, ...steps.map((step, i) => {
    const box = el('input', {type: 'checkbox', checked: done.has(i), 'aria-label': t`Step ${i + 1} done: ${step.title}`, onchange: () => {
      box.checked ? done.add(i) : done.delete(i);
      if (done.size) ticks[story.link] = [...done]; else delete ticks[story.link];
      stored('ticks', ticks);
      update();
    }});
    return el('li', {className: 'step'}, el('span', {className: 'number', 'aria-hidden': 'true'}, t`${i + 1}`), el('div', {}, el('h3', {}, step.title), el('p', {}, step.text), ...(step.why ? [el('small', {}, step.why)] : []), ...(step.link ? [link(step.link)] : [])), el('label', {}, box));
  })));
}
// The panel that slides in, used for a story and for an Earn guide.
function openSheet(head, panels) {
  const names = Object.keys(panels);
  const panel = el('div', {id: 'panel', className: 'panel', role: 'tabpanel'});
  const tabs = el('div', {className: 'tabs', role: 'tablist'});
  const show = name => {
    panel.replaceChildren(panels[name]());
    panel.setAttribute('aria-label', name);
    panel.getAnimations().forEach(a => { a.cancel(); a.play(); });
    for (const tab of tabs.children) { const on = tab.textContent === name; tab.setAttribute('aria-selected', on); tab.tabIndex = on ? 0 : -1; }
  };
  tabs.append(...names.map(name => el('button', {role: 'tab', 'aria-controls': 'panel', onclick: () => show(name)}, name)));
  tabs.onkeydown = e => {
    const move = {ArrowRight: 1, ArrowLeft: -1}[e.key];
    if (!move) return;
    const next = tabs.children[(names.indexOf(document.activeElement.textContent) + move + names.length) % names.length];
    next.focus(); next.click();
  };
  $('detail').replaceChildren(...head, tabs, panel);
  show(names[0]);
  history.pushState({sheet: true}, '');
  $('sheet').showModal();
  $('sheet').scrollTop = 0;
}
// "In simple words": what the subject is good for, and the meaning of any hard word in the story.
function simply(story, {kind, overview}) {
  const usable = kind === 'connectors' || kind === 'productivity', words = wordsIn(`${story.title} ${story.summary}`);
  return el('section', {className: 'simple'}, el('h3', {}, t`In simple words`), el('p', {}, overview.why, ...(usable ? [' ' + t`Example: ${overview.can[0].toLowerCase()}.`] : [])),
    ...(words.length ? [el('dl', {}, ...words.map(([word, , meaning]) => el('div', {}, el('dt', {}, t(word)), el('dd', {}, t(meaning)))))] : []));
}
function openLesson(lesson) {
  $('save').hidden = true;
  const swot = Object.fromEntries(Object.keys(SWOT).map((key, i) => [key, [t(lesson.swot[i])]]));
  openSheet([cover(lesson.art, lesson.id), el('h2', {id: 'headline'}, t(lesson.name)), el('p', {className: 'reason'}, t(lesson.what)), el('p', {className: 'reason'}, el('b', {}, t`Why it helps:`), ' ' + t(lesson.why))], {
    [t`Steps`]: () => stepsPanel({link: 'learn:' + lesson.id}, lesson.steps.map(([title, text]) => ({title: t(title), text: t(text)}))),
    ...(lesson.setup && {[t`Set-up`]: () => el('div', {className: 'overview'}, el('p', {className: 'note'}, t`Menus change. If a name is different, open the official guide.`), setupList(lesson.setup))}),
    ...(lesson.models && {[t`Models`]: () => el('div', {}, el('div', {className: 'grid'}, ...LEVELS.map(m => el('section', {}, el('h3', {}, t(m.name)), el('p', {}, t(m.use)), el('small', {}, t(m.example))))), el('p', {className: 'note'}, t`Each app uses its own names. Look for words such as Fast, Auto, Thinking or Pro in the model menu.`))}),
    [t`Prompt`]: () => el('div', {className: 'overview'}, part(t`Practice prompt`, copyBox(buildPrompt(lesson.prompt, '')), aiLinks())),
    [t`SWOT`]: () => swotGrid(swot),
  });
  $('sheet').addEventListener('close', showTrack, {once: true});
}
function openPath(path) {
  const plan = PLAN.map(([title, day], i) => ({title: `${t(day)}: ${t(title)}`, text: t(path.plan[i] ?? PLAN_END[i - 3])}));
  $('save').hidden = true;
  openSheet([cover(PATH_ART[path.id], path.id), el('h2', {id: 'headline'}, t(path.name)), el('p', {className: 'reason'}, t(path.offer) + t`.`)], {
    [t`7-day plan`]: () => stepsPanel({link: 'earn:' + path.id}, plan),
    [t`Prompts`]: () => el('div', {className: 'overview'}, part(t`New to AI?`, el('p', {}, t`Open one free AI app, start a new chat and paste one prompt at a time.`), aiLinks()), ...[...path.prompts, OFFER_PROMPT].map((goal, i) => part(`${t`${i + 1}`}. ${t(PROMPT_NAMES[i])}`, copyBox(buildPrompt(goal, ''))))),
    [t`Money and risk`]: () => el('div', {className: 'overview'}, part(t`Who pays?`, el('p', {}, t(path.buyers) + t`.`)),
      part(t`Is there demand?`, el('p', {}, t(path.demand) + ' ' + t`This covers paid work for US clients on one site. It does not show what you will earn.`), link([t`See the source`, SOURCE], 'inline')),
      part(t`What does it cost?`, el('p', {}, t(path.cost))), part(t`What can go wrong?`, el('p', {}, t(path.risk))),
      part(t`Your real pay`, el('p', {}, t`Money received, minus costs, divided by all your hours. Count the time you spend finding clients too.`)),
      part(t`Before you take money`, list([t`No income is guaranteed. Many beginners earn nothing at first.`, t`Check the tax and work rules that apply to you.`, t`Be honest about using AI if a client asks or a site requires it.`, t`Never put a client\u2019s private data in an AI app without permission.`, t`Never pay someone to give you a job.`]))),
  });
}
function open(story) {
  const advice = advise(story), {verdict, overview, steps, swot} = advice;
  const {date, source} = story;
  const details = [TOPIC[story.topic], TRUST[story.parts[1]], new Date(date).toLocaleString(LOCALE, {dateStyle: 'medium', timeStyle: 'short'}),
    story.also.length ? t`Similar story at ${story.also.join(', ')}` : t`No similar story found`];
  const note = t`Written from set rules using the headline, summary and source. The app has not read the full story.`;
  const panels = {
    [t`Prompt`]: () => promptPanel(story, advice),
    [t`Overview`]: () => el('div', {className: 'overview'}, part(t`Who is it for?`, el('p', {}, overview.who + t`.`)), part(t`Why would you need it?`, el('p', {}, overview.why)), part(t`What can you do with it?`, list(overview.can)), el('p', {className: 'note'}, note)),
    [t`Steps`]: () => stepsPanel(story, steps),
    [t`SWOT`]: () => el('div', {}, swotGrid(swot), el('p', {className: 'note'}, note)),
    [t`Score`]: () => el('div', {className: 'score'}, el('p', {className: 'total'}, el('b', {}, t`${story.score}`), ' ', t`out of 100`),
      el('dl', {}, ...PARTS.map((name, i) => el('div', {}, el('dt', {}, name), el('dd', {className: 'points'}, t`${story.parts[i]} of ${MAX[i]}`), el('dd', {}, details[i]), varied(el('i'), '--done', story.parts[i] / MAX[i])))),
      el('p', {className: 'note'}, t`A high score does not prove a story is true.`)),
  };
  $('save').hidden = false;
  openSheet([art(story, advice), el('h2', {id: 'headline'}, story.title), meta(story, advice), ...(story.summary ? [el('p', {className: 'intro'}, story.summary)] : []),
    el('p', {className: 'reason'}, el('b', {}, verdict[0] + t`.` + ' '), verdict[1]), simply(story, advice), ...(advice.path ? [el('button', {className: 'path', onclick: () => { $('sheet').onclose = () => { $('sheet').onclose = null; openPath(advice.path); }; history.back(); }}, el('b', {}, t`Skill to earn with: ${t(advice.path.name)}`), ' ', t`Open the guide`)] : []), link([t`Read at ${source}`, story.link], 'button')], panels);
  const mark = () => { const on = story.link in saved; $('save').setAttribute('aria-pressed', on); $('save').textContent = on ? t`Saved` : t`Save`; };
  $('save').onclick = () => {
    if (story.link in saved) delete saved[story.link]; else saved[story.link] = story;
    stored('saved', saved);
    mark();
    if (state.view === 'saved') render();
  };
  mark();
}
// Closing always goes through history, so the iPhone back swipe closes the story too.
$('close').onclick = () => history.back();
$('sheet').oncancel = e => { e.preventDefault(); history.back(); };
$('sheet').onclick = e => { if (e.target === $('sheet')) history.back(); };
addEventListener('popstate', () => $('sheet').close());
if (history.state?.sheet) history.replaceState(null, '');

async function load() {
  $('refresh').disabled = true;
  try {
    const response = await fetch('news.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error(response.status);
    const latest = await response.json(), changed = latest.updated !== news.updated;
    news = latest;
    $('updated').textContent = t`Updated ${ago(news.updated).toLowerCase()}`;
    if (changed) render();
  } catch {
    $('updated').textContent = t`Could not refresh`;
    if (!news.updated) $('list').replaceChildren(el('div', {className: 'empty'}, t`Stories did not load. Check your internet connection.`, el('button', {onclick: load}, t`Try again`)));
  }
  $('refresh').disabled = false;
}
$('refresh').onclick = load;
function showSwitches() {
  $('sound').setAttribute('aria-checked', sound);
  $('motion').setAttribute('aria-checked', motion);
  render();
}
$('sound').onclick = () => {
  sound = !sound;
  stored('sound', {on: sound});
  showSwitches();
  if (sound) play('welcome');
};
$('motion').onclick = () => {
  motion = !motion;
  stored('motion', {on: motion});
  showSwitches();
};
showSwitches();
$('to-earn').onclick = () => go('earn');
const leaveIntro = view => { introSeen = true; stored('intro', {seen: true}); go(view); };
$('start').onclick = () => leaveIntro('learn');
$('share').onclick = async () => {
  const url = 'https://bhubon78.github.io/ai-news/';
  try {
    if (navigator.share) await navigator.share({title: 'Own News', text: t`Learn AI from zero, for free, and use it to earn. Lessons, prompts and checked news.`, url});
    else { await navigator.clipboard.writeText(url); $('share').textContent = t`Link copied`; }
  } catch {} // the person closed the share sheet
};
$('skip').onclick = () => leaveIntro('news');
document.querySelectorAll('[data-language]').forEach(b => {
  b.setAttribute('aria-pressed', b.dataset.language === language);
  b.onclick = () => { stored('language', {code: b.dataset.language}); location.reload(); };
});
// Links such as #privacy open the About page at that part.
function followHash() {
  const target = ['#about', '#terms', '#privacy', '#contact'].includes(location.hash) && location.hash.slice(1);
  if (!target) return;
  Object.assign(state, {view: 'about'});
  render();
  if (target === 'about') scrollTo(0, 0); else $(target).scrollIntoView();
}
addEventListener('hashchange', followHash);

function showCheck() {
  const text = $('goal').value, passed = check(text), score = passed.filter(Boolean).length;
  $('checks').replaceChildren(...CHECKS.map((c, i) => el('li', {className: passed[i] ? 'good' : ''}, el('b', {}, t(c.name)), ' ', passed[i] ? t`Good` : t(c.hint))));
  $('result').textContent = !text.trim() ? '' : score === 5 ? t`All 5 points are there. Test it, then check the answer.` : t`${score} of 5 points found. The rest is added below for you to fill in.`;
  $('better').replaceChildren(...(text.trim() ? [copyBox(improve(text), t`Copy the better prompt`)] : []));
}
$('goal').oninput = showCheck;
showCheck();
let track = TRACKS.find(g => g.id === stored('track').id) ?? TRACKS[0];
function showTrack() {
  press('[data-track]', 'track', track.id);
  $('about-track').textContent = t(track.about);
  $('lessons').replaceChildren(...track.lessons.map((lesson, i) => {
    const count = ticks['learn:' + lesson.id]?.length ?? 0;
    return el('li', {}, el('button', {onclick: () => openLesson(lesson)}, el('span', {className: 'number', 'aria-hidden': 'true'}, t`${i + 1}`), el('span', {}, el('b', {}, t(lesson.name)), t(lesson.why)), el('small', {}, count === lesson.steps.length ? t`Done` : count ? t`${count} of ${lesson.steps.length} done` : t`Start`)));
  }));
}
$('tracks').append(...TRACKS.map(g => el('button', {'data-track': g.id, onclick: () => { track = g; stored('track', {id: g.id}); showTrack(); }}, t(g.name))));
showTrack();
$('paths').append(...['video', 'social', 'web', 'shop'].map(id => PATHS.find(p => p.id === id)).map(path => el('button', {onclick: () => openPath(path)}, cover(PATH_ART[path.id], path.id), el('h2', {}, t(path.name)), el('p', {}, t(path.offer) + t`.`), el('small', {}, t(path.demand)))));
$('apps').append(...APPS.map(app => el('details', {}, el('summary', {}, el('b', {}, app.name), t(app.what)), copyBox(app.prompt))));
$('command').append(copyBox('claude mcp add --transport http NAME https://example.com/mcp', t`Copy command`));
$('date').textContent = new Date().toLocaleDateString(LOCALE, {weekday: 'short', day: 'numeric', month: 'short'});
// Each sound comes from the side of the screen that was touched.
document.addEventListener('click', e => {
  const target = e.target.closest('button, input[type=checkbox]');
  if (!sound || !target || target.id === 'sound') return;
  const box = target.getBoundingClientRect(), x = (box.left + box.width / 2) / innerWidth * 2 - 1;
  play(target.matches('.open') ? 'open' : target.checked ? 'done' : 'tap', x);
}, true);
$('query').oninput = () => { state.limit = PAGE; render(); };
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => go(b.dataset.view));
document.querySelectorAll('[data-days]').forEach(b => b.onclick = () => { Object.assign(state, {days: +b.dataset.days, limit: PAGE}); render(); });
document.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => { Object.assign(state, {topic: b.dataset.topic, limit: PAGE}); render(); });
// A Home Screen app stays open for days, so refresh when it comes back into view.
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
navigator.serviceWorker?.register('sw.js');
render();
followHash();
load();
