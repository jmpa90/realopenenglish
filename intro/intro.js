/* Ya Entendí intro: a 35 s silent explainer drawn live in the page. No dependencies, no requests.
   Usage: YaEntendiIntro.mount(element[, {autoplay: true}]) -> {play, pause, seek(seconds), beat(index), destroy}.
   Everything on screen is a function of one clock: each moving part is a paused-or-running Web Animation of the
   same 35 s length, so seek(t) is exact. Only transform and opacity are animated. Storyboard: ../storyboard-final.md */
(function (win) {
  'use strict';
  var RATE = 0.6, D = 35, EASE = 'cubic-bezier(.2,.7,.2,1)', POP = 'cubic-bezier(.3,1.6,.5,1)';

  /* Text from the product's own files (origin/main): content/lessons/formula1-1.json (p1, p4 and p5 with
     when = "on Sundays", who = "with my family"), content/catalogue.json (name_es), content/handoff.json (note
     labels), index.html (button, hint, paste box). Change it there first, then here. */
  var C = {
    title: 'La Fórmula 1 y yo', topic: 'Fórmula 1',
    es: 'Me gusta la Fórmula 1.', en: 'I like Formula 1.', say: 'ai laik FOR-miu-la uan',
    done: ['I like Formula 1.', 'I watch the races on Sundays.', 'I watch with my family.'],
    chips: ['Gatos y mascotas', 'Fórmula 1', 'Cocina', 'Fútbol', 'Música y baile', 'Series y películas', 'Familia'],
    button: 'Abrir mi clase en ChatGPT', hint: 'Se abre ChatGPT con tu clase ya escrita.',
    paste: 'Pega aquí el resumen de ChatGPT',
    note: ['RESUMEN DE CLASE', 'Frases bien: 1, 2, 4, 5', 'Frases por repasar: 3', 'Comentario: Muy buen comienzo.']
  };
  var STEPS = ['Cuentas qué te gusta', 'Escuchas, lees y hablas', 'Si quieres, sigues por voz', 'Un poco de inglés cada día'];
  var STEP_T = [[3.5, 6.5], [6.5, 13], [13, 25.5], [25.5, 30]];
  /* t0, eyebrow, caption, time of the still shown when stepping */
  var BEATS = [
    [0, '<span class="yei-brandless">Ya Entendí · </span>Gratis · en español · desde cero', 'Clases de inglés sobre lo que te gusta.', 3],
    [3.5, 'Paso 1 de 4', 'Cuentas qué te gusta, en español.', 6.3],
    [6.5, 'Paso 2 de 4', 'Escuchas la frase lento y lees cómo suena.', 9],
    [10, 'Paso 2 de 4', 'La dices en voz alta, a tu ritmo.', 12.8],
    [13, 'Paso 3 de 4', 'Si quieres, sigues por voz en ChatGPT, otra aplicación.', 16.3],
    [17, 'Paso 3 de 4', 'Un profesor automático te habla en español, sin apuro.', 21.3],
    [21.5, 'Paso 3 de 4', 'Al volver, cuentas aquí cómo te fue.', 25.3],
    [25.5, 'Paso 4 de 4', 'Un poco de inglés cada día: eso es lo que más ayuda.', 29.7],
    [30, '', 'Y un día, sin buscarlo…', 32.3],
    [32.5, '', '¡Ya entendí!', 34.2]
  ];
  var ALT = 'Animación sin sonido: así funciona Ya Entendí. Cuentas en español qué te gusta; escuchas una frase en ' +
    'inglés, lees cómo suena y la dices en voz alta; si quieres, sigues por voz con un profesor automático en ' +
    'ChatGPT, una aplicación de otra empresa, y cuentas aquí cómo te fue; anotas un poco de inglés cada día; y un día entiendes algo sin traducirlo.';

  /* ---------- drawing helpers ---------- */
  function at(x, y, w, h) { return 'left:' + x + 'px;top:' + y + 'px;' + (w ? 'width:' + w + 'px;' : '') + (h ? 'height:' + h + 'px;' : ''); }
  function bars(n, name, h) {
    var s = '<span class="yei-bars" data-a="' + name + '"' + (h ? ' style="height:' + h + 'px"' : '') + '>';
    while (n--) s += '<i></i>';
    return s + '</span>';
  }
  function tap(name) { return '<span class="yei-tap" data-a="' + name + '"></span>'; }
  /* Saying it aloud is a speech balloon (Lucide's message-circle, ISC, as on the page), not a microphone: a class does
     not listen unless the learner asks, and inside WhatsApp it cannot (tester round 3, p7). */
  var SAY = '<svg width="SZ" height="SZ" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/></svg>';
  var PLAY = '<svg width="11" height="11" viewBox="0 0 10 10"><path d="M2 1l7 4-7 4z" fill="currentColor"/></svg>';
  var catN = 0;
  /* The project's own avatar layers (orange cat, bow tie, microphone, light bulb): original simple shapes. */
  function cat(name, items) {
    var u = 'yei-c' + (++catN), F = '#f3a556', S = '#d87f35', M = '<g transform="matrix(-1 0 0 1 240 0)">';
    function both(s) { return s + M + s + '</g>'; }
    function layer(k, body) { return items.indexOf(k) < 0 ? '' : '<g' + (name ? ' data-a="' + name + '-' + k + '"' : '') + '>' + body + '</g>'; }
    var head = 'M120 50C160 50 188 76 188 110C188 146 158 168 120 168C82 168 52 146 52 110C52 76 80 50 120 50Z';
    var body = 'M46 244C48 196 78 150 120 150C162 150 192 196 194 244Z';
    return '<svg viewBox="0 0 240 240" focusable="false"><defs><clipPath id="' + u + 'h"><path d="' + head + '"/></clipPath>' +
      '<clipPath id="' + u + 'b"><path d="' + body + '"/></clipPath></defs><rect width="240" height="240" rx="52" fill="#f1e2c8"/>' +
      '<g fill="none" stroke="#17203a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' +
      both('<path d="M62 126L37 120M62 137L39 141" stroke-width="3"/><path d="M56 100L51 36Q50 27 58 31L110 58Z" fill="' + F + '"/><path d="M63 86L60 46L90 62Z" fill="#f7b7a8" stroke="none"/>') +
      '<path d="' + body + '" fill="' + F + '" stroke="none"/><g clip-path="url(#' + u + 'b)"><ellipse cx="120" cy="244" rx="34" ry="46" fill="#fff1dc" stroke="none"/>' +
      both('<path d="M52 214l15 4M49 232l15 3" stroke="' + S + '" stroke-width="7"/>') + '</g><path d="' + body + '"/>' +
      '<path d="' + head + '" fill="' + F + '" stroke="none"/><g clip-path="url(#' + u + 'h)"><path d="M120 48v22M103 52l3 17M137 52l-3 17" stroke="' + S + '" stroke-width="7"/>' +
      both('<path d="M50 106l17 3M51 123l16-1" stroke="' + S + '" stroke-width="7"/>') + '</g><path d="' + head + '"/>' +
      '<ellipse cx="120" cy="137" rx="25" ry="17" fill="#fff1dc" stroke="none"/>' +
      [96, 144].map(function (x) {
        return '<ellipse cx="' + x + '" cy="108" rx="10" ry="11" fill="#8fca7a" stroke-width="3"/><ellipse cx="' + x + '" cy="108" rx="4" ry="8" fill="#17203a" stroke="none"/><circle cx="' + (x - 3) + '" cy="104" r="2" fill="#fff" stroke="none"/>';
      }).join('') +
      '<path d="M113 124Q120 121 127 124Q125 131 120 132Q115 131 113 124Z" fill="#f08a80" stroke-width="3"/><path d="M120 132v5M120 137q-6 7-13 2M120 137q6 7 13 2" stroke-width="3"/>' +
      layer('b', '<path d="M118 187L92 172Q87 187 92 202Z" fill="#3557e0"/><path d="M122 187L148 172Q153 187 148 202Z" fill="#3557e0"/><rect x="112" y="179" width="16" height="16" rx="4" fill="#2f3d6e"/>') +
      layer('i', '<path d="M120 0v6M94 8l5 7M146 8l-5 7M80 30h8M160 30h-8" stroke-width="3"/><path d="M120 12C104 12 95 24 95 35C95 46 104 50 107 58H133C136 50 145 46 145 35C145 24 136 12 120 12Z" fill="#ffc94d"/><path d="M112 46l4-9 4 9 4-9 4 9" stroke-width="2.5"/><path d="M107 58H133V72Q120 66 107 72Z" fill="#c5cde3"/><path d="M107 65Q120 60 133 65" stroke-width="3"/>') +
      layer('m', '<g transform="rotate(10 190 190)"><path d="M183 176H199L196 238H186Z" fill="#2f3d6e"/><path d="M180 166H202V178H180Z" fill="#ff6b4a"/><circle cx="191" cy="150" r="18" fill="#c5cde3"/><path d="M175 146h32M177 156h28M185 133v34M197 133v34" stroke-width="2"/></g>' +
        '<path d="M165 218C164 208 167 203 172 203C175 203 177 205 177.5 207C178 203 180 200 182 200C184 200 186 203 186.5 207C187 205 189 203 192 203C197 203 200 208 199 218C198 225 191 229 182 229C173 229 166 225 165 218Z" fill="' + F + '"/><path d="M177.5 207v7M186.5 207v7" stroke-width="3"/>') +
      '</g></svg>';
  }
  function words(text, name) {
    return text.split(' ').map(function (w) { return '<span data-a="' + name + '">' + w + '</span>'; }).join(' ');
  }

  /* ---------- the picture: every part of every shot, stacked; the timeline decides what shows ---------- */
  function picture() {
    var rest = C.en.replace(/^I like/, ''), kick = 'Frase 1 · ' + C.title;
    var phrase = '<div class="yei-k" style="margin-left:44px">' + kick + '</div>' +
      '<div style="font-size:15px;color:var(--yei-ink2);margin-top:22px">' + C.es + '</div>' +
      '<div class="yei-en" style="font-size:26px;margin-top:2px;white-space:nowrap">' + C.en + '</div>';
    var dashes = '';
    for (var i = 0; i < 9; i++) { // nine dashes along the curve from "Me gusta" to "I like"
      var p = bez(i / 9 + .01), q = bez(i / 9 + .07);
      dashes += '<path data-a="dash" d="M' + p + 'L' + q + '"/>';
    }
    var days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'], st = ['d', 'd', '', 'd', 'now', '', ''];
    return '' +
      '<div class="yei-a" data-a="room" style="inset:0 -80px;background:linear-gradient(var(--yei-tgreen) 0 62%,var(--yei-paper) 62%)"></div>' +
      /* shot 1: poster */
      '<div class="yei-card" data-a="pc" style="' + at(18, 200, 354, 158) + 'padding:13px 16px">' +
        '<div class="yei-k">Tu clase 1 · ' + C.title + '</div>' +
        '<div class="yei-en" style="font-size:26px;margin-top:7px;white-space:nowrap"><span class="yei-mk" data-a="pc-lk">I like</span>' + rest + '</div>' +
        '<div class="yei-say" style="font-size:14.5px;margin-top:5px">Así suena: ' + C.say + '</div>' +
        '<div class="yei-row" style="margin-top:12px"><span class="yei-btn">' + PLAY + ' Lento</span><span class="yei-btn">' + PLAY + ' Normal</span><span class="yei-btn">' + SAY.replace(/SZ/g, 15) + ' Ya la dije</span></div></div>' +
      '<div class="yei-bub" data-a="pb" style="' + at(150, 34, 222) + 'font-size:17px;padding:10px 13px"><span class="yei-who">Tú, en español</span><span class="yei-ul">Me gusta</span> la ' + C.topic + '.</div>' +
      '<svg class="yei-a" style="left:0;top:0" width="390" height="372" fill="none" stroke="var(--yei-accent)" stroke-width="3" stroke-linecap="round">' + dashes + '<path data-a="dash" d="M71 186l7 12 7-12"/></svg>' +
      /* shot 2: step 1, what do you like */
      '<div class="yei-card" data-a="s2" style="' + at(18, 44, 354, 312) + 'padding:16px">' +
        '<div style="margin-left:44px"><div class="yei-k">Cuéntame de ti</div><div class="yei-h">¿Qué te gusta?</div></div>' +
        '<div class="yei-chips" style="margin-top:16px">' + C.chips.map(function (c) {
          return '<span class="yei-chip" data-a="chip">' + c + (c === C.topic ? '<span class="yei-sel" data-a="s2-sel">' + c + '</span>' + tap('s2-tap') : '') + '</span>';
        }).join('') + '<span class="yei-chip yei-dash" data-a="chip">otra cosa…</span></div>' +
        '<div class="yei-ok" data-a="s2-strip" style="left:14px;right:14px;bottom:14px;font-size:14px;color:var(--yei-ink)"><span class="yei-k">Tu clase de hoy</span><br>' + C.title + '</div></div>' +
      /* shots 3a and 3b: step 2, one phrase card */
      '<div class="yei-card" data-a="s3" style="' + at(18, 44, 354, 312) + 'padding:16px">' + phrase +
        '<div class="yei-a" data-a="s3a" style="inset:0">' +
          '<div class="yei-a" style="left:16px;right:16px;top:124px;background:#E8ECFA;border-radius:8px;padding:8px 11px"><div class="yei-k" style="color:var(--yei-focus)">Así suena</div>' +
          '<div class="yei-say" style="font-size:20px;white-space:nowrap">' + C.say.split(/([ -])/).map(function (w) {
            return /[ -]/.test(w) ? w : '<span class="yei-syl">' + w + '<b data-a="syl">' + w + '</b></span>';
          }).join('') + '</div></div>' +
          '<div class="yei-row yei-a" style="left:16px;right:16px;bottom:16px;gap:10px"><span class="yei-btn yei-dark" style="flex:1;padding:10px">' + PLAY + ' Lento <span style="color:var(--yei-marker)">' + bars(6, 'lento') + '</span></span>' +
          '<span class="yei-btn" style="flex:1;padding:10px">' + PLAY + ' Normal</span></div></div>' +
        '<div class="yei-a" data-a="s3b" style="inset:0">' +
          '<div class="yei-say yei-a" style="left:16px;top:120px;font-size:16px">' + C.say + '</div>' +
          '<div class="yei-a" style="left:28px;top:164px"><div class="yei-mic">' + SAY.replace(/SZ/g, 30) + '</div><span class="yei-ring" data-a="ring"></span></div>' +
          '<div class="yei-a" style="left:124px;top:176px"><div style="font-size:17px;font-weight:800">Ahora dilo tú</div><span style="color:var(--yei-accent)">' + bars(11, 'me3', 18) + '</span></div>' +
          '<div class="yei-ok" data-a="s3-ok" style="left:16px;right:16px;bottom:16px">✓ Lo dijiste en voz alta</div></div></div>' +
      /* shot 4: step 3, the hand-off */
      '<div class="yei-card" data-a="s4" style="' + at(18, 44, 318, 312) + 'padding:16px">' +
        '<div class="yei-k" style="margin-left:44px">Ya puedes decir</div><div style="margin-top:20px;display:grid;gap:7px">' +
        C.done.map(function (p) { return '<div class="yei-en" style="font-size:17px"><span class="yei-tick" data-a="tick">✓</span> ' + p + '</div>'; }).join('') + '</div>' +
        '<div class="yei-a" style="left:14px;right:14px;bottom:13px"><div class="yei-btn yei-go">' + C.button + tap('s4-tap') + '</div>' +
        '<div style="font-size:12px;color:var(--yei-ink2);margin-top:7px;line-height:1.35">' + C.hint + '<br><b style="color:var(--yei-ink)">Necesitas una cuenta de ChatGPT.</b></div></div></div>' +
      '<div class="yei-a" data-a="sl" style="' + at(-80, 0, 96, 372) + 'background:var(--yei-sheet);border-right:2px solid var(--yei-ink)"></div>' +
      /* shot 6: the site card the note comes back to */
      '<div class="yei-card" data-a="s6" style="' + at(18, 74, 196, 282) + 'padding:12px"><div class="yei-k" style="margin-left:42px;line-height:26px">Tu clase 1</div>' +
        '<div style="margin-top:8px;border:2px dashed var(--yei-rule);border-radius:8px;padding:10px;font-size:12.5px;color:var(--yei-ink2);height:104px">' + C.paste + '</div>' +
        '<div class="yei-ok" data-a="s6-ok" style="left:10px;right:10px;bottom:10px;font-size:12.5px"><span class="yei-k">Con profe</span><br>La frase 3 vuelve en tu repaso.</div></div>' +
      /* shots 4 to 6: "another app", a darker surface */
      '<div class="yei-a" data-a="pan" style="' + at(16, 0, 454, 372) + 'background:var(--yei-else)">' +
        '<div class="yei-a" data-a="pan5" style="inset:0"><div class="yei-tag" style="left:14px;top:12px">En ChatGPT · por voz</div><div class="yei-tag yei-tag2" style="left:14px;top:40px">Con tu propia cuenta</div>' +
          '<div class="yei-a" data-a="b1" style="' + at(0, 76, 374, 40) + '"><div class="yei-av yei-a" style="right:14px;top:0;width:38px;height:38px">' + cat('', 'b') + '</div><div class="yei-bub yei-me" style="right:62px;top:2px">Hola, profe ' + bars(5, 'v1', 12) + '</div></div>' +
          '<div class="yei-a" data-a="b2" style="' + at(0, 122, 374, 80) + '"><div class="yei-voice" style="left:12px;top:8px">' + bars(4, 'v2') + '</div><div class="yei-bub" style="left:54px;top:0;width:256px"><span class="yei-who">Tu profe</span>Hola, Ale. ¿Cómo dices «me gusta la Fórmula 1»?</div></div>' +
          '<div class="yei-a" data-a="b3" style="' + at(0, 214, 374, 40) + '"><div class="yei-av yei-a" style="right:14px;top:0;width:38px;height:38px">' + cat('', 'b') + '</div><div class="yei-bub yei-me" style="right:62px;top:2px"><span class="yei-en" style="font-size:15px">' + C.en + '</span> ' + bars(5, 'v3', 12) + '</div></div>' +
          '<div class="yei-a" data-a="b4" style="' + at(0, 268, 374, 60) + '"><div class="yei-voice" style="left:12px;top:4px">' + bars(4, 'v4') + '</div><div class="yei-bub" style="left:54px;top:0;max-width:256px"><span class="yei-who">Tu profe</span>¡Muy bien! Vamos con la siguiente.</div></div></div>' +
        '<div class="yei-a" data-a="pan6" style="inset:0"><div class="yei-tag" style="left:14px;top:86px">En ChatGPT</div>' +
          '<div class="yei-a" style="left:22px;top:114px;font-size:13px;font-weight:800;color:var(--yei-marker)">copias y pegas</div>' +
          '<svg class="yei-a" style="left:0;top:132px" width="160" height="20" fill="none" stroke="var(--yei-marker)" stroke-width="3.5" stroke-linecap="round"><path d="M150 10H8M18 3L7 10l11 7"/></svg>' +
          '<div class="yei-voice" style="left:104px;top:318px">' + bars(4, 'v6') + '</div></div></div>' +
      '<div class="yei-note" data-a="note" style="' + at(214, 160, 172) + '"><b>' + C.note[0] + '</b>' + C.note.slice(1).join('<br>') + '</div>' +
      /* shot 7: step 4, the daily log */
      '<div class="yei-card" data-a="s7" style="' + at(18, 74, 354, 282) + 'padding:14px 16px"><div class="yei-k" style="margin-left:42px;line-height:20px">Tu semana</div>' +
        '<div style="display:flex;justify-content:space-between;margin-top:12px">' + days.map(function (d, i) {
          return '<div class="yei-day">' + d + '<span class="' + (st[i] === 'd' ? 'yei-d' : st[i] ? 'yei-now' : '') + '">' + (st[i] === 'd' ? '✓' : '') + (st[i] === 'now' ? '<i data-a="today">✓</i>' : '') + '</span></div>';
        }).join('') + '</div>' +
        '<div class="yei-q" style="margin-top:22px">¿Qué escuchaste hoy?</div><div class="yei-row" style="margin-top:7px">' + ['Canción', 'Video', 'Juego', 'Charla'].map(function (t) {
          return '<span class="yei-chip" style="flex:1;border-radius:8px;padding:8px 0">' + t + (t === 'Video' ? '<span class="yei-sel" data-a="s7-v">' + t + '</span>' + tap('s7-vt') : '') + '</span>';
        }).join('') + '</div>' +
        '<div class="yei-q" style="margin-top:20px">¿Cuánto entendiste?</div><div class="yei-row" style="margin-top:7px">' + ['Nada', 'Algo', 'Mucho'].map(function (t) {
          return '<span class="yei-chip" style="flex:1">' + t + (t === 'Algo' ? '<span class="yei-sel" data-a="s7-a">' + t + '</span>' + tap('s7-at') : '') + '</span>';
        }).join('') + '</div></div>' +
      '<div class="yei-tag" data-a="wk" style="right:18px;top:14px">Semana <span class="yei-n"><b data-a="wk1">1</b><b data-a="wk2">2</b><b data-a="wk3">3</b></span></div>' +
      /* shot 8: the moment */
      '<div class="yei-a" data-a="tv" style="' + at(274, 168, 96, 84) + '"><div class="yei-a" style="inset:0 0 16px;background:var(--yei-ink);border-radius:8px"></div><div class="yei-a" style="inset:7px 7px 23px;background:#3A4A78;border-radius:4px"></div><div class="yei-a" style="left:36px;bottom:0;width:24px;height:16px;background:var(--yei-ink)"></div></div>' +
      '<div class="yei-bub" data-a="tvb" style="' + at(22, 46, 300, 96) + 'border-radius:18px;padding:0">' +
        '<svg class="yei-a" style="left:236px;top:88px" width="60" height="40"><path d="M36 2L58 34L4 2" fill="var(--yei-sheet)" stroke="var(--yei-ink)" stroke-width="2" stroke-linejoin="round"/><path d="M5 1H36" stroke="var(--yei-sheet)" stroke-width="3"/></svg>' +
        '<div class="yei-blur yei-a" style="left:16px;top:10px">' + words('so what do you think,', 'w') + '</div>' +
        '<div class="yei-a" style="left:14px;top:34px;display:flex;align-items:baseline;gap:8px"><span style="position:relative"><span class="yei-en yei-mk" data-a="tv-lk" style="font-size:18.2px;visibility:hidden;white-space:nowrap">I like</span><span class="yei-blur yei-a" data-a="tv-lkb" style="left:2px;top:1px">I like</span></span><span class="yei-blur">' + words('the way they do it', 'w') + '</span></div>' +
        '<div class="yei-blur yei-a" style="left:16px;top:62px">' + words('every single time, right?', 'w') + '</div></div>' +
      '<div class="yei-ok" data-a="ok8" style="left:22px;right:22px;bottom:10px;text-align:center">✓ Momento guardado: «Entendí algo sin traducirlo»</div>' +
      '<div class="yei-hero" data-a="hero" style="width:170px;height:170px">' + cat('hero', 'bim') + '</div>' +
      '<div class="yei-badge" data-a="bd" style="' + at(14, 12, 54, 54) + '">' + cat('bd', 'bm') + '</div>' +
      '<span class="yei-fly yei-en yei-mk" data-a="fly" style="font-size:26px">I like<i data-a="fly-ring"></i></span>';
  }
  function bez(t) { // the arrow of shot 1: from under "Me gusta" (196,96) down to "I like" (78,196)
    var u = 1 - t, P = [[196, 98], [196, 150], [86, 136], [78, 194]];
    return [0, 1].map(function (k) {
      return (u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]).toFixed(1);
    }).join(' ');
  }

  function shell() {
    var caps = BEATS.map(function (b, i) {
      return '<li class="yei-cap' + (i === 9 ? ' yei-big' : '') + '" data-a="cap"><span class="yei-eye">' + b[1] + '</span><span class="yei-txt">' + b[2] + '</span></li>';
    }).join('');
    var ico = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    return '<figure class="yei" role="group" aria-label="' + ALT + '">' +
      '<div class="yei-stage"><div class="yei-pic" aria-hidden="true"><div class="yei-in">' + picture() + '</div></div>' +
      '<div class="yei-band"><div class="yei-brand" aria-hidden="true">Ya Entendí<small>gratis</small></div>' +
      '<ol class="yei-steps" aria-hidden="true">' + STEPS.map(function (s, i) {
        return '<li data-a="step"><span class="yei-num">' + (i + 1) + '<i data-a="step-on">' + (i + 1) + '</i><i data-a="step-done">✓</i></span>' + s + '</li>';
      }).join('') + '</ol><ol class="yei-caps">' + caps + '</ol>' +
      '<div class="yei-rail" aria-hidden="true">' + STEPS.map(function () { return '<span><i data-a="rail-on"></i><i data-a="rail-done"></i></span>'; }).join('') + '</div></div></div>' +
      '<div class="yei-prog">' + BEATS.map(function (b, i) {
        return '<button type="button" class="yei-seg" tabindex="-1" aria-hidden="true" data-beat="' + i + '" style="flex-grow:' + (((BEATS[i + 1] || [D])[0] - b[0]) * 2) + '"><span><i data-a="seg"></i></span></button>';
      }).join('') + '</div>' +
      '<div class="yei-ctl"><button type="button" class="yei-b yei-play"></button><span class="yei-hint">Ver paso a paso</span>' +
      '<button type="button" class="yei-b yei-ico yei-re" aria-label="Ver desde el inicio">' + ico('M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5') + '</button>' +
      '<button type="button" class="yei-b yei-ico yei-prev" aria-label="Paso anterior">' + ico('M15 5l-7 7 7 7') + '</button>' +
      '<button type="button" class="yei-b yei-next" aria-label="Paso siguiente">Siguiente ' + ico('M9 5l7 7-7 7') + '</button>' +
      '<span class="yei-pos" aria-hidden="true"></span></div><p class="yei-sr" aria-live="polite"></p></figure>';
  }

  /* ---------- mount ---------- */
  function mount(host, opts) {
    opts = opts || {};
    host.innerHTML = shell();
    var root = host.firstChild, pic = root.querySelector('.yei-pic'), inner = root.querySelector('.yei-in');
    var playB = root.querySelector('.yei-play'), pos = root.querySelector('.yei-pos'), live = root.querySelector('.yei-sr');
    var anims = [], flyAnim = null, can = !!inner.animate;
    var $ = function (n) { return root.querySelector('[data-a="' + n + '"]'); };
    var $$ = function (n) { return [].slice.call(root.querySelectorAll('[data-a="' + n + '"]')); };

    /* K(element, base state, [[start, duration, change, easing], ...]): one animation that holds each state until
       the next change. State: o opacity, x y px, s scale, sx sy axis scale, r degrees. */
    function frames(el, base, steps) {
      var st = { o: 1, x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0 }, k, moves = false, kf = [], end = 0;
      for (k in base) st[k] = base[k];
      [base].concat(steps.map(function (p) { return p[2]; })).forEach(function (o) { for (var j in o) if (j !== 'o') moves = true; });
      function fr(t, ease) {
        var f = { offset: Math.min(1, t / D), opacity: st.o, easing: ease || 'linear' };
        if (moves) f.transform = 'translate(' + st.x + 'px,' + st.y + 'px) rotate(' + st.r + 'deg) scale(' + st.s * st.sx + ',' + st.s * st.sy + ')';
        kf.push(f);
      }
      fr(0);
      steps.forEach(function (p) {
        var t = Math.max(p[0], end);
        fr(t, p[3] || EASE);
        for (var j in p[2]) st[j] = p[2][j];
        end = Math.min(D, t + p[1]);
        fr(end);
      });
      fr(D);
      return kf;
    }
    function K(el, base, steps) {
      if (typeof el === 'string') el = $(el);
      var a = el.animate(frames(el, base, steps), { duration: D * 1000, iterations: Infinity, fill: 'both' });
      a.pause();
      a.playbackRate = RATE;   // slower than drawn: a slow reader gets time for each caption
      anims.push(a);
      return a;
    }
    function wobble(name, a, b, seed) { // sound bars: moving only between a and b
      $$(name).forEach(function (bar) {
        [].forEach.call(bar.children, function (i, n) {
          var steps = [], t, k = 0;
          for (t = a; t < b - .2; t += .2) steps.push([t, .2, { sy: .3 + .7 * Math.abs(Math.sin(n * 1.7 + (k++) * 2.3 + seed)) }, 'ease-in-out']);
          steps.push([b - .2, .2, { sy: .35 }]);
          K(i, { sy: .35 }, steps);
        });
      });
    }
    function tapAt(name, t) { K(name, { o: 0, s: 1.6 }, [[t, .25, { o: 1, s: 1 }], [t + .35, .25, { o: 0, s: .6 }], [t + 1, 0, { s: 1.6 }]]); }

    function timeline() {
      var H = { o: 0 };
      /* shot 1, and the return to it at the end of the loop */
      K('pb', {}, [[3.5, .4, { o: 0, y: 40 }], [30, 0, { y: 0 }], [34.5, .5, { o: 1 }]]);
      K('pc', {}, [[3.5, .4, { o: 0, y: 60 }], [30, 0, { y: 0 }], [34.4, .4, { o: 1 }]]);
      $$('dash').forEach(function (d, i) { K(d, H, [[.6 + i * .06, .08, { o: 1 }], [3.5, .3, H]]); });
      K('hero', { x: 18, y: 18, s: .694 }, [[3.5, .4, { o: 0, y: 76 }], [29.9, 0, { x: 14, y: 12, s: .318 }], [30, .5, { o: 1, x: 70, y: 152, s: 1 }],
        [31.35, .15, { y: 143 }], [31.5, .25, { y: 152 }], [34.4, .6, { x: 18, y: 18, s: .694 }]]);
      K('hero-b', H, [[29.9, 0, { o: 1 }], [34.4, .4, H]]);
      K('hero-m', H, [[29.9, 0, { o: 1 }], [34.4, .4, H]]);
      K('hero-i', { o: 0, y: -40 }, [[32.5, .3, { o: 1, y: 0 }, POP], [34.4, .4, H], [34.9, 0, { y: -40 }]]);
      /* the "you" badge and its keepsakes */
      K('bd', H, [[3.6, .3, { o: 1 }], [17, .3, H], [21.7, .3, { o: 1 }], [29.9, .2, H]]);
      K('bd-b', { o: 0, y: -40 }, [[13.1, .35, { o: 1, y: 0 }, POP], [31, 0, { o: 0, y: -40 }]]);
      K('bd-m', { o: 0, y: -40 }, [[24.6, .35, { o: 1, y: 0 }, POP], [31, 0, { o: 0, y: -40 }]]);
      /* shot 2 */
      K('s2', { o: 0, y: 60 }, [[3.5, .4, { o: 1, y: 0 }], [6.8, 0, H], [7, 0, { y: 60 }]]);
      $$('chip').forEach(function (c, i) { K(c, H, [[3.8 + i * .06, .15, { o: 1 }]]); });
      tapAt('s2-tap', 4.6);
      K('s2-sel', H, [[4.9, .15, { o: 1 }]]);
      K('s2-strip', { o: 0, y: 16 }, [[5.3, .35, { o: 1, y: 0 }]]);
      /* shots 3a, 3b */
      K('s3', H, [[6.5, .3, { o: 1 }], [13, .3, H]]);
      K('s3a', {}, [[10, .25, H], [14, 0, { o: 1 }]]);
      K('s3b', H, [[10, .25, { o: 1 }], [14, 0, H]]);
      $$('syl').forEach(function (s, i) { K(s, H, [[7.2 + i * .42, .08, { o: 1 }], [7.56 + i * .42, .08, H]]); });
      wobble('lento', 7, 9.9, 0);
      K('ring', { o: 0, s: 1 }, [[10.4, .1, { o: .8 }], [10.5, .7, { o: 0, s: 1.7 }], [11.2, 0, { s: 1 }], [11.25, .1, { o: .8 }], [11.35, .7, { o: 0, s: 1.7 }], [12.1, 0, { s: 1 }]]);
      wobble('me3', 10.5, 11.9, 1);
      K('s3-ok', H, [[12, .3, { o: 1 }]]);
      /* shot 4 and the push into the other app */
      K('s4', H, [[13, .3, { o: 1 }], [17, .5, { x: -340 }], [17.5, 0, H], [18, 0, { x: 0 }]]);
      $$('tick').forEach(function (s, i) { K(s, H, [[13.5 + i * .3, .15, { o: 1 }]]); });
      tapAt('s4-tap', 15.5);
      K('pan', { o: 0, x: 330 }, [[13, .3, { o: 1 }], [17, .5, { x: 0 }], [21.5, .5, { x: 210 }], [25.5, .3, { x: 380, o: 0 }], [26, 0, { x: 330 }]]);
      K('sl', H, [[17.2, .3, { o: 1 }], [21.5, .2, H]]);
      /* shot 5 */
      K('pan5', H, [[17, .4, { o: 1 }], [21.5, .25, H]]);
      [[17.5, 18.3], [18.4, 19.9], [20, 20.7], [20.8, 21.4]].forEach(function (b, i) {
        K('b' + (i + 1), { o: 0, y: 10 }, [[b[0], .25, { o: 1, y: 0 }]]);
        wobble('v' + (i + 1), b[0] + .1, b[1], i);
      });
      /* shot 6 */
      K('pan6', H, [[21.9, .3, { o: 1 }], [26, 0, H]]);
      K('s6', { o: 0, x: -230 }, [[21.5, .5, { o: 1, x: 0 }], [25.5, .3, H], [26, 0, { x: -230 }]]);
      K('note', { o: 0, r: -3 }, [[22.1, .3, { o: 1 }], [22.8, 1.2, { x: -184, y: -40, r: -1 }, 'ease-in-out'], [25.5, .3, H], [26, 0, { x: 0, y: 0, r: -3 }]]);
      K('s6-ok', H, [[24.3, .3, { o: 1 }]]);
      /* shot 7 */
      K('s7', H, [[25.5, .3, { o: 1 }], [30, .4, { o: 0, y: 80 }], [30.5, 0, { y: 0 }]]);
      K('wk', H, [[25.6, .3, { o: 1 }], [34.4, .4, H]]);
      K('wk1', {}, [[26.3, .12, H]]);
      K('wk2', H, [[26.3, .12, { o: 1 }], [27, .12, H]]);
      K('wk3', H, [[27, .12, { o: 1 }]]);
      tapAt('s7-vt', 27.5); K('s7-v', H, [[27.8, .15, { o: 1 }]]);
      tapAt('s7-at', 28.4); K('s7-a', H, [[28.7, .15, { o: 1 }]]);
      K('today', H, [[29.1, .3, { o: 1 }]]);
      /* shot 8 */
      K('room', H, [[30, .4, { o: 1 }], [34.4, .5, H]]);
      K('tv', { o: 0, x: 130 }, [[30, .5, { o: 1, x: 0 }], [34.4, .4, H], [34.9, 0, { x: 130 }]]);
      K('tvb', H, [[30.4, .3, { o: 1 }], [34.4, .3, H]]);
      $$('w').forEach(function (w, i) { K(w, H, [[30.6 + (i < 5 ? i : i + 1) * .06, .1, { o: 1 }]]); });
      K('tv-lkb', H, [[30.9, .1, { o: 1 }], [31.3, .25, H]]);
      K('fly-ring', { o: 0, s: 1.3 }, [[31.4, .25, { o: 1, s: 1 }], [32.7, .3, H], [33.2, 0, { s: 1.3 }]]);
      K('ok8', { o: 0, y: 10 }, [[32.9, .3, { o: 1, y: 0 }], [34.4, .3, H], [34.8, 0, { y: 10 }]]);
      /* captions (150 ms cross-fade), step rail, step list, progress */
      $$('cap').forEach(function (c, i) {
        var t0 = BEATS[i][0], t1 = i < 9 ? BEATS[i + 1][0] : 34.5;
        if (i) K(c, H, [[t0, .15, { o: 1 }], [t1 - .15, .15, H]]);
        else K(c, {}, [[t1 - .15, .15, H], [34.5, .3, { o: 1 }]]);
      });
      STEP_T.forEach(function (s, i) {
        var on = [[s[0], .2, { o: 1 }], [s[1], .2, H]], done = [[s[1], .2, { o: 1 }], [34.4, .4, H]];
        K($$('rail-on')[i], H, on); K($$('rail-done')[i], H, done);
        K($$('step-on')[i], H, on); K($$('step-done')[i], H, done);
        K($$('step')[i], { o: .6 }, [[s[0], .2, { o: 1 }], [34.4, .4, { o: .6 }]]);
      });
      $$('seg').forEach(function (g, i) {
        var t0 = BEATS[i][0], t1 = (BEATS[i + 1] || [D])[0];
        K(g, { sx: 0 }, [[t0, t1 - t0, { sx: 1 }, 'linear'], [D, 0, { sx: 0 }]]);
      });
      fly();
    }
    /* The sharp "I like" that the viewer catches in the TV's speech and that flies back into the class card.
       Both ends are measured, so it lands on the card's own words whatever font the page uses. */
    function fly() {
      var t = now(), r = inner.getBoundingClientRect(), k = r.width / 390 || 1, i;
      if (flyAnim) { i = anims.indexOf(flyAnim); flyAnim.cancel(); anims.splice(i, 1); flyAnim = null; }
      anims.forEach(function (a) { a.currentTime = 0; }); // measure in the poster state: nothing is displaced at t = 0
      var A = $('tv-lk').getBoundingClientRect(), B = $('pc-lk').getBoundingClientRect();
      var a = { x: (A.left - r.left) / k, y: (A.top - r.top) / k, s: .7 }, b = { x: (B.left - r.left) / k, y: (B.top - r.top) / k, s: 1 };
      flyAnim = K('fly', { o: 0, x: b.x, y: b.y }, [[30, 0, a], [31.3, .25, { o: 1 }], [34.4, .5, b, 'ease-in-out'], [34.9, .1, { o: 0 }]]);
      seek(t);
      if (playing) flyAnim.play();
    }

    /* ---------- clock ---------- */
    var playing = false, userPaused = !!opts.paused, started = false, visible = false, pausedAt = 0, timer = 0, beatNow = -1;
    var mq = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    var saver = win.navigator.connection && win.navigator.connection.saveData;
    var auto = opts.autoplay !== false && !saver;
    function reduced() { return mq.matches || !can; }
    function now() { return anims.length ? ((anims[0].currentTime || 0) / 1000) % D : 0; }
    function beatOf(t) { for (var i = 9; i > 0; i--) if (t >= BEATS[i][0]) return i; return 0; }
    function seek(t) {
      t = Math.max(0, Math.min(D - .01, +t || 0));
      anims.forEach(function (a) { a.currentTime = t * 1000; });
      ui();
    }
    var lastT = 0;
    function ui() {
      var t = now(), i = beatOf(t);
      if (playing && t + 1 < lastT) { lastT = 0; run(false); seek(0); return; }   // one pass, then it rests on its first frame
      lastT = playing ? t : 0;
      playB.textContent = playing ? 'Pausar' : started || !saver ? 'Reproducir' : 'Ver cómo funciona';
      if (i !== beatNow) { beatNow = i; pos.textContent = (i + 1) + ' / 10'; }
    }
    function run(on) {
      if (on === playing || (on && reduced())) return ui();
      playing = on;
      var t = now();
      if (on && pausedAt && Date.now() - pausedAt > 30000) t = 0; // after a long pause, start from frame 1
      anims.forEach(function (a) { a.currentTime = t * 1000; if (on) a.play(); else a.pause(); });
      if (on) started = true; else pausedAt = Date.now();
      clearInterval(timer);
      if (on) timer = setInterval(ui, 250);
      root.classList.toggle('yei-paused', !on);
      ui();
    }
    function sync() { run(auto && !userPaused && visible && !document.hidden && !reduced()); }
    function play() { userPaused = false; auto = true; if (reduced()) return; visible = true; run(!document.hidden); }
    function pause() { userPaused = true; run(false); }
    function beat(i, say) {
      i = (i + 10) % 10;
      pause();
      seek(BEATS[i][3]);
      if (say) live.textContent = 'Paso ' + (i + 1) + ' de 10. ' + BEATS[i][2];
    }
    function fit() { // the picture is drawn once at 390 x 372 and scaled to its box
      var w = pic.clientWidth, h = pic.clientHeight, k = Math.min(w / 390, h / 372);
      if (k > 0) inner.style.transform = 'translate(' + ((w - 390 * k) / 2).toFixed(1) + 'px,' + ((h - 372 * k) / 2).toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
    }
    function mode() { root.classList.toggle('yei-reduced', reduced()); if (reduced()) { run(false); if (!started && can) seek(BEATS[0][3]); } else sync(); }

    fit();
    if (can) timeline();
    var ro = win.ResizeObserver ? new ResizeObserver(fit) : null, io = null;
    if (ro) ro.observe(pic); else win.addEventListener('resize', fit);
    if (win.IntersectionObserver) {
      io = new IntersectionObserver(function (e) { visible = e[e.length - 1].intersectionRatio >= .5; sync(); }, { threshold: [0, .5, 1] });
      io.observe(pic);
    } else visible = true;
    function onVis() { sync(); }
    document.addEventListener('visibilitychange', onVis);
    if (mq.addEventListener) mq.addEventListener('change', mode);
    if (document.fonts && document.fonts.ready && can) document.fonts.ready.then(function () { if (anims.length) fly(); });
    function toggle() { if (playing) pause(); else play(); }
    playB.addEventListener('click', toggle);
    pic.addEventListener('click', function () { if (reduced()) beat(beatNow + 1, true); else toggle(); });
    root.querySelector('.yei-re').addEventListener('click', function () { seek(reduced() ? BEATS[0][3] : 0); pausedAt = 0; if (!reduced()) play(); });
    root.querySelector('.yei-prev').addEventListener('click', function () { beat(beatNow - 1, true); });
    root.querySelector('.yei-next').addEventListener('click', function () { beat(beatNow + 1, true); });
    root.querySelector('.yei-prog').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.yei-seg') : null;
      if (b) beat(+b.getAttribute('data-beat'));
    });
    mode();
    ui();

    return {
      play: play, pause: pause, seek: function (t) { pause(); seek(t); }, beat: beat,
      get time() { return now(); }, get playing() { return playing; }, duration: D, beats: BEATS.length,
      destroy: function () {
        clearInterval(timer);
        anims.forEach(function (a) { a.cancel(); });
        anims = [];
        if (ro) ro.disconnect(); else win.removeEventListener('resize', fit);
        if (io) io.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        if (mq.removeEventListener) mq.removeEventListener('change', mode);
        host.innerHTML = '';
      }
    };
  }

  win.YaEntendiIntro = { mount: mount };
  function autoMount() { [].forEach.call(document.querySelectorAll('[data-yei-intro]'), function (el) { if (!el.yeiIntro) el.yeiIntro = mount(el); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount); else autoMount();
})(window);
