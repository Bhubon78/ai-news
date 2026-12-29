// Dots behind the page that drift, gather into a name, hold it and drift apart again.
const NAME = 'Rohanul', GATHER = 2600, HOLD = 5000, SCATTER = 2200, DRIFT = 2500, CYCLE = GATHER + HOLD + SCATTER + DRIFT;
const canvas = document.getElementById('dots'), place = document.getElementById('name'), pen = canvas.getContext('2d');
let dots = [], width = 0, height = 0, start = 0, last = 0, frame = 0, wanted = false;

const ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;

function layout() {
  const ratio = Math.min(devicePixelRatio, 2);
  [width, height] = [innerWidth, innerHeight];
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  const space = place.getBoundingClientRect(), middle = [space.left + space.width / 2, space.top + scrollY + space.height / 2];
  // Draw the name once out of sight, then place a dot wherever there is ink.
  const sheet = new OffscreenCanvas(width, height).getContext('2d', {willReadFrequently: true});
  sheet.font = '800 100px Schibsted, sans-serif';
  const size = Math.min(100 * space.width / sheet.measureText(NAME).width, space.height * 1.1);
  sheet.font = `800 ${size}px Schibsted, sans-serif`;
  sheet.textAlign = 'center';
  sheet.textBaseline = 'middle';
  sheet.fillText(NAME, ...middle);
  const ink = sheet.getImageData(0, 0, width, height).data, gap = Math.max(3, Math.round(size / 24));
  dots = [];
  for (let y = 0; y < height; y += gap) for (let x = 0; x < width; x += gap) {
    if (ink[(y * width + x) * 4 + 3] > 128) dots.push({x, y, awayX: Math.random() * width, awayY: Math.random() * height, turn: Math.random() * 6.28, wait: Math.random() * .35, size: gap * (.3 + Math.random() * .12), red: Math.random() < .12});
  }
}

function draw(time, gathered) {
  pen.clearRect(0, 0, width, height);
  for (const dot of dots) {
    const t = ease(Math.min(1, Math.max(0, (gathered - dot.wait) / (1 - .35)))), sway = time / 1600 + dot.turn;
    const x = dot.awayX + Math.cos(sway) * 14, y = dot.awayY + Math.sin(sway) * 14;
    pen.fillStyle = dot.red ? '#D0021B' : '#121212';
    pen.globalAlpha = .13 + .87 * t; // faint while drifting behind the text, solid once it is a letter
    pen.beginPath();
    pen.arc(x + (dot.x - x) * t, y + (dot.y - y) * t, dot.size, 0, 6.29);
    pen.fill();
  }
}

function tick(now) {
  frame = requestAnimationFrame(tick);
  if (now - last < 32 || scrollY > height) return; // 30 frames a second is smooth enough and saves battery
  last = now;
  start ||= now;
  const t = (now - start) % CYCLE;
  draw(now, t < GATHER ? t / GATHER : t < GATHER + HOLD ? 1 : Math.max(0, 1 - (t - GATHER - HOLD) / SCATTER));
}

function update() {
  cancelAnimationFrame(frame);
  canvas.hidden = place.hidden = !wanted;
  if (!wanted || document.hidden) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) draw(0, 1); else frame = requestAnimationFrame(tick);
}

export async function showDots(on) {
  wanted = on;
  place.hidden = !on;
  if (on && !dots.length) {
    await document.fonts.load('800 100px Schibsted', NAME).catch(() => {});
    if (!wanted) return; // the page was left while the font loaded
    layout();
  }
  start = 0;
  update();
}
document.addEventListener('visibilitychange', update);
addEventListener('resize', () => {
  // iPhone Safari changes only the height when its toolbar hides, and that must not restart the name.
  if (!dots.length || innerWidth === width) return;
  if (wanted) { layout(); update(); } else dots = [];
});
