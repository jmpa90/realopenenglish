/* 15 s vertical spot for a football fan: a class about their team. */
'use strict';
PROMO.define('spot-futbol', S => PROMO.spot(S, {
  run: 'soccer', peep: 'hincha',
  hook: '¿No te pierdes <span class="mark">ningún partido</span>?', hookSize: 108,
  label: 'Inglés sobre tu equipo',
  first: 'slot-picked',
  phrases: ['My favorite team is Colo-Colo.'],
  after: 'cdone', prop: '⚽',
  lines: ['team', 'minutes']
}));
