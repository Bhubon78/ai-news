// Covers drawn by the app, so no publisher's photo is used. The subject picks the drawing and the link picks the colours.
// Each drawing is [main shapes, accent shapes] on a 120 by 90 sheet.
const ART = {
  'Phone and voice': ['M22 36h8v18h-8zM36 24h8v42h-8zM64 30h8v30h-8zM78 20h8v50h-8zM92 38h8v14h-8z', 'M50 12h8v66h-8z'],
  'Email and calendar': ['M24 26h72L60 52zM24 34l36 26 36-26v34H24z', 'M96 14a10 10 0 1 1 0 20 10 10 0 0 1 0-20z'],
  'To-do and notes': ['M50 20h46v8H50zM50 41h46v8H50zM50 62h30v8H50zM24 37h16v16H24zm4 4v8h8v-8zM24 58h16v16H24zm4 4v8h8v-8z', 'M24 16h16v16H24z'],
  'Video and images': ['M22 16h76v58H22zm7 7v44h62V23zM29 67l20-24 14 15 9-9 19 18z', 'M75 28a8 8 0 1 1 0 16 8 8 0 0 1 0-16z'],
  'Marketing and sales': ['M26 36h16l34-18v54L42 54H26zM34 58h10l5 18H39z', 'M84 38h16v7H84zM82 28l12-9 4 6-12 9zM82 55l4-6 12 9-4 6z'],
  Finance: ['M24 56h13v18H24zM43 44h13v30H43zM62 32h13v42H62z', 'M81 16h13v58H81z'],
  Study: ['M57 24C46 17 34 16 22 18v50c12-2 24-1 35 6zM63 24c11-7 23-8 35-6v50c-12-2-24-1-35 6z', 'M76 10h12v30l-6-6-6 6z'],
  Security: ['M34 40h52v36H34zM42 40V30a18 18 0 0 1 36 0v10h-8V30a10 10 0 0 0-20 0v10z', 'M60 50a6 6 0 0 1 3 11v7h-6v-7a6 6 0 0 1 3-11z'],
  Coding: ['M44 22l7 7-16 16 16 16-7 7-23-23zM76 22l23 23-23 23-7-7 16-16-16-16z', 'M63 18h8L57 72h-8z'],
  'Data and research': ['M52 14a26 26 0 1 1 0 52 26 26 0 0 1 0-52zm0 8a18 18 0 1 0 0 36 18 18 0 0 0 0-36zM73 55l22 20-7 7-21-21z', 'M52 31a9 9 0 1 1 0 18 9 9 0 0 1 0-18z'],
  'Business and law': ['M60 12l38 18v6H22v-6zM28 41h9v24h-9zM47 41h9v24h-9zM83 41h9v24h-9zM22 69h76v8H22z', 'M64 41h9v24h-9z'],
  'New AI models': ['M60 34l38 16-38 16-38-16zM22 58l38 16 38-16v6L60 80 22 64z', 'M60 12l38 16-38 16-38-16z'],
  Automation: ['M16 36h22v22H16zM38 44h12v6H38zM74 27h10v6H74zM74 61h10v6H74zM68 27h6v40h-6zM84 19h22v22H84z', 'M59 36a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM84 53h22v22H84z'],
  'General AI': ['M28 14h52v62H28zm7 7v9h38v-9zm23 15v5h15v-5zm0 10v5h15v-5zM35 60v5h38v-5zM84 34h10v36a6 6 0 0 1-10 4z', 'M35 36h18v19H35z'],
  Earning: ['M32 58h36v8H32zM32 47h36v8H32zM32 69h36v8H32zM32 36h36v8H32z', 'M80 16a15 15 0 1 1 0 30 15 15 0 0 1 0-30z'],
};
const INKS = [['#EFEFEF', '#121212', '#D0021B'], ['#D0021B', '#FFFFFF', '#121212'], ['#121212', '#FFFFFF', '#D0021B'], ['#F6D9DC', '#121212', '#D0021B']]; // sheet, main, accent

const NS = 'http://www.w3.org/2000/svg';
function shape(tag, attributes, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}
export function cover(subject, link) {
  const seed = [...link].reduce((sum, letter) => (sum * 31 + letter.charCodeAt()) >>> 0, 7);
  const [main, accent] = ART[subject] ?? ART['General AI'], [sheet, ink, spot] = INKS[seed % 4];
  return shape('svg', {class: 'cover', viewBox: '-10 -9 140 108', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true'},
    shape('rect', {x: -200, y: -200, width: 600, height: 500, fill: sheet}),
    shape('path', {d: main, fill: ink, 'fill-rule': 'evenodd'}), shape('path', {d: accent, fill: spot}));
}
