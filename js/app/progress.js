/* "Mis frases" («Mi avance» became «Mi bitácora»: js/app/album.js).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Mis frases ---------- */
/* By week, each a section that opens and closes; the week of the last class is open (tester army, A-22: one list of 110
   phrases at week 5, 25.8 screens, with nothing to find a week by). Open or closed stays as the learner left it while
   the page is open (ui.frOpen). */
views.frases = () => {
  const blocks = user.classes.map((c, ci) => ({ c, info: classInfo(ci) })).filter(x => x.info.lesson && x.info.lesson.kind === 'lesson' && x.info.phrases.length);
  const weeks = [...new Set(blocks.map(b => L.unitOf(b.info.n)))], last = weeks[weeks.length - 1], was = ui.frOpen || {};
  const head = b => { const w = L.unitOf(b.info.n); return `<details class="frweek" data-w="${w}" ${(w in was ? was[w] : w === last) ? 'open' : ''}><summary class="chapter"><b>Semana ${w}</b> <span class="soft">«${esc(L.UNIT_NAMES[w - 1] || '')}»</span></summary>`; };
  return `<h2 class="q">Mis frases</h2><p class="soft">Todo lo que ya sabes decir de ti. Escucharlas y repetirlas cuenta como tu inglés de hoy.</p>
      ${blocks.length ? blocks.map((b, i) => `${i === 0 ? head(b) : L.unitOf(blocks[i - 1].info.n) !== L.unitOf(b.info.n) ? '</details>' + head(b) : ''}<div class="card"><p class="small soft">${classTag(b.c.lesson)}</p>
        ${b.info.phrases.map(p => `<div class="line"><button class="play" data-a="playMine" data-t="${esc(p.en)}" aria-label="Escuchar: ${esc(p.en)}">${icon('volume-2')}</button><div><div class="es">${esc(p.es)}</div><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div></div>`).join('')}</div>`).join('')
      + '</details>' : '<div class="card"><p class="soft">Aquí van a aparecer tus frases después de tu primera clase.</p></div>'}`;
};
document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('frweek')) (ui.frOpen = ui.frOpen || {})[d.dataset.w] = d.open; }, true);
A.playMine = el => { sayEn(el.dataset.t, 'both'); if (L.addLog(user, today(), 'phrases')) save(); };

// A checkpoint in words. Never a count: what was not understood by ear comes back in the daily review. It says what was
// asked: Tu minuto hears three of its six phrases and asks the other three from memory (tester A-20: «todas tus frases»
// and «las dijiste todas de memoria» said more than happened).
const CP_NUM = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
const cpThose = n => (n === 1 ? 'la' : 'las' + (CP_NUM[n] ? ' ' + CP_NUM[n] : ''));
const cpLine = r => (!r || !r.of ? '' : r.heard >= r.of ? `Entendiste de oído ${cpThose(r.of)} ${r.of === 1 ? 'frase' : 'frases'} que escuchaste, sin ver el español.`
  : r.heard > 0 ? 'Ya entiendes varias de tus frases sin ver el español.' : 'Esta vez necesitaste ver el español, y está bien.');
// What was said from memory, when all of it was: «Y dijiste de memoria las tres que te pregunté.» (js/player-end.js)
const cpSaid = rof => `Y dijiste de memoria ${cpThose(rof)} que te pregunté.`;
