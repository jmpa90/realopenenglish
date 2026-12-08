/* "Mis frases" («Mi avance» became «Mi bitácora»: js/app/album.js).
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
/* ---------- Mis frases ---------- */
views.frases = () => {
  const blocks = user.classes.map((c, ci) => ({ c, info: classInfo(ci) })).filter(x => x.info.lesson && x.info.lesson.kind === 'lesson' && x.info.phrases.length);
  return `<h2 class="q">Mis frases</h2><p class="soft">Todo lo que ya sabes decir de ti. Escucharlas y repetirlas cuenta como tu inglés de hoy.</p>
      ${blocks.length ? blocks.map((b, i) => `${i === 0 || L.unitOf(blocks[i - 1].info.n) !== L.unitOf(b.info.n) ? `<p class="chapter"><b>Semana ${L.unitOf(b.info.n)}</b></p>` : ''}<div class="card"><p class="small soft">${classTag(b.c.lesson)}</p>
        ${b.info.phrases.map(p => `<div class="line"><button class="play" data-a="playMine" data-t="${esc(p.en)}" aria-label="Escuchar: ${esc(p.en)}">${icon('volume-2')}</button><div><div class="es">${esc(p.es)}</div><div class="en">${esc(p.en)}</div><div class="say">${esc(p.say)}</div></div></div>`).join('')}</div>`).join('')
    : '<div class="card"><p class="soft">Aquí van a aparecer tus frases después de tu primera clase.</p></div>'}`;
};
A.playMine = el => { sayEn(el.dataset.t, 'both'); if (L.addLog(user, today(), 'phrases')) save(); };

// A checkpoint in words. Never a count: what was not understood by ear comes back in the daily review.
const cpLine = r => (!r || !r.of ? '' : r.heard >= r.of ? 'Entendiste todas tus frases sin ver el español.' : r.heard > 0 ? 'Ya entiendes varias de tus frases sin ver el español.' : 'Esta vez necesitaste ver el español, y está bien.');
