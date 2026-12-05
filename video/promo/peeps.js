/* The people of the promo videos: Open Peeps by Pablo Stanley (CC0 1.0), composed with @opeepsfun/open-peeps
   (MIT), in the colours of design D. Same method as preview/v3/src/build.js. Usage: node peeps.js <outDir> */
'use strict';
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
// The package is ES modules that call require() for each part: give it one that resolves from its own folder.
const EFFIGY = require.resolve('@opeepsfun/open-peeps/build/Effigy.js');
globalThis.require = createRequire(EFFIGY);

const INK = '#1f2d5c', BLUE = '#3e63dd', YELLOW = '#ffc53d', LIGHT = '#e8e8ec', WHITE = '#fff8f0';
const o = (extra) => Object.assign({ outlineColor: INK }, extra);
const PEOPLE = {
  // the landing's own neighbours
  rosa: { body: { type: 'PoloSweater', options: o({ topColor: BLUE, skinColor: '#d9a07a' }) }, head: { type: 'GrayShort', options: o({ hairColor: LIGHT, skinColor: '#d9a07a' }) }, face: { type: 'Smile', options: o() }, accessory: { type: 'Glasses', options: o() } },
  explica: { body: { type: 'Explaining', options: o({ topColor: YELLOW, skinColor: '#e0b08f' }) }, head: { type: 'ShortOne', options: o({ hairColor: INK, skinColor: '#e0b08f' }) }, face: { type: 'Smile', options: o() } },
  // the grandparent (family spot), as in preview/v3 direction C
  abuelo: { body: { type: 'ButtonShirt', options: o({ topColor: WHITE, skinColor: '#c98f68' }) }, head: { type: 'NoHairTwo', options: o({ hairColor: LIGHT, skinColor: '#c98f68' }) }, face: { type: 'Smile', options: o() }, accessory: { type: 'GlassesTwo', options: o() } },
  // the football fan
  hincha: { body: { type: 'SportyTee', options: o({ topColor: BLUE, skinColor: '#b97a56' }) }, head: { type: 'ShortThree', options: o({ hairColor: INK, skinColor: '#b97a56' }) }, face: { type: 'Smile', options: o() } },
  // the worker (office, marketing)
  oficina: { body: { type: 'Computer', options: o({ topColor: YELLOW, skinColor: '#e0b08f', accentColor: BLUE }) }, head: { type: 'LongHair', options: o({ hairColor: INK, skinColor: '#e0b08f' }) }, face: { type: 'Calm', options: o() } },
  // the learner of the explainer
  cafe: { body: { type: 'Coffee', options: o({ topColor: YELLOW, cupColor: BLUE, skinColor: '#b97a56' }) }, head: { type: 'Bun', options: o({ hairColor: INK, skinColor: '#b97a56' }) }, face: { type: 'Calm', options: o() } }
};
const out = process.argv[2] || 'work/peeps';
fs.mkdirSync(out, { recursive: true });
import(EFFIGY).then(({ Effigy }) => {
for (const [name, p] of Object.entries(PEOPLE)) {
  const svg = renderToStaticMarkup(React.createElement(Effigy, p)).replace(/ width="[^"]*px" height="[^"]*px"/, '').replace(/ style=""/, '');
  fs.writeFileSync(path.join(out, name + '.svg'), svg);
}
console.log('people:', Object.keys(PEOPLE).join(' '));
});
