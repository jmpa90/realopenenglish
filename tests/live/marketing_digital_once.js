/* The one real «marketing digital» request: tests/live/interest_once.js with ONCE=marketing-digital (its header
   says how to run it). Kept under this name for the commands already written down. */
'use strict';
process.env.ONCE = process.env.ONCE || '';
require('./interest_once.js');
