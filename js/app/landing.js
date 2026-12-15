/* The landing screen and the intro animation.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Landing ----------
   Google refuses to sign in inside the browsers of WhatsApp, Instagram or Facebook (NO_GOOGLE, js/app/speech.js):
   there the button would end on Google's error page, in English, so it is not shown; the guest start is the only one.
   Nor in the app opened from its icon on an iPhone, where a sign-in coming back is not verified. */
/* The public topic pages (tools/site/topics.json) a newcomer or a search engine can open from here, in plain links. The
   landing is also index.html's first paint, word for word (js/shell.js; tests/shell.test.js compares the two). */
const LANDING_TOPICS = [['futbol', 'Fútbol'], ['formula-1', 'Fórmula 1'], ['cocina', 'Cocina'], ['musica-y-baile', 'Música y baile'],
  ['series-y-peliculas', 'Series y películas'], ['viajes', 'Viajes'], ['gatos-y-mascotas', 'Mascotas'], ['familia', 'Tu familia']];
views.landing = () => `
    <section class="hero">
      <span class="badge">Gratis · sin anuncios · hablas desde el primer día</span>
      <h1>Clases de inglés que tratan <em>de ti</em>.</h1>
      <p class="lead">Nos cuentas qué te gusta y tus clases se arman con eso: frases cortas y verdaderas sobre ti.</p>
      <div class="cta"><span class="peek" aria-hidden="true"><img src="assets/people/rosa.svg" alt="" width="88" height="106"></span><button class="btn btn-primary full" data-a="guest">Empezar ahora, sin cuenta</button></div>
      <p class="small soft">${ui.loginError ? 'No pudimos iniciar tu sesión. Inténtalo de nuevo.' : 'Es gratis. No pide tarjeta. Tu avance queda guardado en este teléfono o computador.'}</p>
      ${ui.google && !NO_GOOGLE ? '<p><button class="btn btn-ghost full" data-a="login">Continuar con Google</button></p><p class="small soft">Con una cuenta, tu avance te sigue en cualquier teléfono o computador.</p>' : ''}
      <p class="small soft" style="margin-top:1.2rem"><b>Así funciona</b>, en medio minuto:</p>
      <div class="intro-slot" id="introSlot"></div>
    </section>
    <div class="card stack">
      <div class="feat"><div class="ico" aria-hidden="true"><img src="assets/emoji/bullseye.svg" alt="" width="40" height="40"></div><div><b>Se trata de ti</b><div class="soft">Cada frase habla de ti: tu equipo, tu trabajo, tu gente.</div></div></div>
      <div class="feat"><div class="ico" aria-hidden="true"><img src="assets/emoji/speaking-head.svg" alt="" width="40" height="40"></div><div><b>Hablas en cada clase</b><div class="soft">Escuchas cada frase lento y normal, y la repites en voz alta. Nadie te pone nota.</div></div></div>
      <div class="feat"><div class="ico" aria-hidden="true"><img src="assets/emoji/headphone.svg" alt="" width="40" height="40"></div><div><b>Si quieres, conversas de verdad</b><div class="soft">Al terminar puedes conversar unos diez minutos por voz con un profesor automático que te pregunta por lo tuyo y usa tus frases, en una aplicación de otra empresa (ChatGPT). Es opcional: aquí te explicamos cómo.</div></div></div>
    </div>
    <section class="explore" aria-labelledby="exploreH">
      <h2 id="exploreH">Temas para empezar</h2>
      <ul class="chips">${LANDING_TOPICS.map(([slug, name]) => `<li><a class="chip" href="/temas/${slug}/">${name}</a></li>`).join('')}<li><a class="chip" href="/temas/">Ver todos los temas</a></li></ul>
      <p class="soft"><a href="/blog/">El blog</a>: consejos cortos para aprender inglés de adulto.</p>
    </section>
    <p><button class="btn btn-primary full" data-a="guest">Empezar ahora, sin cuenta</button></p>`;
/* The intro animation (intro/intro.js and intro.css, from the video/intro branch): only on this screen, and
   fetched after the page is up, so it never delays it. Its place is kept free meanwhile; if anything fails,
   the sample phrase takes it. */
const INTRO_FALLBACK = '<div class="card phrase" aria-hidden="true"><div class="es">Mi equipo favorito es Ferrari.</div><div class="en">My favorite team is Ferrari.</div><div class="say">mai FEI-vrit tiim is fe-RA-ri</div></div>';
let introFiles = null, intro = null;
const loadIntro = () => introFiles || (introFiles = new Promise((ok, no) => {
  const css = document.createElement('link'), js = document.createElement('script');
  let n = 0;
  css.rel = 'stylesheet'; css.href = 'intro/intro.css'; js.src = 'intro/intro.js'; js.async = true;
  css.onload = js.onload = () => { if (++n === 2) ok(); };
  css.onerror = js.onerror = no;
  document.head.append(css, js);
  setTimeout(no, 15000);
}));
afterRender.push(() => {
  if (intro) { try { intro.destroy(); } catch (e) {} intro = null; }
  if (!$('introSlot')) return;
  const fallback = () => { const s = $('introSlot'); if (s && !intro) { s.classList.add('plain'); s.innerHTML = INTRO_FALLBACK; } };
  loadIntro().then(() => {
    const s = $('introSlot');
    if (!s || intro) return;
    try { intro = window.YaEntendiIntro.mount(s); } catch (e) { intro = null; fallback(); }
  }, fallback);
});
A.login = () => { if (!C.cat) { ui.loginSoon = true; return; } if (ui.google) location.href = '/auth/google/start'; else A.guest(); };
/* A tap on index.html's first paint can come before the lessons are read (js/app/boot.js): it is kept, and boot starts
   the first run as soon as they are in. */
A.guest = () => { if (!C.cat) { ui.startSoon = true; return; } GUEST = true; startOnboarding(null, readLocal(SKEY)); };
