/* Builds preview/interactions/people.svg: the neighbours of the interaction prototypes, as reusable parts.
   Open Peeps by Pablo Stanley (drawings CC0 1.0), composed with @opeepsfun/open-peeps 1.0.6 (MIT); colours ours.
   Licence text: assets/licences/CC0-Open-Peeps.txt. Nothing here is served; the output file is.

     PEEPS=<the package's build/ folder transpiled to CommonJS, e.g. esbuild build/**.js --format=cjs --outdir=cjs>
     NODE_PATH=<node_modules with react 18 and react-dom 18> node preview/interactions/src/people.js

   Each person is two groups, "<id>-b" (body and hair) and "<id>-f" (beard and glasses), and every face is a group
   of its own ("face-<name>"), so one drawing takes any expression: kit.js draws b, the face at (531 366), then f.
   All share the bust's box, viewBox "184 211 940 1131". Numbers are rounded to whole units (invisible at the
   sizes used, a third of the bytes). */
'use strict';
const fs = require('fs'), path = require('path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { Effigy } = require(path.join(process.env.PEEPS, 'Effigy.js'));

const ink = '#1f2d5c', blue = '#3e63dd', sun = '#ffc53d', cream = '#fff8f0', gray = '#e8e8ec', sky = '#8ec8f6';
const part = (type, options) => ({ type, options: Object.assign({ outlineColor: ink }, options || {}) });
const PEOPLE = {
  tu: { body: part('StripedTee', { topColor: cream, skinColor: '#d9a07a' }), head: part('ColorBun', { hairColor: ink, skinColor: '#d9a07a' }) },
  pablo: { body: part('Hoodie', { topColor: blue, skinColor: '#c98f68' }), head: part('ShortFour', { hairColor: ink, skinColor: '#c98f68' }), beard: part('Chin') },
  abuela: { body: part('SweaterDots', { topColor: sun, skinColor: '#e0b08f' }), head: part('ColorBun', { hairColor: gray, skinColor: '#e0b08f' }), accessory: part('GlassesTwo') },
  abuelo: { body: part('PoloSweater', { topColor: blue, skinColor: '#d9a07a' }), head: part('GrayShort', { hairColor: gray, skinColor: '#d9a07a' }), accessory: part('Glasses') },
  hijo: { body: part('ButtonShirt', { topColor: sky, skinColor: '#b97a56' }), head: part('ShortTwo', { skinColor: '#b97a56' }), beard: part('MustacheThin') },
};
// Smile at rest, Explaining while the person speaks, Calm, SmileLOL (laughing) and Awe (thrilled).
const FACES = { smile: 'Smile', talk: 'Explaining', calm: 'Calm', laugh: 'SmileLOL', awe: 'Awe' };

const round = s => s.replace(/-?\d*\.\d+/g, n => String(Math.round(+n)));
function svgOf(spec, face) {
  return renderToStaticMarkup(React.createElement(Effigy, Object.assign({ face: part(face) }, spec)));
}
// The markup between <g id="X" ...> and the start of the next part (Effigy writes the parts in a fixed order).
function cut(svg, from, to) {
  const a = svg.indexOf(`<g id="${from}"`), b = to ? svg.indexOf(`<g id="${to}"`) : svg.length;
  if (a < 0 || b < 0) throw new Error(`no ${from} or ${to}`);
  return svg.slice(a, b);
}
function compact(s) {
  return round(s).replace(/ id="[^"]*"/g, '').replace(/ scale\(1 1\)/g, '').replace(/translate\((-?\d+), (-?\d+)\)/g, 'translate($1 $2)')
    .replace(/ d="([^"]*)"/g, (m, d) => ' d="' + d.replace(/\s+/g, ' ').replace(/ (-)/g, '$1').replace(/([a-zA-Z]) /g, '$1').replace(/ ([a-zA-Z])/g, '$1').trim() + '"')
    .replace(/<g transform="translate\(0 0\)">/g, '<g>');
}
let out = '';
for (const [id, spec] of Object.entries(PEOPLE)) {
  const svg = svgOf(spec, 'Smile');
  // body, then the head group up to (not including) the face; the closing tags are balanced by hand below.
  const body = cut(svg, 'Body', 'Head'), hair = cut(svg, 'Hair', 'Face'), front = cut(svg, 'Beard', null).replace(/<\/g><\/g><\/svg>$/, '');
  const head = (svg.match(/<g id="Head" transform="([^"]*)">/) || [])[1];
  if (head !== 'translate(0 0)') throw new Error(`${id}: the head moves (${head}); kit.js places faces at (531 366)`);
  out += `<g id="${id}-b">${compact(body + hair)}</g>\n<g id="${id}-f">${compact(front)}</g>\n`;
}
for (const [name, type] of Object.entries(FACES)) {
  const svg = svgOf(PEOPLE.tu, type), face = cut(svg, 'Face', 'Beard');
  out += `<g id="face-${name}">${compact(face.replace(/^<g id="Face" transform="translate\(531, 366\) scale\(1 1\)">/, '<g>'))}</g>\n`;
}
const file = path.join(__dirname, '..', 'people.svg');
fs.writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">
<!-- Open Peeps by Pablo Stanley, CC0 1.0 (assets/licences/CC0-Open-Peeps.txt), composed with @opeepsfun/open-peeps 1.0.6 (MIT); colours ours. Built by src/people.js. -->
<defs>
${out}</defs></svg>
`);
console.log(file, fs.statSync(file).size, 'bytes');
