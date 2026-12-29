import {advise} from './advice.js';
import {play} from './sound.js';

const $ = id => document.getElementById(id);
const DAY = 864e5, PAGE = 30;
const PARTS = ['Topic', 'Source', 'Freshness', 'Other reports'], MAX = [40, 30, 20, 10];
const TOPIC = {connectors: 'Plugins and connectors', earning: 'Earning', productivity: 'Productivity', general: 'General AI news'};
const TRUST = {30: 'Official company source', 20: 'Known tech news site', 5: 'Site not rated, so check it yourself'};
const PILL = {'Worth trying': 'good', 'Check first': 'check', 'Be careful': 'careful', 'Good to know': 'know'};
const SWOT = [['strengths', 'Strengths', 'What is good about it', 'good'], ['weaknesses', 'Weaknesses', 'What it lacks', 'weak'], ['opportunities', 'Opportunities', 'What you could gain', 'gain'], ['threats', 'Threats', 'What you could lose', 'bad']];
const THEMES = [['midnight', 'Midnight', 'Deep violet and rose', '#4218C9'], ['ocean', 'Ocean', 'Bright, with royal blue', '#04207A'], ['emerald', 'Emerald', 'Dark green and gold', '#00503F']];
// Tile colour and drawing for each subject in advice.js.
const SUBJECTS = {
  'Phone and voice': ['#C2185B', 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3'],
  'Email and calendar': ['#D1332E', 'M3 6h18v12H3zM3 7l9 6 9-6'],
  'To-do and notes': ['#B25600', 'M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M12 6h8M12 13h8M12 19h8M4 19h3'],
  'Video and images': ['#A21CAF', 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M16 9h.01'],
  'Marketing and sales': ['#BE3A0B', 'M4 10v4h3l8 4V6L7 10zM18 9a4 4 0 0 1 0 6M8 14l1 6h2'],
  'Finance': ['#0B7A4B', 'M4 20V10M10 20V4M16 20v-8M21 20H3'],
  'Study': ['#1F5FD6', 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6'],
  'Security': ['#B4233C', 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4'],
  'Coding': ['#3D4FE0', 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16'],
  'Data and research': ['#08758C', 'M12 3c5 0 8 1.300 8 3s-3 3-8 3-8-1.300-8-3 3-3 8-3M4 6v12c0 1.700 3 3 8 3s8-1.300 8-3V6M4 12c0 1.700 3 3 8 3s8-1.300 8-3'],
  'Business and law': ['#7A5410', 'M3 8h18v12H3zM8 8V5h8v3M3 13h18'],
  'New AI models': ['#6D3BFF', 'M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z'],
  'Automation': ['#7C2FD6', 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4'],
  'General AI': ['#4A5578', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
};
const EMPTY = {
  news: ['No stories on this topic in this period.', 'Show the last 30 days', () => { state.days = 30; render(); }],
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
let saved = stored('saved'), ticks = stored('ticks'), sound = stored('sound').on === true;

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
const card = (title, ...children) => el('section', {className: 'card'}, el('h3', {}, title), ...children);
const list = items => el('ul', {}, ...items.map(item => el('li', {}, item)));
const pill = verdict => el('span', {className: 'pill ' + PILL[verdict]}, verdict);

function ago(date) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(date)) / 6e4));
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  const n = Math.floor(minutes / 1440);
  return n === 1 ? 'Yesterday' : `${n} days ago`;
}
const byline = s => el('div', {className: 'by'}, el('b', {}, s.source), el('span', {}, ago(s.date)));

function drawing(path) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  shape.setAttribute('d', path);
  svg.append(shape);
  return svg;
}
function row(story, lead) {
  const {use, verdict, overview} = advise(story);
  const title = lead ? story.title.split(' ').flatMap((word, i) => [varied(el('span', {}, word), '--i', i), ' ']) : [story.title];
  return el('button', {className: 'story' + (lead ? ' lead' : ''), onclick: () => open(story)},
    varied(el('span', {className: 'tile', 'aria-hidden': 'true'}, drawing(SUBJECTS[use][1])), '--tile', SUBJECTS[use][0]),
    el('div', {className: 'text'}, byline(story), el('h2', {}, ...title), ...(lead ? [el('p', {}, 'For: ' + overview.who)] : []),
      el('div', {className: 'foot'}, pill(verdict[0]), el('span', {className: 'use'}, use), varied(el('span', {className: 'ring', role: 'img', 'aria-label': `Score ${story.score} out of 100`}, String(story.score)), '--v', story.score))));
}

function matches() {
  if (state.view === 'saved') return Object.values(saved).reverse();
  if (state.view === 'search') {
    const words = $('query').value.toLowerCase().split(/\s+/).filter(Boolean);
    return news.stories.filter(s => { const text = `${s.title} ${s.summary} ${s.source}`.toLowerCase(); return words.every(w => text.includes(w)); });
  }
  const cutoff = Date.now() - state.days * DAY;
  return news.stories.filter(s => (!state.topic || s.topic === state.topic) && new Date(s.date) > cutoff);
}
function press(selector, key, value) {
  document.querySelectorAll(selector).forEach((b, i) => {
    const on = b.dataset[key] === String(value);
    b.setAttribute('aria-pressed', on);
    if (on) b.parentElement.style.setProperty('--at', i);
  });
}
function render() {
  press('[data-view]', 'view', state.view);
  press('[data-days]', 'days', state.days);
  press('[data-topic]', 'topic', state.topic);
  $('period').hidden = $('chips').hidden = state.view !== 'news';
  const settings = state.view === 'settings';
  $('settings').hidden = !settings;
  $('list').hidden = $('count').hidden = settings;
  $('searchbox').hidden = state.view !== 'search';
  if (settings) return;
  const found = matches(), shown = found.slice(0, state.limit);
  $('count').textContent = found.length ? `${found.length} ${found.length === 1 ? 'story' : 'stories'}, ${state.view === 'saved' ? 'newest saved first' : 'best match first'}` : '';
  $('list').replaceChildren(...shown.map((s, i) => row(s, i === 0 && state.view === 'news')));
  if (found.length > shown.length) $('list').append(el('button', {className: 'more', onclick: () => { state.limit += PAGE; render(); }}, 'Show more stories'));
  if (!found.length && (news.updated || state.view === 'saved')) {
    const [text, action, onclick] = EMPTY[state.view];
    $('list').append(el('div', {className: 'note'}, text, ...(action && !(state.view === 'news' && state.days === 30) ? [el('button', {onclick}, action)] : [])));
  }
}
function go(view) {
  Object.assign(state, {view, limit: PAGE});
  render();
  scrollTo(0, 0);
  if (view === 'search') $('query').focus();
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
    return el('li', {className: 'card step'}, el('label', {}, box), el('div', {}, el('h3', {}, `${i + 1}. ${step.title}`), step.text, el('small', {}, 'Why: ' + step.why), ...(step.link ? [link(step.link)] : [])));
  })));
}
function open(story) {
  const {verdict, overview, steps, swot} = advise(story);
  const details = [TOPIC[story.topic], TRUST[story.parts[1]], new Date(story.date).toLocaleString('en-GB', {dateStyle: 'medium', timeStyle: 'short'}),
    story.also.length ? 'Similar story at ' + story.also.join(', ') : 'No similar story found'];
  const note = 'Written from set rules using the headline, summary and source. The app has not read the full story.';
  const panels = {
    Overview: () => el('div', {}, card('Who is it for?', overview.who + '.'), card('Why would you need it?', overview.why), card('What can you do with it?', list(overview.can)),
      link([`Read the full story at ${story.source}`, story.link], 'main'), el('p', {className: 'how'}, note)),
    Steps: () => stepsPanel(story, steps),
    SWOT: () => el('div', {}, el('div', {className: 'swot'}, ...SWOT.map(([key, name, hint, colour]) => varied(varied(card(name, el('small', {}, hint), list(swot[key])), '--mark', `var(--${colour})`), '--back', `var(--${colour}-bg)`))), el('p', {className: 'how'}, note)),
    Score: () => el('div', {}, el('section', {className: 'card'}, el('h3', {}, `${story.score} out of 100`),
      el('div', {className: 'strip', 'aria-hidden': 'true'}, ...story.parts.map((points, i) => { const part = varied(el('i', {className: 'p' + i}), '--i', i); part.style.width = points + '%'; return part; })),
      el('dl', {}, ...PARTS.map((name, i) => { return el('div', {}, el('i', {className: 'p' + i}), el('dt', {}, name), el('dd', {}, details[i]), el('dd', {className: 'n'}, `${story.parts[i]} of ${MAX[i]}`)); }))),
      el('p', {className: 'how'}, 'A high score does not prove a story is true.')),
  };
  const names = Object.keys(panels);
  const panel = el('div', {id: 'panel', className: 'panel', role: 'tabpanel'});
  const tabs = varied(el('div', {className: 'glide', role: 'tablist'}), '--n', names.length);
  const show = name => {
    panel.replaceChildren(panels[name]());
    panel.setAttribute('aria-label', name);
    panel.getAnimations().forEach(a => { a.cancel(); a.play(); });
    varied(tabs, '--at', names.indexOf(name));
    for (const tab of tabs.children) { const on = tab.textContent === name; tab.setAttribute('aria-selected', on); tab.tabIndex = on ? 0 : -1; }
  };
  tabs.append(...names.map(name => el('button', {role: 'tab', 'aria-controls': 'panel', onclick: () => show(name)}, name)));
  tabs.onkeydown = e => {
    const move = {ArrowRight: 1, ArrowLeft: -1}[e.key];
    if (!move) return;
    const next = tabs.children[(names.indexOf(document.activeElement.textContent) + move + names.length) % names.length];
    next.focus(); next.click();
  };
  $('detail').replaceChildren(el('div', {className: 'head'}, byline(story), el('h2', {id: 'headline'}, story.title), ...(story.summary ? [el('p', {}, story.summary)] : []),
    el('div', {className: 'verdict'}, pill(verdict[0]), el('span', {}, verdict[1]))), el('div', {className: 'rest'}, tabs, panel));
  show('Overview');
  const mark = () => { const on = story.link in saved; $('save').setAttribute('aria-pressed', on); $('save').setAttribute('aria-label', on ? 'Remove from saved' : 'Save story'); };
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
  $('refresh').classList.add('busy');
  try {
    const response = await fetch('news.json', {cache: 'no-cache'});
    if (!response.ok) throw new Error(response.status);
    const latest = await response.json(), changed = latest.updated !== news.updated;
    news = latest;
    $('updated').textContent = `Updated ${ago(news.updated).toLowerCase()}, ${news.feeds - news.failed.length} sources`;
    if (changed) render();
  } catch {
    $('updated').textContent = 'Could not refresh';
    if (!news.updated) $('list').replaceChildren(el('div', {className: 'note'}, 'Stories did not load. Check your internet connection.', el('button', {onclick: load}, 'Try again')));
  }
  $('refresh').classList.remove('busy');
}
$('refresh').onclick = load;
function showSound() {
  $('sound').setAttribute('aria-checked', sound);
}
$('sound').onclick = () => {
  sound = !sound;
  stored('sound', {on: sound});
  showSound();
  if (sound) play('welcome');
};
showSound();
function showTheme(name) {
  const [id, , , colour] = THEMES.find(t => t[0] === name) ?? THEMES[0];
  document.documentElement.dataset.theme = id;
  document.querySelector('meta[name=theme-color]').content = colour;
  document.querySelectorAll('#themes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.name === id));
}
$('themes').append(...THEMES.map(([id, name, hint]) => {
  const sample = el('i'), button = el('button', {onclick: () => { stored('theme', {name: id}); showTheme(id); }}, sample, el('span', {}, name, el('small', {}, hint)), drawing('M5 12l5 5 9-10'));
  sample.dataset.theme = button.dataset.name = id;
  return button;
}));
showTheme(stored('theme').name);
// Each sound comes from the side of the screen that was touched.
document.addEventListener('click', e => {
  const target = e.target.closest('button, input[type=checkbox]');
  if (!sound || !target || target.id === 'sound') return;
  const box = target.getBoundingClientRect(), x = (box.left + box.width / 2) / innerWidth * 2 - 1;
  play(target.matches('.story') ? 'open' : target.checked ? 'done' : 'tap', x);
}, true);
$('query').oninput = () => { state.limit = PAGE; render(); };
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => go(b.dataset.view));
document.querySelectorAll('[data-days]').forEach(b => b.onclick = () => { Object.assign(state, {days: +b.dataset.days, limit: PAGE}); render(); });
document.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => { Object.assign(state, {topic: b.dataset.topic, limit: PAGE}); render(); });
// A Home Screen app stays open for days, so refresh when it comes back into view.
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
navigator.serviceWorker?.register('sw.js');
load();
