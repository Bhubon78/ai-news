// Dots spread over the whole page. Where a finger or the cursor goes, they gather into the name of the page, then drift back.
const REST = 1300, MOST = 900;
// Everything here is drawn behind the page, so the text is always on top.
const canvas = document.getElementById('dots'), pen = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let dots = [], shape = [], word = '', spot = null, half = [0, 0], frame = 0, timer = 0, last = 0, light = {x: 0, y: 0, a: 0};

// Points of the word around its own middle, found by drawing it once out of sight.
function shapeWord() {
  const sheet = new OffscreenCanvas(1, 1).getContext('2d', {willReadFrequently: true}), font = size => `800 ${size}px Schibsted, sans-serif`;
  sheet.font = font(100);
  const {width: wide, actualBoundingBoxAscent: up, actualBoundingBoxDescent: down} = sheet.measureText(word);
  const size = Math.min(100 * Math.min(innerWidth * .74, 400) / wide, 100 * 84 / (up + down));
  const width = Math.ceil(wide * size / 100) + 4, height = Math.ceil((up + down) * size / 100) + 4;
  sheet.canvas.width = width; sheet.canvas.height = height; // this also resets the font
  sheet.font = font(size);
  sheet.fillText(word, 2, 2 + up * size / 100);
  const ink = sheet.getImageData(0, 0, width, height).data, gap = Math.max(3, size / 19);
  shape = [];
  for (let y = gap / 2; y < height; y += gap) for (let x = gap / 2; x < width; x += gap) {
    if (ink[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 128) shape.push({x: x - width / 2, y: y - height / 2, r: gap * .43});
  }
  half = [width / 2, height / 2];
}
function spread() {
  const ratio = Math.min(devicePixelRatio, 2), count = Math.max(shape.length, Math.min(MOST, innerWidth * innerHeight / 900));
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  while (dots.length < count) dots.push({x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 1.2, a: .2, red: Math.random() < .14});
  for (const dot of dots) { dot.homeX = Math.random() * innerWidth; dot.homeY = Math.random() * innerHeight; }
}
function draw(now) {
  frame = 0;
  const pull = still.matches ? 1 : 1 - Math.exp(-Math.min(50, now - last) / 85);
  last = now;
  let moving = false;
  pen.clearRect(0, 0, innerWidth, innerHeight);
  // A soft red spotlight behind the name. It glides after the finger with the name.
  if (spot) Object.assign(light, light.a < .02 ? spot : {x: light.x + (spot.x - light.x) * pull, y: light.y + (spot.y - light.y) * pull});
  light.a += ((spot ? 1 : 0) - light.a) * pull;
  if (light.a > .01) {
    const reach = Math.max(150, half[0] * 1.3), glow = pen.createRadialGradient(light.x, light.y, 0, light.x, light.y, reach);
    glow.addColorStop(0, 'rgba(208, 2, 27, .17)');
    glow.addColorStop(.55, 'rgba(208, 2, 27, .08)');
    glow.addColorStop(1, 'rgba(208, 2, 27, 0)');
    pen.globalAlpha = light.a;
    pen.fillStyle = glow;
    pen.fillRect(light.x - reach, light.y - reach, reach * 2, reach * 2);
  }
  dots.forEach((dot, i) => {
    const place = spot && shape[i];
    const x = place ? spot.x + place.x : dot.homeX, y = place ? spot.y + place.y : dot.homeY;
    dot.x += (x - dot.x) * pull;
    dot.y += (y - dot.y) * pull;
    dot.r += ((place ? place.r : 1.2) - dot.r) * pull;
    dot.a += ((place ? .3 : spot ? 0 : .2) - dot.a) * pull;
    if (Math.abs(x - dot.x) + Math.abs(y - dot.y) > .4) moving = true;
    pen.globalAlpha = dot.a;
    pen.fillStyle = dot.red ? '#D0021B' : '#121212';
    pen.beginPath();
    pen.arc(dot.x, dot.y, dot.r, 0, 6.29);
    pen.fill();
  });
  // While the name shows, the text drops its white ground and the loose dots fade, so only the name is seen behind it.
  document.documentElement.classList.toggle('naming', Boolean(spot) || light.a > .15);
  if (moving || !spot && light.a > .01) wake();
}
function wake() {
  if (frame) return;
  frame = requestAnimationFrame(now => { if (now - last > 100) last = now - 16; draw(now); });
}
// The name sits above the finger, so the hand does not cover it, and always stays on the screen.
function gather(x, y, rest = REST) {
  if (!word || still.matches) return;
  const above = y - half[1] - 44, keep = (value, edge, size) => Math.min(size - edge - 8, Math.max(edge + 8, value));
  spot = {x: keep(x, half[0], innerWidth), y: keep(above < half[1] + 8 ? y + half[1] + 44 : above, half[1], innerHeight)};
  clearTimeout(timer);
  timer = setTimeout(() => { spot = null; wake(); }, rest);
  wake();
}

// An empty word hides the dots.
export async function showDots(next) {
  if (next === word) return;
  const first = !dots.length;
  word = next;
  canvas.hidden = !word;
  if (!word) { spot = null; document.documentElement.classList.remove('naming'); return; }
  await document.fonts.load('800 100px Schibsted', word).catch(() => {});
  if (next !== word) return; // another page was opened while the font loaded
  shapeWord();
  if (first || dots.length < shape.length) spread();
  wake();
  if (first) gather(innerWidth / 2, innerHeight * .5, 1900); // shows once what the dots can do
}
const touch = e => gather(e.touches[0].clientX, e.touches[0].clientY);
addEventListener('touchstart', touch, {passive: true});
addEventListener('touchmove', touch, {passive: true});
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') gather(e.clientX, e.clientY); }, {passive: true});
let size = [innerWidth, innerHeight];
addEventListener('resize', () => {
  // iPhone Safari changes only the height a little when its toolbar hides. The dots stay where they are then.
  if (!word || innerWidth === size[0] && Math.abs(innerHeight - size[1]) < 120) return;
  size = [innerWidth, innerHeight];
  shapeWord();
  spread();
  wake();
});
