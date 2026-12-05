/* The listen buttons of the public pages (/temas/, /blog/; built by tools/site/build.js). Each button carries a
   real lesson phrase, its lesson and the name of its audio file (js/audiokey.js, computed at build time). The
   lessons' own recording is played when the site has it (the manifest and index of tools/audio/, as
   js/app/audio.js reads them); otherwise the phone's English voice says it. Without either, the buttons stay
   hidden. No other script, no cookies, nothing sent anywhere. */
(function () {
  'use strict';
  var buttons = document.querySelectorAll('button[data-say]');
  var dir = document.body.getAttribute('data-audio') || '';
  if (!buttons.length) return;
  var synth = window.speechSynthesis;
  var canSpeak = !!(synth && window.SpeechSynthesisUtterance);
  var TYPES = { webm: 'audio/webm; codecs="opus"', mp3: 'audio/mpeg', wav: 'audio/wav' };
  var player = null, current = null, manifest = null, indexes = {};

  // Which file format this browser plays, from the manifest (MP3 first on Apple's WebKit, as js/app/audio.js does).
  function loadManifest() {
    if (manifest) return manifest;
    manifest = (dir && window.fetch ? fetch(dir + 'manifest.json', { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }) : Promise.resolve(null))
      .then(function (m) {
        if (!m || !Array.isArray(m.idx) || !Array.isArray(m.formats)) return null;
        var probe = document.createElement('audio'), ua = navigator.userAgent || '';
        var apple = /iP(hone|ad|od)/.test(ua) || (/Safari\//.test(ua) && !/Chrom(e|ium)|Android/.test(ua));
        var order = apple ? m.formats.slice().sort(function (a, b) { return (b === 'mp3') - (a === 'mp3'); }) : m.formats;
        var fmt = order.filter(function (f) { return TYPES[f] && probe.canPlayType && probe.canPlayType(TYPES[f]); })[0];
        return fmt ? { idx: m.idx, fmt: fmt } : null;
      }).catch(function () { return null; });
    return manifest;
  }
  // The address of a phrase's recording, or null when the site has none for it yet.
  function fileFor(b) {
    var lesson = b.getAttribute('data-l'), key = b.getAttribute('data-k');
    return loadManifest().then(function (m) {
      if (!m || m.idx.indexOf(lesson) < 0) return null;
      if (!indexes[lesson]) indexes[lesson] = fetch(dir + 'idx/' + lesson + '.json', { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
      return indexes[lesson].then(function (idx) { return idx && idx[key] ? dir + 'f/' + key + '-n.' + m.fmt : null; });
    });
  }
  function stop() {
    if (player) { try { player.pause(); } catch (e) {} }
    if (canSpeak) { try { synth.cancel(); } catch (e) {} }
    if (current) current.classList.remove('on');
    current = null;
  }
  function speak(b) {
    if (!canSpeak) return done(b);
    var u = new SpeechSynthesisUtterance(b.getAttribute('data-say'));
    var voices = synth.getVoices ? synth.getVoices() : [];
    var v = voices.filter(function (x) { return /^en[-_]US/i.test(x.lang); })[0] || voices.filter(function (x) { return /^en/i.test(x.lang); })[0];
    if (v) u.voice = v;
    u.lang = 'en-US'; u.rate = 0.9;
    u.onend = u.onerror = function () { done(b); };
    synth.speak(u);
  }
  function done(b) { if (current === b) { b.classList.remove('on'); current = null; } }
  function play(b) {
    var again = current === b;
    stop();
    if (again) return;
    current = b; b.classList.add('on');
    fileFor(b).then(function (url) {
      if (current !== b) return;
      if (!url) return speak(b);
      player = player || new Audio();
      player.onended = function () { done(b); };
      player.onerror = function () { if (current === b) speak(b); };
      player.src = url;
      var p = player.play();
      if (p && p.catch) p.catch(function () { if (current === b) speak(b); });
    });
  }
  loadManifest().then(function (m) {
    if (!m && !canSpeak) return;
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].hidden = false;
      buttons[i].addEventListener('click', function (e) { play(e.currentTarget); });
    }
  });
})();
