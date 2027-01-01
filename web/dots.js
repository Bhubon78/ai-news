// A field of pale dots behind the whole page. A touch sends a wave through it, the dots near the finger swell,
// and the ones above the finger light up as the name of the page. No dot leaves its place, so the text stays easy to read.
const REST = 1100, WAVE = 1100, SPEED = .5, NEAR = 120;
const canvas = document.getElementById('dots'), pen = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let word = '', width = 0, height = 0, gap = 6, columns = 0, lit = new Float32Array(0), field = null;
let mask = null, spot = null, finger = {x: 0, y: 0, on: 0}, aim = finger, waves = [], frame = 0, timer = 0, last = 0;

// The word as a picture, used to ask whether a dot lies inside a letter.
function shapeWord() {
  const sheet = new OffscreenCanvas(1, 1).getContext('2d', {willReadFrequently: true}), font = size => `800 ${size}px Schibsted, sans-serif`;
  sheet.font = font(100);
  const {width: wide, actualBoundingBoxAscent: up, actualBoundingBoxDescent: down} = sheet.measureText(word);
  const size = Math.min(100 * Math.min(width * .84, 520) / wide, 100 * 110 / (up + down));
  const w = Math.ceil(wide * size / 100), h = Math.ceil((up + down) * size / 100);
  sheet.canvas.width = w; sheet.canvas.height = h; // this also resets the font
  sheet.font = font(size);
  sheet.fillText(word, 0, up * size / 100);
  mask = {w, h, ink: sheet.getImageData(0, 0, w, h).data};
}
function layout() {
  const ratio = Math.min(devicePixelRatio, 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  gap = width < 700 ? 6.5 : 8;
  columns = Math.ceil(width / gap);
  lit = new Float32Array(columns * Math.ceil(height / gap));
  // The resting field never changes, so it is drawn once and then copied.
  const rest = new OffscreenCanvas(canvas.width, canvas.height), ink = rest.getContext('2d');
  ink.scale(ratio, ratio);
  ink.fillStyle = '#DADADA';
  for (let i = 0; i < lit.length; i++) {
    ink.beginPath();
    ink.arc((i % columns + .5) * gap, (Math.floor(i / columns) + .5) * gap, 1, 0, 6.29);
    ink.fill();
  }
  field = rest;
}
function draw(now) {
  frame = 0;
  const time = Math.min(50, now - last), ease = ms => 1 - Math.exp(-time / ms);
  last = now;
  finger.x += (aim.x - finger.x) * ease(70);
  finger.y += (aim.y - finger.y) * ease(70);
  finger.on += ((spot ? 1 : 0) - finger.on) * ease(spot ? 110 : 260);
  waves = waves.filter(wave => now - wave.start < WAVE);
  const rise = ease(90), fall = ease(240), left = spot && spot.x - mask.w / 2, top = spot && spot.y - mask.h / 2;
  let awake = Boolean(waves.length) || finger.on > .01 && !spot || Math.abs(aim.x - finger.x) + Math.abs(aim.y - finger.y) > .5 || spot && finger.on < .99;
  pen.clearRect(0, 0, width, height);
  pen.globalAlpha = 1; // the last dot of the frame before left its own value
  pen.drawImage(field, 0, 0, width, height);
  for (let i = 0; i < lit.length; i++) {
    const x = (i % columns + .5) * gap, y = (Math.floor(i / columns) + .5) * gap;
    const mx = Math.floor(x - left), my = Math.floor(y - top);
    const inside = spot && mx >= 0 && my >= 0 && mx < mask.w && my < mask.h && mask.ink[(my * mask.w + mx) * 4 + 3] > 110 ? 1 : 0;
    if (inside || lit[i] > .01) {
      if (Math.abs(inside - lit[i]) > .02) awake = true;
      lit[i] += (inside - lit[i]) * (inside ? rise : fall);
    } else lit[i] = 0;
    let swell = 0;
    const away = Math.hypot(x - finger.x, y - finger.y);
    if (finger.on > .01 && away < NEAR) swell = finger.on * (1 - away / NEAR) ** 1.5;
    for (const wave of waves) {
      const age = now - wave.start, edge = Math.abs(Math.hypot(x - wave.x, y - wave.y) - age * SPEED);
      if (edge < 44) swell = Math.max(swell, (1 - edge / 44) * (1 - age / WAVE));
    }
    if (lit[i] < .02 && swell < .02) continue;
    const red = lit[i] > swell * .4, r = 1 + Math.max(lit[i] * gap * .34, swell * gap * .27);
    pen.globalAlpha = red ? .15 + .25 * lit[i] : .1 + .22 * swell;
    pen.fillStyle = red ? '#D0021B' : '#121212';
    pen.beginPath();
    pen.arc(x, y, r, 0, 6.29);
    pen.fill();
  }
  if (awake) wake();
}
function wake() {
  if (!frame) frame = requestAnimationFrame(now => { if (now - last > 100) last = now - 16; draw(now); });
}
// The name sits above the finger, so the hand does not cover it, and always stays on the screen.
function gather(x, y, start) {
  if (!word || !mask || still.matches) return;
  const keep = (value, half, size) => Math.min(size - half - 8, Math.max(half + 8, value)), above = y - mask.h / 2 - 52;
  spot = {x: keep(x, mask.w / 2, width), y: keep(above < mask.h / 2 + 8 ? y + mask.h / 2 + 52 : above, mask.h / 2, innerHeight)};
  aim = {x, y};
  if (finger.on < .05) Object.assign(finger, aim); // a new touch lights up in place instead of sliding across the page
  if (start) waves = [...waves.slice(-2), {x, y, start: performance.now()}];
  clearTimeout(timer);
  timer = setTimeout(() => { spot = null; wake(); }, REST);
  wake();
}

// An empty word hides the dots.
export async function showDots(next) {
  if (next === word) return;
  word = next;
  canvas.hidden = !word;
  if (!word) { spot = null; return; }
  await document.fonts.load('800 100px Schibsted', word).catch(() => {});
  if (next !== word) return; // another page was opened while the font loaded
  const first = !field;
  if (first) layout();
  shapeWord();
  wake();
  if (first) gather(width / 2, innerHeight * .45, true); // shows once what the dots can do
}
addEventListener('touchstart', e => gather(e.touches[0].clientX, e.touches[0].clientY, true), {passive: true});
addEventListener('touchmove', e => gather(e.touches[0].clientX, e.touches[0].clientY), {passive: true});
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') gather(e.clientX, e.clientY, true); }, {passive: true});
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') gather(e.clientX, e.clientY); }, {passive: true});
addEventListener('resize', () => {
  // The canvas keeps its size when the iPhone toolbar hides, so this runs only when the phone turns or a window changes.
  if (!word || !field || canvas.clientWidth === width && canvas.clientHeight === height) return;
  layout();
  shapeWord();
  wake();
});
