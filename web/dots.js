// Dots at the top of each page that gather into a word once, then stay still.
const TIME = 1300, LATE = .35;
const canvas = document.getElementById('dots'), place = canvas.parentElement, pen = canvas.getContext('2d');
let dots = [], width = 0, height = 0, frame = 0, shown = '';

const ease = t => 1 - (1 - t) ** 4;

function layout() {
  const ratio = Math.min(devicePixelRatio, 2);
  ({width, height} = place.getBoundingClientRect());
  [width, height] = [Math.round(width), Math.round(height)];
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  // Draw the word once out of sight, then place a dot wherever there is ink.
  const sheet = new OffscreenCanvas(width, height).getContext('2d', {willReadFrequently: true});
  const font = size => `800 ${size}px Schibsted, sans-serif`;
  sheet.font = font(100);
  // Measuring the ink keeps tall Bangla letters inside the space too.
  const {width: wide, actualBoundingBoxAscent: up, actualBoundingBoxDescent: down} = sheet.measureText(shown);
  const size = Math.min(100 * width / wide, 100 * (height - 6) / (up + down));
  sheet.font = font(size);
  sheet.fillText(shown, 0, 3 + up * size / 100);
  const ink = sheet.getImageData(0, 0, width, height).data, gap = Math.max(2.5, size / 24);
  dots = [];
  for (let y = gap / 2; y < height; y += gap) for (let x = gap / 2; x < width; x += gap) {
    if (ink[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 128) dots.push({x, y, awayX: Math.random() * width, awayY: Math.random() * height, wait: Math.random() * LATE, size: gap * .42, red: Math.random() < .12});
  }
}

function draw(gathered) {
  pen.clearRect(0, 0, width, height);
  for (const dot of dots) {
    const t = ease(Math.min(1, Math.max(0, (gathered - dot.wait) / (1 - LATE))));
    pen.fillStyle = dot.red ? '#D0021B' : '#121212';
    pen.globalAlpha = .15 + .85 * t;
    pen.beginPath();
    pen.arc(dot.awayX + (dot.x - dot.awayX) * t, dot.awayY + (dot.y - dot.awayY) * t, dot.size, 0, 6.29);
    pen.fill();
  }
}

// An empty word hides the dots.
export async function showDots(word) {
  if (word === shown) return;
  cancelAnimationFrame(frame);
  shown = word;
  place.hidden = !word;
  if (!word) return;
  await document.fonts.load('800 100px Schibsted', word).catch(() => {});
  if (word !== shown) return; // the page was left while the font loaded
  layout();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(1);
  const start = performance.now();
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(function tick(now) {
    const gathered = Math.min(1, Math.max(0, (now - start) / TIME));
    draw(gathered);
    if (gathered < 1) frame = requestAnimationFrame(tick);
  });
}
addEventListener('resize', () => {
  // iPhone Safari changes only the height when its toolbar hides, and the word does not move then.
  if (!shown || Math.round(place.getBoundingClientRect().width) === width) return;
  cancelAnimationFrame(frame);
  layout();
  draw(1);
});
