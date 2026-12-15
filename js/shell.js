/* The first paint (docs/landing-first-paint.md). index.html carries the landing as plain HTML, so a new visitor, a
   search engine, the card a chat draws for a link and a slow phone see the real page before any script of the app has arrived; the app
   then draws the same landing over it (js/app/landing.js) and takes it from there. This file, loaded in the head
   before the page is read, says what that first paint must not show:
   - data-boot="app": someone the app will not greet with the landing (a profile or a first run on this phone, a class
     left half-way, an account's cookie, the icon on the home screen, an address the app handles itself). They see
     «Cargando…» as before, never the landing for a moment before their own screen.
   - data-boot="nog": a browser where the landing has no «Continuar con Google» (js/app/speech.js, NO_GOOGLE: the
     browsers of WhatsApp, Instagram or Facebook, by js/pwa-logic.js, inAppBrowser; the icon on an iPhone).
   A file of its own, not an inline script: the Content-Security-Policy allows only the site's own scripts
   (docs/security-headers.md). It reads; it never writes anything to the phone. tests/shell.test.js keeps it in step. */
'use strict';
(function () {
  var flags = [], root = document.documentElement;
  var has = function (k) { try { var v = localStorage.getItem(k); return v != null && v !== '' && v !== 'null'; } catch (e) { return false; } };
  var standalone = false;
  try { standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) {}
  var ua = navigator.userAgent || '';
  var ios = /\b(iPhone|iPad|iPod)\b/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // The same test as js/pwa-logic.js, inAppBrowser (tests/shell.test.js compares them).
  var inApp = !standalone && (/\b(WhatsApp|Instagram|FBAN|FBAV|FBIOS|FB_IAB|FB4A|MicroMessenger|Line\/)/.test(ua)
    || (/\b(iPhone|iPad|iPod)\b/.test(ua) && /AppleWebKit/.test(ua) && !/Safari\//.test(ua)));
  if (has('roe-guest-v1') || has('ye-setup') || has('ye-lesson') || has('roe-acct-last') || /(^|;\s*)roe_logged_in=1/.test(document.cookie)
    || standalone || /[?&](semana|empezar|login)=/.test(location.search) || location.protocol === 'file:') flags.push('app');
  if (inApp || (ios && standalone)) flags.push('nog');
  if (flags.length) root.setAttribute('data-boot', flags.join(' '));
})();
