/* "Correos" in «Sobre mí»: the signed-in learner's own choice of emails (docs/email.md), and the material of the
   weekly email (their latest phrases), sent when the page is left. Guests have no address: nothing here for them.
   While email is off on the server (no sending domain yet) GET /api/mail answers {"on": false} and the card is not shown.
   Ya Entendí, part of js/app/ (docs/architecture.md): classic scripts loaded in order by index.html, sharing one scope. */
'use strict';
const MAIL = { info: null, asked: false, busy: false, msg: '' };
const MAIL_LISTS = [['weekly', 'Ánimo semanal', 'Los lunes, tus frases de la semana para escucharlas otra vez.'],
  ['ready', 'Tus clases propias', 'Un aviso cuando estén listas las clases de un tema que pediste.'],
  ['news', 'Boletín mensual', 'Una vez al mes: tres frases, un cuento corto y novedades.']];
TOGGLES.add('mailToggle');
afterRender.push(() => { if (user && !GUEST && account) mailLoad(); });   // once per visit, after sign-in
function mailLoad() {
  if (GUEST || !account || MAIL.asked) return;
  MAIL.asked = true;
  api('/api/mail').then(r => (r.ok ? r.json() : null)).then(j => {
    MAIL.info = j;
    if (j && j.on && ui.view === 'yo') render(true);
    mailSync();
  }).catch(() => {});
}
function mailCard() {
  mailLoad();
  const m = MAIL.info;
  if (GUEST || !account || !m || !m.on) return '';
  const head = '<div class="card" id="mailCard"><h2>Correos</h2>';
  if (!m.email) return head + '<p class="small soft">Tu cuenta de Google no nos dio un correo verificado, así que no podemos escribirte.</p></div>';
  if (m.state === 'blocked') return head + `<p class="small soft">No podemos enviar correos a ${esc(m.email)}: uno anterior rebotó o se marcó como no deseado.</p></div>`;
  const note = MAIL.msg || (m.state === 'pending' ? `Te enviamos un correo a <b>${esc(m.email)}</b>. Toca «Sí, quiero recibirlos» en ese correo para empezar. Si no llega, revisa la carpeta de spam.`
    : m.state === 'confirmed' && MAIL_LISTS.some(([k]) => m.lists[k]) ? `Te escribimos a ${esc(m.email)}. Cada correo trae un enlace para dejar de recibirlo, sin iniciar sesión.` : '');
  return head + `<p class="small soft">Si quieres, te escribimos a ${esc(m.email)}. Nada de publicidad, y lo apagas cuando quieras.</p>
    <div class="stack">${MAIL_LISTS.map(([k, label, hint]) => `<button class="opt ${m.lists[k] ? 'sel' : ''}" data-a="mailToggle" data-v="${k}" ${MAIL.busy ? 'disabled' : ''}><span>${label}<small>${hint}</small></span></button>`).join('')}</div>
    ${note ? `<div class="notice small" id="mailNote" role="status">${note}</div>` : ''}</div>`;
}
A.mailToggle = async el => {
  const m = MAIL.info;
  if (!m || MAIL.busy) return;
  const lists = Object.assign({}, m.lists, { [el.dataset.v]: !m.lists[el.dataset.v] });
  MAIL.busy = true; MAIL.msg = ''; m.lists = lists; render(true);
  try {
    const r = await api('/api/mail', 'PUT', { lists });
    const j = r.ok ? await r.json() : null;
    if (j) MAIL.info = j;
    if (!j) MAIL.msg = 'No se pudo guardar. Inténtalo de nuevo en un rato.';
    else if (j.outcome === 'busy') MAIL.msg = 'Ya te enviamos varios correos de confirmación hoy. Busca el último en tu correo (también en spam).';
    else if (j.sent === false) MAIL.msg = 'No pudimos enviarte el correo de confirmación. Inténtalo de nuevo mañana.';
  } catch (e) { MAIL.msg = 'No se pudo guardar. Revisa tu conexión.'; }
  MAIL.busy = false; render(true); mailSync();
};
/* The weekly email's material: the phrases of the latest classes (their own words), the days with English this
   week and the name. Sent only to a learner who confirmed the weekly email, and only when it changed. */
function mailDigest() {
  const ph = [], seen = new Set(), ver = AUDIO_DIR.split('/')[1];
  for (let ci = user.classes.length - 1; ci >= 0 && ph.length < 5; ci--) {
    let info = null;
    try { info = classInfo(ci); } catch (e) { continue; }
    if (!info.lesson || info.lesson.kind !== 'lesson') continue;
    for (const p of info.phrases) {
      if (ph.length >= 5 || seen.has(p.en)) continue;
      seen.add(p.en);
      ph.push(Object.assign({ en: p.en, es: p.es || '', say: p.say || '' }, audioHas(p.en) ? { a: ver + '/' + audioKeyOf(p.en) } : {}));
    }
  }
  const week = new Set(user.log.map(e => e.d).filter(d => L.daysBetween(d, today()) < 7));
  return { ph, days: week.size, name: user.name || '' };
}
function mailSync() {
  const m = MAIL.info;
  if (GUEST || !user || !m || !m.on || m.state !== 'confirmed' || !m.lists.weekly) return;
  const d = mailDigest(), key = JSON.stringify(d);
  if (!d.ph.length || readLocal('ye-mail-digest') === key) return;
  api('/api/mail/digest', 'PUT', d).then(r => { if (r.ok) writeLocal('ye-mail-digest', key); }).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (document.hidden) mailSync(); });
