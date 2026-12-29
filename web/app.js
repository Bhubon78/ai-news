import {advise as explain} from './advice.js';
import {play} from './sound.js';
import {MODELS, APPS, buildPrompt, claudeFor} from './claude.js';
import {showDots} from './dots.js';

const $ = id => document.getElementById(id);
const DAY = 864e5, PAGE = 30;
const PARTS = ['Topic', 'Source', 'Freshness', 'Other reports'], MAX = [40, 30, 20, 10];
const TOPIC = {connectors: 'Plugins and connectors', earning: 'Earning', productivity: 'Productivity', general: 'General AI news'};
const TRUST = {30: 'Official company source', 20: 'Established publisher', 5: 'Site not rated, so check it yourself'};
const SWOT = ['strengths', 'weaknesses', 'opportunities', 'threats'];
const TITLES = {claude: 'Use it with Claude', saved: 'Saved', settings: 'Settings'};
// Which kinds of story each tab shows. The first tab holds only stories you can act on.
const KINDS = {'': ['connectors', 'productivity'], connectors: ['connectors'], productivity: ['productivity'], earning: ['earning'], general: ['general', 'problem']};
const PAGES = ['claude', 'settings']; // views that are not a list of stories
const EMPTY = {
  news: ['No story passed the checks on this topic in this period.', 'Show the last 30 days', () => { state.days = 30; render(); }],
  search: ['No stories match. Try one word, such as \u201cGmail\u201d.'],
  saved: ['Nothing saved yet. Open a story and tap the bookmark.', 'Browse news', () => go('news')],
};
const state = {view: 'news', days: 1, topic: '', limit: PAGE};
let news = {stories: []};

// Saved stories and ticked steps stay on this device only.
function stored(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key)) ?? {};
    localStorage.setItem(key, JSON.stringify(value));
  } catch { return {}; }
}
let saved = stored('saved'), ticks = stored('ticks'), sound = stored('sound').on === true, motion = stored('motion').on !== false;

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
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  const n = Math.floor(minutes / 1440);
  return n === 1 ? 'Yesterday' : `${n} days ago`;
}
const meta = (story, verdict) => el('p', {className: 'meta'}, el('b', {className: verdict === 'Good to know' ? 'plain' : ''}, verdict), el('span', {}, story.source), el('span', {}, ago(story.date).replace(' ago', '')));
// Publishers sometimes remove or block a photo. The story then shows as text only.
const photo = story => story.image?.startsWith('https://') ? [el('img', {src: story.image, alt: '', loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer', onerror: e => e.target.remove()})] : [];

// Each story is explained once, because the rules run over every story in the list.
const explained = new WeakMap();
function advise(story) {
  if (!explained.has(story)) explained.set(story, explain(story));
  return explained.get(story);
}

function row(story, lead) {
  const advice = advise(story), {verdict, overview} = advice, {model, prompt} = claudeFor(story, advice);
  return el('article', {className: lead ? 'story lead' : 'story'},
    el('button', {className: 'open', onclick: () => open(story)}, ...photo(story),
      el('div', {}, el('h2', {}, story.title), ...(lead ? [el('p', {className: 'intro'}, story.summary || 'For: ' + overview.who)] : []), meta(story, verdict[0]))),
    copyButton(prompt, 'Copy prompt', {className: 'quick', 'aria-label': `Copy prompt for: ${story.title}`}), el('small', {className: 'for'}, model.name));
}

function matches() {
  if (state.view === 'saved') return Object.values(saved).reverse();
  if (state.view === 'search') {
    const words = $('query').value.toLowerCase().split(/\s+/).filter(Boolean);
    return news.stories.filter(s => { if (!advise(s).verified) return false; const text = `${s.title} ${s.summary} ${s.source}`.toLowerCase(); return words.every(w => text.includes(w)); });
  }
  const cutoff = Date.now() - state.days * DAY;
  return news.stories.filter(s => {
    const {kind, verified} = advise(s);
    return verified && KINDS[state.topic].includes(kind) && new Date(s.date) > cutoff;
  });
}
function press(selector, key, value) {
  document.querySelectorAll(selector).forEach(b => b.setAttribute('aria-pressed', b.dataset[key] === String(value)));
}
// On a phone two photo stories sit side by side, so each one waits for a partner. Stories without a photo take a full row.
function arrange(stories) {
  const [first, ...rest] = stories, placed = first ? [first] : [];
  if (state.view !== 'news') return stories;
  let waiting;
  for (const story of rest) {
    if (!story.image) placed.push(story);
    else if (waiting) { placed.push(waiting, story); waiting = undefined; }
    else waiting = story;
  }
  return waiting ? [...placed, waiting] : placed;
}
function copyButton(text, label, props = {}, box) {
  const button = el('button', {className: 'copy', ...props, onclick: async () => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied. Paste it in Claude';
    } catch {
      if (box) getSelection().selectAllChildren(box);
      button.textContent = box ? 'Selected. Now tap Copy.' : 'Open the story to copy';
    }
    setTimeout(() => { button.textContent = label; }, 2500);
  }}, label);
  button.setAttribute('aria-live', 'polite');
  return button;
}
// A prompt or command in a box with a Copy button.
function copyBox(text, label = 'Copy prompt') {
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
  if (page) return;
  const found = matches(), shown = found.slice(0, state.limit);
  $('count').textContent = found.length ? `${found.length} ${found.length === 1 ? 'story' : 'stories'}` : '';
  $('list').replaceChildren(...arrange(shown).map((s, i) => row(s, i === 0 && state.view === 'news')));
  if (found.length > shown.length) $('list').append(el('button', {className: 'more', onclick: () => { state.limit += PAGE; render(); }}, 'Show more stories'));
  if (state.view === 'news' && found.length && !state.topic && state.days < 30 && found.length <= shown.length) {
    const next = state.days === 1 ? 7 : 30;
    $('list').append(el('button', {className: 'more', onclick: () => { Object.assign(state, {days: next, limit: PAGE}); render(); scrollTo(0, 0); }}, next === 7 ? 'See the whole week' : 'See the whole month'));
  }
  if (!found.length && (news.updated || state.view === 'saved')) {
    const [text, action, onclick] = EMPTY[state.view];
    $('list').append(el('div', {className: 'empty'}, text, ...(action && !(state.view === 'news' && state.days === 30) ? [el('button', {onclick}, action)] : [])));
  }
}
function go(view) {
  Object.assign(state, {view, limit: PAGE});
  render();
  scrollTo(0, 0);
  if (view === 'search') $('query').focus();
}

function promptPanel(story, advice) {
  const {model, reason, app, command, prompt} = claudeFor(story, advice);
  return el('div', {className: 'overview'},
    part('Paste this in Claude', el('p', {}, 'Use ', el('b', {}, model.name), '. ' + reason), copyBox(prompt), link(['Open Claude', 'https://claude.ai/new'], 'inline')),
    ...(app ? [part('Connect first: ' + app.name, el('p', {}, `In Claude, open Customize, then Connectors. Find ${app.name} and tap Connect. You do this once.`), link(['Open Claude connectors', 'https://claude.ai/customize/connectors'], 'inline'))] : []),
    ...(command ? [part('Connect command from the article', el('p', {}, 'For Claude Code. The app found it on the publisher\u2019s page and has not tested it, so let the prompt check it first.'), copyBox(command, 'Copy command'))] : []),
    part('Why this story is here', list(advice.checks)));
}
function stepsPanel(story, steps) {
  const done = new Set(ticks[story.link]);
  const label = el('span'), bar = el('i');
  const update = () => { label.textContent = `${done.size} of ${steps.length} done`; varied(bar, '--done', done.size / steps.length); };
  update();
  return el('div', {}, el('div', {className: 'progress'}, bar, label), el('ol', {}, ...steps.map((step, i) => {
    const box = el('input', {type: 'checkbox', checked: done.has(i), 'aria-label': `Step ${i + 1} done: ${step.title}`, onchange: () => {
      box.checked ? done.add(i) : done.delete(i);
      if (done.size) ticks[story.link] = [...done]; else delete ticks[story.link];
      stored('ticks', ticks);
      update();
    }});
    return el('li', {className: 'step'}, el('span', {className: 'number', 'aria-hidden': 'true'}, String(i + 1)), el('div', {}, el('h3', {}, step.title), el('p', {}, step.text), el('small', {}, step.why), ...(step.link ? [link(step.link)] : [])), el('label', {}, box));
  })));
}
function open(story) {
  const advice = advise(story), {verdict, overview, steps, swot} = advice;
  const details = [TOPIC[story.topic], TRUST[story.parts[1]], new Date(story.date).toLocaleString('en-GB', {dateStyle: 'medium', timeStyle: 'short'}),
    story.also.length ? 'Similar story at ' + story.also.join(', ') : 'No similar story found'];
  const note = 'Written from set rules using the headline, summary and source. The app has not read the full story.';
  const panels = {
    Prompt: () => promptPanel(story, advice),
    Overview: () => el('div', {className: 'overview'}, part('Who is it for?', el('p', {}, overview.who + '.')), part('Why would you need it?', el('p', {}, overview.why)), part('What can you do with it?', list(overview.can)), el('p', {className: 'note'}, note)),
    Steps: () => stepsPanel(story, steps),
    SWOT: () => el('div', {}, el('div', {className: 'swot'}, ...SWOT.map(key => part(key[0].toUpperCase() + key.slice(1), ...swot[key].map(line => el('p', {}, line))))), el('p', {className: 'note'}, note)),
    Score: () => el('div', {className: 'score'}, el('p', {className: 'total'}, el('b', {}, String(story.score)), ' out of 100'),
      el('dl', {}, ...PARTS.map((name, i) => el('div', {}, el('dt', {}, name), el('dd', {className: 'points'}, `${story.parts[i]} of ${MAX[i]}`), el('dd', {}, details[i]), varied(el('i'), '--done', story.parts[i] / MAX[i])))),
      el('p', {className: 'note'}, 'A high score does not prove a story is true.')),
  };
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
  $('detail').replaceChildren(...photo(story), el('h2', {id: 'headline'}, story.title), meta(story, verdict[0]), ...(story.summary ? [el('p', {className: 'intro'}, story.summary)] : []),
    el('p', {className: 'reason'}, el('b', {}, verdict[0] + '. '), verdict[1]), link([`Read at ${story.source}`, story.link], 'button'), tabs, panel);
  show('Prompt');
  const mark = () => { const on = story.link in saved; $('save').setAttribute('aria-pressed', on); $('save').textContent = on ? 'Saved' : 'Save'; };
  $('save').onclick = () => {
    if (story.link in saved) delete saved[story.link]; else saved[story.link] = story;
    stored('saved', saved);
    mark();
    if (state.view === 'saved') render();
  };
  mark();
  history.pushState({sheet: true}, '');
  $('sheet').showModal();
  $('sheet').scrollTop = 0;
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
    $('updated').textContent = `Updated ${ago(news.updated).toLowerCase()}`;
    if (changed) render();
  } catch {
    $('updated').textContent = 'Could not refresh';
    if (!news.updated) $('list').replaceChildren(el('div', {className: 'empty'}, 'Stories did not load. Check your internet connection.', el('button', {onclick: load}, 'Try again')));
  }
  $('refresh').disabled = false;
}
$('refresh').onclick = load;
function showSwitches() {
  $('sound').setAttribute('aria-checked', sound);
  $('motion').setAttribute('aria-checked', motion);
  showDots(motion);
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

function showBuilt() {
  const model = MODELS[$('level').value];
  $('built').replaceChildren(el('p', {className: 'pick'}, 'Use ', el('b', {}, model.name), ...($('app').value ? [' and connect ', el('b', {}, $('app').value), ' first'] : [])), copyBox(buildPrompt($('goal').value, $('app').value)));
}
$('app').append(...APPS.map(app => el('option', {value: app.name}, app.name)));
$('goal').oninput = $('app').onchange = $('level').onchange = showBuilt;
showBuilt();
$('models').append(...MODELS.map(m => el('section', {}, el('h3', {}, m.name), el('p', {}, m.use), el('small', {}, m.example))));
$('apps').append(...APPS.map(app => el('details', {}, el('summary', {}, el('b', {}, app.name), app.what), copyBox(app.prompt))));
$('command').append(copyBox('claude mcp add --transport http NAME https://example.com/mcp', 'Copy command'));
$('date').textContent = new Date().toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'});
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
load();
