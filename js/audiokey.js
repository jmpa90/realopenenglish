/* The name of a phrase's audio file: a 53-bit hash of its English text, in base 36. One function for the page
   (window.YEAudioKey) and for the render pipeline (tools/audio/sentences.js requires it), so both always agree.
   Changing it, or the text of a phrase, makes a new file; old files are simply no longer asked for. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.YEAudioKey = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // "fun" on a word list and "Fun" at the start of a sentence are one recording.
  const norm = text => { const s = String(text).replace(/\s+/g, ' ').trim(); return s.slice(0, 1).toUpperCase() + s.slice(1); };
  // voice: 'a' (the default, af_heart) or 'b' (the second person of a conversation, am_michael): another file.
  return function audioKey(text, voice) {
    const s = (voice === 'b' ? '~b~' : '') + norm(text);
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36).padStart(11, '0');
  };
});
