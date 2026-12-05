/* 15 s vertical spot for an office worker (marketing): a class about their job. */
'use strict';
PROMO.define('spot-trabajo', S => PROMO.spot(S, {
  run: 'office', peep: 'oficina',
  hook: '¿En tu trabajo te piden <span class="mark">inglés</span>?',
  label: 'Frases sobre tu trabajo',
  first: 'slot-picked',
  phrases: ['I work in marketing.'],
  after: 'cdone',
  lines: ['work', 'pace']
}));
