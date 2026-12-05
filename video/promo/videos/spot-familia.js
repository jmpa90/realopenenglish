/* 15 s vertical spot for a grandparent: a class about their family. */
'use strict';
PROMO.define('spot-familia', S => PROMO.spot(S, {
  run: 'family', peep: 'abuelo',
  hook: '¿Tus nietos ya hablan <span class="mark">inglés</span>?',
  label: 'Frases sobre tu familia',
  first: 'slot-picked',
  phrases: ['I love my family.'],
  after: 'cdone',
  lines: ['you', 'family']
}));
