// 3D sound made in the browser. Headphones are needed to hear it move. This is not Dolby Atmos, which needs licensed audio files.
let context, room;

// A short burst of fading noise gives the sounds the echo of a large room.
function makeRoom(ctx) {
  const length = ctx.sampleRate * 1.8, buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  const echo = new ConvolverNode(ctx, {buffer}), wet = new GainNode(ctx, {gain: .22}), out = new GainNode(ctx, {gain: .5});
  out.connect(ctx.destination);
  out.connect(echo).connect(wet).connect(ctx.destination);
  return out;
}

// Plays one soft note. "path" lists the [x, y, z] points it moves through: x is right, y is up, -z is in front.
function note(ctx, out, {pitch, at = 0, length, volume, path}) {
  const start = ctx.currentTime + at, end = start + length;
  const tone = new OscillatorNode(ctx, {type: 'triangle', frequency: pitch});
  const fade = new GainNode(ctx, {gain: 0});
  const place = new PannerNode(ctx, {panningModel: 'HRTF', distanceModel: 'inverse', rolloffFactor: .5});
  fade.gain.setValueAtTime(0, start);
  fade.gain.linearRampToValueAtTime(volume, start + Math.min(.12, length / 5));
  fade.gain.linearRampToValueAtTime(volume * .7, start + length * .75); // still loud enough to hear where it ends up
  fade.gain.exponentialRampToValueAtTime(.0001, end);
  path.forEach((point, i) => ['positionX', 'positionY', 'positionZ'].forEach((axis, k) => {
    if (i === 0) place[axis].setValueAtTime(point[k], start);
    else place[axis].linearRampToValueAtTime(point[k], start + length * i / (path.length - 1));
  }));
  tone.connect(fade).connect(place).connect(out);
  tone.start(start);
  tone.stop(end);
}

// From behind on the left, over the head, to the front right.
const OVER = [[-3, 0, 2], [-2, 2, 0], [0, 3, -1], [2, 1, -2]];
// One full circle around the head.
const AROUND = [[0, 0, -2], [2, 0, 0], [0, 1, 2], [-2, 0, 0], [0, 0, -2]];

export const SOUNDS = {
  welcome: () => [130.8, 196, 293.7, 392].map((pitch, i) => ({pitch, at: i * .18, length: 3.2, volume: .22, path: AROUND})),
  open: () => [196, 293.7, 440].map((pitch, i) => ({pitch, at: i * .06, length: 1.1, volume: .3, path: OVER})),
  tap: x => [{pitch: 660, length: .12, volume: .25, path: [[x * 2, 0, -1]]}],
  done: x => [523.3, 784].map((pitch, i) => ({pitch, at: i * .1, length: .6, volume: .25, path: [[x * 2, 0, -1], [0, 2, -1]]})),
};
export function schedule(ctx, name, x = 0, out = makeRoom(ctx)) {
  for (const n of SOUNDS[name](x)) note(ctx, out, n);
}

export function play(name, x) {
  try {
    if (!context) {
      // Mixes with music that is already playing instead of stopping it.
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      context = new AudioContext();
      room = makeRoom(context);
    }
    // iPhones pause sound when the app goes to the background.
    if (context.state !== 'running') context.resume();
    schedule(context, name, x, room);
  } catch (error) { console.warn('Sound is not available', error); }
}
