import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import QRCode from 'https://esm.sh/qrcode@1.5.4';

const SB_URL = 'https://bnckyiveqebzzzxuoluj.supabase.co';
const SB_KEY = 'sb_publishable_9-08pVFy82_mNy3rRVh-6w_gUZwOe3I';
const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: true, storageKey: 'pj-sprava-auth', detectSessionInUrl: true, flowType: 'pkce' } });

const FIRM = { name: 'Půjčovna Žďár', owner: 'Lubomír Šotek', ico: '71391134', addr: 'Světnov 201, 591 02 Žďár nad Sázavou', phone: '+420 777 097 902', email: 'info@pujcovna-zdar.cz' };
const app = document.getElementById('app');
const S = { tab: 'ted', items: [], res: [], closures: [], calY: 0, calM: 0, archive: 'vse', hYear: 0, hQ: '', hist: [], eet: {}, stats: null, statDays: 30, statMetric: 'visits', ov: { st: 'aktivni', item: 'vse', year: 'vse', q: '' }, push: 'unknown', user: null, settings: {} };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kc = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kč';
const pd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dm = (s) => { const d = pd(s); return `${d.getDate()}. ${d.getMonth() + 1}.`; };
const fmtPhone = (p) => {
  if (!p) return '';
  let d = String(p).replace(/\D/g, '');
  if (d.startsWith('00420')) d = d.slice(5); else if (d.length === 12 && d.startsWith('420')) d = d.slice(3);
  return d.length === 9 ? d.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : String(p).trim();
};
const livePhone = (el) => el.addEventListener('input', () => {
  let d = el.value.replace(/\D/g, '');
  if (d.startsWith('00420')) d = d.slice(5); else if (d.length > 9 && d.startsWith('420')) d = d.slice(3);
  if (d.length <= 9) el.value = d.replace(/(\d{3})(?=\d)/g, '$1 ').trim();
});
const POWDER = 35;
const pcOf = (r) => (r.item_id === 'cistic' && r.powder_count > 0 ? r.powder_count : 0);
const powderLine = (r) => r.item_id === 'cistic' ? `Počet prášků: ${r.powder_count != null ? r.powder_count : '[doplňte]'}\n` : '';
const rentBlock = (r) => {
  const pc = pcOf(r);
  if (!pc) return `${powderLine(r)}Nájem: ${kc(r.rent_amount)}\n`;
  return `Nájem: ${kc(r.rent_amount - pc * POWDER)}\nPrášky: ${pc} × ${POWDER} Kč = ${kc(pc * POWDER)} (nepoužité prášky při vrácení neúčtujeme)\nCelkem za půjčení při spotřebování všech prášků: ${kc(r.rent_amount)} (účtujeme při vrácení)\n`;
};
const dmy = (s) => { const d = pd(s); return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`; };
const WD = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'];
const wd = (s) => WD[pd(s).getDay()];
const nDays = (r) => Math.round((pd(r.end_date) - pd(r.start_date)) / 86400000) + 1;
const daysWord = (n) => (n === 1 ? '1 den' : n >= 2 && n <= 4 ? `${n} dny` : `${n} dní`);
const range = (r) => (r.start_date === r.end_date ? `${wd(r.start_date)} ${dm(r.start_date)}` : `${wd(r.start_date)} ${dm(r.start_date)} – ${wd(r.end_date)} ${dm(r.end_date)}`);
const todayIso = () => iso(new Date());
const itemName = (id) => S.items.find((i) => i.id === id)?.name || id;
const nowCz = () => new Date().toLocaleDateString('cs-CZ');
const madeAt = (r) => {
  if (!r.created_at) return '';
  const d = new Date(r.created_at);
  return `${d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' })} v ${d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}`;
};
const ymd = (s) => s.replace(/-/g, '');
const gcalUrl = (r) => {
  const end = pd(r.end_date); end.setDate(end.getDate() + 1);
  const endIso = `${end.getFullYear()}${String(end.getMonth() + 1).padStart(2, '0')}${String(end.getDate()).padStart(2, '0')}`;
  const lines = [`Zákazník: ${r.customer_name}`, r.phone && `Telefon: ${fmtPhone(r.phone)}`, r.email && `E-mail: ${r.email}`, r.address && `Adresa: ${r.address}`, r.delivery && 'Dovoz', `Rezervace #${r.code}`, r.note && `Poznámka zákazníka: ${r.note}`, r.admin_note && `Moje poznámka: ${r.admin_note}`].filter(Boolean);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `${itemName(r.item_id)} – ${r.customer_name}`, dates: `${ymd(r.start_date)}/${endIso}`, details: lines.join('\n'), location: r.delivery && r.address ? r.address : FIRM.addr });
  return `https://calendar.google.com/calendar/render?${q}`;
};
const PAID = { unpaid: 'Nezaplaceno', cash: 'Zaplaceno hotově', qr_onsite: 'Zaplaceno QR na místě', transfer: 'Zaplaceno převodem', deposit: 'Strženo z kauce' };

function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}
function toastUndo(msg, undo) {
  const t = document.createElement('div'); t.className = 'toast undo'; t.textContent = msg;
  const b = document.createElement('button'); b.textContent = 'Zpět'; b.onclick = () => { t.remove(); undo(); }; t.appendChild(b);
  document.body.appendChild(t); setTimeout(() => t.remove(), 7000);
}

/* ---------- animace (styl macOS) ---------- */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.22,.8,.24,1)';
function genie(el, opening) {
  const hh = el.scrollHeight; el.style.overflow = 'hidden'; el.style.transformOrigin = '50% 0';
  const an = el.animate([
    { height: '0px', opacity: 0, clipPath: 'polygon(47% 0,53% 0,50.5% 100%,49.5% 100%)', transform: 'scaleX(.55) translateY(-6px)' },
    { offset: .45, opacity: .85, clipPath: 'polygon(22% 0,78% 0,62% 100%,38% 100%)', transform: 'scaleX(.85) translateY(-2px)' },
    { height: hh + 'px', opacity: 1, clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)', transform: 'none' },
  ], { duration: opening ? 750 : 550, easing: EASE, direction: opening ? 'normal' : 'reverse', fill: 'both' });
  an.finished.then(() => { an.cancel(); el.style.overflow = ''; el.style.transformOrigin = ''; }).catch(() => {});
  return an;
}
function dust(el) {
  return new Promise((res) => {
    if (!el || calm()) return res();
    const r = el.getBoundingClientRect(), layer = document.createElement('div');
    layer.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:50'; document.body.appendChild(layer);
    const n = Math.max(30, Math.min(110, Math.round((r.width * r.height) / 220)));
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), x = r.left + Math.random() * r.width, y = r.top + Math.random() * r.height, z = 1 + Math.random() * 2.4;
      p.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${z}px;height:${z}px;border-radius:50%;background:${Math.random() < .55 ? '#111' : '#9a9a9a'}`;
      layer.appendChild(p);
      p.animate([{ transform: 'translate(0,0)', opacity: .85 }, { transform: `translate(${25 + Math.random() * 90}px,${-(8 + Math.random() * 60)}px)`, opacity: 0 }], { duration: 650 + Math.random() * 450, delay: ((x - r.left) / r.width) * 380, fill: 'both' });
    }
    el.style.overflow = 'hidden';
    el.animate([{ opacity: 1, clipPath: 'inset(0 0 0 0)' }, { opacity: .2, filter: 'blur(2px)', clipPath: 'inset(0 0 0 100%)' }], { duration: 620, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => el.animate([{ height: el.offsetHeight + 'px' }, { height: '0px', marginBottom: '0px' }], { duration: 300, fill: 'forwards' }), 560);
    setTimeout(() => { layer.remove(); res(); }, 1150);
  });
}
let QL = null;
const qlFrom = (it, p) => { const a = it.getBoundingClientRect(), b = p.getBoundingClientRect(); return `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px,${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width},${Math.max(.05, a.height / b.height)})`; };
function openQL(it, html, init) {
  QL?.ov.remove();
  const ov = document.createElement('div'); ov.id = 'ql';
  ov.innerHTML = `<div class="qlp" role="dialog" aria-modal="true"><button class="qlx" aria-label="Zavřít">✕</button>${html}</div>`;
  document.body.appendChild(ov); const p = ov.firstElementChild; QL = { ov, p, it };
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('.qlx')) closeQL(); });
  init && init(ov);
  if (calm() || !it) return;
  p.animate([{ transform: qlFrom(it, p), opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.85,.25,1)' });
  ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
}
async function closeQL(now) {
  if (!QL) return; const q = QL; QL = null;
  if (!now && !calm()) {
    q.ov.style.pointerEvents = 'none';
    q.ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, fill: 'both' });
    try { await q.p.animate([{ transform: 'none' }, { transform: document.contains(q.it) ? qlFrom(q.it, q.p) : 'scale(.9)' }], { duration: 360, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'both' }).finished; } catch {}
  }
  q.ov.remove();
}
document.addEventListener('keydown', (e) => {
  if (e.target.matches?.('input,textarea,select') || document.getElementById('sheet')) return;
  if (QL) { if (e.key === 'Escape' || e.code === 'Space') { e.preventDefault(); closeQL(); } return; }
  if (e.code !== 'Space') return;
  const it = document.activeElement?.closest?.('.it') || document.querySelector('.it:hover');
  if (it) { e.preventDefault(); showDetail(it); }
});

/* ---------- přihlášení ---------- */
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return loginView();
  S.user = session.user;
  const { data: ok } = await sb.rpc('pj_is_admin');
  if (!ok) {
    app.innerHTML = `<div class="login"><h2>Bez přístupu</h2><p class="muted">Účet ${esc(session.user.email)} nemá přístup ke správě půjčovny.</p><button class="btn ghost" id="out">Odhlásit</button></div>`;
    document.getElementById('out').onclick = () => sb.auth.signOut().then(boot);
    return;
  }
  try { localStorage.setItem('pj-notrack', '1'); } catch {} // vlastní návštěvy webu z tohoto zařízení se nepočítají
  const n = new Date(); S.calY = n.getFullYear(); S.calM = n.getMonth();
  await load();
  await pushInit();
  render();
  eetRetry();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load().then(render); });
}
function loginView() {
  app.innerHTML = `<div class="login">
    <svg width="64" height="64" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#1F4D3A"/><g transform="translate(8 8)" fill="none" stroke="#FF7A3D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 4l9 6.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9.5 20v-5.5h5V20"/></g></svg>
    <h2>Správa půjčovny</h2><p class="muted">Přihlaste se Google účtem.</p>
    <button class="btn primary" style="flex:none;padding:0 28px" id="g">Přihlásit přes Google</button></div>`;
  document.getElementById('g').onclick = () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/sprava/' } });
}

/* ---------- upozornění (web push) ---------- */
const VAPID = 'BB7QypyVHqtz1HDNdPBlY910XJNi8hpP_3BApXhe0a1dP4Qng9iw8PzEPZi1aIO1sgIpBF0IwEz13kXOD69oJlM';
const b64 = (v) => { const p = '='.repeat((4 - (v.length % 4)) % 4); const r = atob((v + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
async function pushInit() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { S.push = 'unsupported'; return; }
  if (Notification.permission === 'denied') { S.push = 'denied'; return; }
  try {
    const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription();
    if (sub && Notification.permission === 'granted') {
      // pro jistotu znovu uložíme (kdyby záznam v databázi chyběl)
      const j = sub.toJSON(); await sb.from('pj_push_subs').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_id: S.user.id, label: navigator.userAgent.slice(0, 80) });
      S.push = 'on';
    } else S.push = 'off';
  } catch { S.push = 'off'; }
}
async function pushOn() {
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { S.push = perm === 'denied' ? 'denied' : 'off'; render(); return; }
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) }));
    const j = sub.toJSON();
    const { error } = await sb.from('pj_push_subs').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_id: S.user.id, label: navigator.userAgent.slice(0, 80) });
    if (error) throw error;
    S.push = 'on'; render(); toast('Upozornění zapnuta');
  } catch (e) { toast('Zapnutí se nepovedlo: ' + (e.message || e)); }
}
function pushBanner() {
  if (S.push === 'off') return `<div class="card" style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:14px 16px;margin-bottom:14px"><span><b>Upozornění na nové rezervace</b><br><span class="muted">Zapněte na tomto zařízení.</span></span><button class="btn primary" id="pushOn" style="flex:none;padding:0 20px">Zapnout</button></div>`;
  if (S.push === 'denied') return `<div class="card muted" style="padding:14px 16px;margin-bottom:14px">Upozornění jsou v prohlížeči zablokovaná. Povolte je v nastavení webu (ikona zámku vedle adresy).</div>`;
  return '';
}

/* ---------- data ---------- */
async function load() {
  const since = iso(new Date(Date.now() - 400 * 86400000));
  const [it, rs, st, hs, cl] = await Promise.all([
    sb.from('pj_items').select('*').order('sort'),
    sb.from('pj_reservations').select('*').gte('end_date', since).order('start_date'),
    sb.from('pj_settings').select('key,value'),
    sb.from('pj_history').select('*').order('year', { ascending: false }).order('month', { ascending: false }),
    sb.from('pj_closures').select('*').gte('end_date', since).order('start_date'),
  ]);
  if (!cl.error) S.closures = cl.data;
  if (!hs.error) S.hist = hs.data;
  if (!st.error) { S.settings = {}; st.data.forEach((x) => (S.settings[x.key] = x.value)); }
  if (it.error || rs.error) { toast('Načtení se nepovedlo'); return; }
  S.items = it.data; S.res = rs.data;
  await loadEet();
}
const eetOn = () => ['playground', 'prod'].includes(S.settings.eet_mode);
async function loadEet() {
  S.eet = {};
  if (!eetOn()) return;
  const { data } = await sb.from('pj_eet').select('*').eq('env', S.settings.eet_mode).order('id', { ascending: false }).limit(1000);
  (data || []).forEach((x) => { if (x.reservation_id) (S.eet[x.reservation_id] = S.eet[x.reservation_id] || []).unshift(x); });
  S.eetAll = data || [];
}
async function eetCall(body) {
  const { data, error } = await sb.functions.invoke('pj-eet', { body });
  if (error) { let m = error.message; try { m = (await error.context.json()).error || m; } catch {} throw new Error(m); }
  return data;
}
let eetRetried = false;
async function eetRetry() {
  if (eetRetried || !eetOn() || !(S.eetAll || []).some((x) => x.status === 'pending')) return;
  eetRetried = true;
  try { await eetCall({ action: 'retry' }); await loadEet(); render(); } catch {}
}
const EET_KEYS = ['paid_status', 'status', 'deposit_status', 'deposit_retained', 'rent_amount'];
async function eetSync(r) {
  if (!eetOn()) return;
  try {
    const d = await eetCall({ action: 'sync', reservation_id: r.id });
    if (d && d.ok === false) return toast('EET: ' + d.message);
    if (d && d.rows) S.eet[r.id] = d.rows;
    for (const x of (d && d.sent) || []) {
      if (x.status === 'ok') toast(`EET zaevidováno ${kc(x.amount)}`);
      else toast(`EET: ${x.error || 'neodesláno'}`);
    }
    render();
  } catch (e) { toast('EET: ' + (e.message || e)); }
}
async function patch(r, fields, msg) {
  const { data, error } = await sb.from('pj_reservations').update(fields).eq('id', r.id).select().single();
  if (error) { toast('Uložení se nepovedlo: ' + error.message); return null; }
  Object.assign(r, data); render(); if (msg) toast(msg);
  if (Object.keys(fields).some((k) => EET_KEYS.includes(k))) eetSync(r);
  return r;
}

/* ---------- e-maily (zatím přes vlastní poštu) ---------- */
const sign = `\n\nS pozdravem\n${FIRM.owner}\n${FIRM.name}\n${FIRM.phone}\n${FIRM.email}`;
const T = {
  confirm: (r) => ({
    subject: `Potvrzení rezervace ${r.code} – ${itemName(r.item_id)}`,
    body: `Dobrý den,\n\npotvrzujeme Vaši rezervaci.\n\n${itemName(r.item_id)}\nTermín: ${dmy(r.start_date)}${r.end_date !== r.start_date ? ' – ' + dmy(r.end_date) : ''} (${daysWord(nDays(r))})\n${rentBlock(r)}Vratná kauce: ${kc(r.deposit_amount)} (platí se při převzetí, vrátíme ji při vrácení)\n\n${r.delivery ? 'Doprava: domluvíme telefonicky.' : 'Místo převzetí: ' + FIRM.addr}\nČas předání: [doplňte]\n\nS sebou si prosím vezměte doklad totožnosti. Zaplatit můžete hotově nebo QR kódem při převzetí.` + sign,
  }),
  reject: (r) => ({
    subject: `Rezervace ${r.code} – ${itemName(r.item_id)}`,
    body: `Dobrý den,\n\nděkujeme za poptávku. ${itemName(r.item_id)} bohužel v termínu ${dmy(r.start_date)}${r.end_date !== r.start_date ? ' – ' + dmy(r.end_date) : ''} nemůžeme půjčit.\n\nMůžeme nabídnout jiný termín: [doplňte]\n\nPokud se Vám hodí, stačí odpovědět na tento e-mail nebo zavolat.` + sign,
  }),
  depositIn: (r) => ({
    subject: `Potvrzení o převzetí kauce – rezervace ${r.code}`,
    body: `Dobrý den,\n\npotvrzujeme, že jsme dne ${nowCz()} od Vás převzali vratnou kauci ve výši ${kc(r.deposit_amount)}.\n\nZapůjčeno: ${itemName(r.item_id)}\nNájemce: ${r.customer_name}${r.address ? ', ' + r.address : ''}\nTermín: ${dmy(r.start_date)}${r.end_date !== r.start_date ? ' – ' + dmy(r.end_date) : ''}\nČíslo rezervace: ${r.code}\n${pcOf(r) ? `Počet prášků: ${pcOf(r)} (${kc(pcOf(r) * POWDER)}, účtujeme při vrácení)\n` : powderLine(r)}\nKauci Vám vrátíme při vrácení zapůjčené věci v pořádku.` + sign + `\nIČ ${FIRM.ico}, ${FIRM.addr}`,
  }),
  depositOut: (r) => {
    const rent = r.paid_status === 'deposit' ? r.rent_amount : 0, ret = r.deposit_retained || 0, back = r.deposit_amount - rent - ret;
    let t;
    if (!rent && !ret) t = `Potvrzujeme, že jsme Vám dne ${nowCz()} vrátili celou kauci ${kc(r.deposit_amount)}.`;
    else {
      t = `Vyúčtování kauce ${kc(r.deposit_amount)}:\n`;
      if (rent) { const pu = pcOf(r) - (r.powder_returned || 0); t += pcOf(r) ? `– nájem ${itemName(r.item_id)} (${daysWord(nDays(r))}): ${kc(rent - pu * POWDER)}\n– prášky: ${pu} × ${POWDER} Kč = ${kc(pu * POWDER)}${r.powder_returned ? ` (nepoužitých ${r.powder_returned} ks jste vrátil/a)` : ''}\n` : `– nájem ${itemName(r.item_id)} (${daysWord(nDays(r))}): ${kc(rent)}\n`; }
      if (ret) t += `– ponecháno z důvodu: ${r.deposit_retained_reason || '[doplňte]'}: ${kc(ret)}\n`;
      t += `\nDne ${nowCz()} jsme Vám vrátili ${kc(back)}.`;
    }
    return { subject: `Vrácení kauce – rezervace ${r.code}`, body: `Dobrý den,\n\nděkujeme za vrácení: ${itemName(r.item_id)}.\n\n` + t + `\n\nBudeme rádi, když se zase ozvete.` + sign + `\nIČ ${FIRM.ico}, ${FIRM.addr}` };
  },
};
function mailSheet(r, kind, title) {
  if (!r.email) { toast('Zákazník nemá e-mail'); return; }
  const t = T[kind](r); let gen = t.body;
  sheet(`<h3>${esc(title)}</h3>
    <p class="muted" style="margin:0">Pro: ${esc(r.email)}</p>
    ${r.item_id === 'cistic' && kind !== 'reject' && kind !== 'depositOut' ? `<label class="f">Počet prášků<input id="mp" type="number" inputmode="numeric" min="0" value="${r.powder_count != null ? r.powder_count : ''}" placeholder="doplňte číslo"></label>` : ''}
    <label class="f">Předmět<input id="ms" value="${esc(t.subject)}"></label>
    <label class="f">Text<textarea id="mb">${esc(t.body)}</textarea></label>
    <div class="actions"><button class="btn primary" id="send">Otevřít v e-mailu</button><button class="btn ghost" id="cp">Kopírovat</button><button class="btn ghost" data-close>Teď ne</button></div>`,
  (el) => {
    const mp = el.querySelector('#mp');
    if (mp) mp.addEventListener('change', async () => {
      const n = mp.value === '' ? null : Math.max(0, Math.round(+mp.value));
      const mb = el.querySelector('#mb'), wasGen = mb.value === gen;
      const upd = await patch(r, { powder_count: n, rent_amount: r.rent_amount + ((n || 0) - (r.powder_count || 0)) * POWDER });
      if (!upd) return;
      const nt = T[kind](r);
      if (wasGen) mb.value = nt.body; else mb.value = mb.value.replace(/^Počet prášků:.*$/m, `Počet prášků: ${n != null ? n : '[doplňte]'}`);
      gen = nt.body;
    });
    el.querySelector('#send').onclick = () => {
      location.href = `mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent(el.querySelector('#ms').value)}&body=${encodeURIComponent(el.querySelector('#mb').value)}`;
      closeSheet();
    };
    el.querySelector('#cp').onclick = () => navigator.clipboard.writeText(el.querySelector('#mb').value).then(() => toast('Zkopírováno'));
  });
}

/* ---------- QR platba ---------- */
function toIban(acc) {
  const m = String(acc).replace(/\s/g, '').match(/^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/);
  if (!m) return null;
  const bban = m[3] + (m[1] || '').padStart(6, '0') + m[2].padStart(10, '0');
  const check = 98n - (BigInt(bban + '123500') % 97n);
  return 'CZ' + String(check).padStart(2, '0') + bban;
}
const ascii = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[*]/g, '');
function accountSheet(after) {
  sheet(`<h3>Číslo účtu pro QR platby</h3>
    <p class="muted" style="margin:0">Zadejte číslo účtu, na který mají zákazníci platit. Uloží se jen do vaší správy.</p>
    <label class="f">Číslo účtu<input id="acc" inputmode="numeric" placeholder="např. 123456789/0800" value="${esc(S.settings.account || '')}"></label>
    <div class="actions"><button class="btn primary" id="sv">Uložit</button><button class="btn ghost" data-close>Zrušit</button></div>`,
  (el) => (el.querySelector('#sv').onclick = async () => {
    const v = el.querySelector('#acc').value.trim();
    if (!toIban(v)) return toast('Zkontrolujte formát, např. 123456789/0800');
    const { error } = await sb.from('pj_settings').upsert({ key: 'account', value: v, updated_at: new Date().toISOString() });
    if (error) return toast('Uložení se nepovedlo');
    S.settings.account = v; closeSheet(); toast('Účet uložen'); after && after();
  }));
}
function qrSheet(r, start) {
  if (!S.settings.account || !toIban(S.settings.account)) return accountSheet(() => qrSheet(r, start));
  const opts = [['dep', 'Kauce', r.deposit_amount], ['rent', 'Nájem', r.rent_amount], ['both', 'Nájem + kauce', r.rent_amount + r.deposit_amount], ['custom', 'Jiná částka', 0]];
  if (!start) start = r.deposit_status === 'none' ? 'dep' : 'rent';
  sheet(`<h3>QR platba</h3>
    <div class="seg" id="qs">${opts.map(([k, l, a]) => `<button data-q="${k}" aria-pressed="${k === start}">${k === 'custom' ? l : l + ' · ' + kc(a)}</button>`).join('')}</div>
    <label class="f" id="qcw" style="display:none">Částka (Kč)<input id="qc" type="number" inputmode="decimal" min="1" step="1" placeholder="např. 1500"></label>
    <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
      <img id="qimg" alt="QR kód k zaplacení" style="width:min(78vw,340px);height:auto;image-rendering:pixelated;background:#fff">
      <b id="qamt" style="font-family:var(--head);font-size:30px"></b>
      <span class="muted" style="font-size:14px">${esc(itemName(r.item_id))} · #${esc(r.code)} · účet ${esc(S.settings.account)}</span>
    </div>
    <div class="actions"><button class="btn primary" id="qpaid">Zaplaceno</button><button class="btn ghost" id="qacc">Změnit účet</button><button class="btn ghost" data-close>Zavřít</button></div>`,
  (el) => {
    let cur = opts.find((o) => o[0] === start) || opts[0];
    const amount = () => (cur[0] === 'custom' ? Math.round((+el.querySelector('#qc').value || 0) * 100) / 100 : cur[2]);
    const draw = async () => {
      const custom = cur[0] === 'custom', am = amount();
      el.querySelector('#qcw').style.display = custom ? 'flex' : 'none';
      el.querySelector('#qpaid').style.display = custom ? 'none' : '';
      el.querySelectorAll('[data-q]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.q === cur[0]));
      if (!(am > 0)) { el.querySelector('#qimg').removeAttribute('src'); el.querySelector('#qamt').textContent = 'Zadejte částku'; return; }
      const spd = `SPD*1.0*ACC:${toIban(S.settings.account)}*AM:${am.toFixed(2)}*CC:CZK*MSG:${ascii('Pujcovna Zdar ' + r.code + ' ' + cur[1]).slice(0, 60)}`;
      el.querySelector('#qimg').src = await QRCode.toDataURL(spd, { margin: 2, width: 640, errorCorrectionLevel: 'M' });
      el.querySelector('#qamt').textContent = custom ? (Number.isInteger(am) ? kc(am) : am.toLocaleString('cs-CZ') + ' Kč') : kc(am);
    };
    el.querySelector('#qc').addEventListener('input', draw);
    el.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => { cur = opts.find((o) => o[0] === b.dataset.q); draw(); if (cur[0] === 'custom') el.querySelector('#qc').focus(); }));
    el.querySelector('#qacc').onclick = () => accountSheet(() => qrSheet(r, cur[0]));
    el.querySelector('#qpaid').onclick = async () => {
      closeSheet();
      const f = {}, now = new Date().toISOString();
      if (cur[0] !== 'dep') { f.paid_status = 'qr_onsite'; f.paid_at = now; }
      if (cur[0] !== 'rent') { f.deposit_status = 'received'; f.deposit_received_at = now; }
      if (await patch(r, f, 'Zaplaceno QR') && cur[0] !== 'rent') mailSheet(r, 'depositIn', 'Poslat potvrzení o převzetí kauce');
    };
    draw();
  });
}

/* ---------- EET ---------- */
const EET_KIND = { rent: 'Nájem', retained: 'Ponecháno z kauce', manual: 'Ručně', test: 'Test' };
const eetRow = (x) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line)">
  <span><b>${kc(x.amount)}</b> · ${EET_KIND[x.kind] || x.kind}${x.note ? ' – ' + esc(x.note) : ''}<br><span class="muted" style="font-size:12px">${new Date(x.dat_trzby).toLocaleString('cs-CZ')} · č. ${esc(x.porad_cis)}${x.pok ? '<br>POK ' + esc(x.pok) : ''}${x.error ? '<br><span style="color:var(--warn)">' + esc(x.error) + '</span>' : ''}</span></span>
  <span class="tag ${x.status === 'ok' ? 'ok' : 'warn'}" style="align-self:flex-start">${x.status === 'ok' ? 'Zaevidováno' : x.status === 'error' ? 'Chyba' : 'Čeká'}</span></div>`;
function eetResSheet(r) {
  const rows = S.eet[r.id] || [];
  sheet(`<h3>EET · #${esc(r.code)}</h3>
    ${rows.length ? rows.map(eetRow).join('') : '<p class="muted" style="margin:0">K této rezervaci zatím nic zaevidováno.</p>'}
    <p class="muted" style="margin:6px 0 0;font-size:13px">Tržby se evidují samy podle platby: nájem hotově nebo QR na místě, nájem stržený z kauce a částka ponechaná z kauce. Když platbu opravíte, odešle se rozdíl.</p>
    <p style="margin:8px 0 0;font-weight:600">Zaevidovat ručně (např. platba Jinou částkou)</p>
    <label class="f">Částka (Kč, vrácení se zápornou částkou)<input id="ma" type="number" inputmode="decimal" step="0.01"></label>
    <label class="f">Poznámka<input id="mn"></label>
    <div class="actions"><button class="btn primary" id="msend">Zaevidovat</button><button class="btn ghost" id="msync">Zkontrolovat a odeslat</button><button class="btn ghost" data-close>Zavřít</button></div>`,
  (el) => {
    el.querySelector('#msync').onclick = async () => { closeSheet(); await eetSync(r); };
    el.querySelector('#msend').onclick = async () => {
      const a = +el.querySelector('#ma').value;
      if (!a) return toast('Zadejte částku');
      if (!confirm(`Zaevidovat tržbu ${a.toLocaleString('cs-CZ')} Kč?`)) return;
      closeSheet();
      try {
        const d = await eetCall({ action: 'manual', reservation_id: r.id, amount: a, note: el.querySelector('#mn').value.trim() });
        if (d.ok === false) return toast('EET: ' + d.message);
        toast(d.row?.status === 'ok' ? 'EET zaevidováno' : 'EET: ' + (d.row?.error || 'čeká'));
        await loadEet(); render();
      } catch (e) { toast('EET: ' + e.message); }
    };
  });
}
async function saveSetting(key, value) {
  const { error } = await sb.from('pj_settings').upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw error; S.settings[key] = value;
}
async function eetSettings() {
  sheet('<h3>EET</h3><p class="muted">Načítám…</p>');
  let st;
  try { st = await eetCall({ action: 'status' }); } catch (e) { closeSheet(); return toast('EET: ' + e.message); }
  const mode = S.settings.eet_mode || 'off', c = st.cert?.prod;
  const modes = [['off', 'Vypnuto'], ['playground', 'Zkušebně'], ['prod', 'Ostře']].map(([k, l]) => `<button data-em="${k}" aria-pressed="${mode === k}">${l}</button>`).join('');
  const recent = (S.eetAll || []).slice(0, 15);
  sheet(`<h3>Evidence tržeb (EET)</h3>
    <div class="seg" style="margin:0">${modes}</div>
    <p class="muted" style="margin:0;font-size:13px">${mode === 'prod' ? 'Tržby se posílají finanční správě naostro.' : mode === 'playground' ? 'Zkušební režim: tržby jdou na testovací server finanční správy a nic se doopravdy neeviduje.' : 'Nic se neodesílá.'}</p>
    <label class="f">Číslo evidenční jednotky (z DIS+)<input id="ej" inputmode="numeric" value="${esc(S.settings.eet_jednotka || '')}" placeholder="např. 1"></label>
    <div class="card" style="background:var(--bg);margin:0;padding:12px 14px;gap:6px"><b>Pokladní certifikát</b>
      ${c ? `<span>${esc(c.eic)} · platí do <b>${new Date(c.valid_to).toLocaleDateString('cs-CZ')}</b></span><span class="muted" style="font-size:12px">nahrán ${new Date(c.uploaded_at).toLocaleDateString('cs-CZ')}</span>` : '<span class="muted">Zatím nenahrán. Ve zkušebním režimu se použije testovací certifikát finanční správy.</span>'}
      <label class="f">Soubor certifikátu (.p12)<input id="ef" type="file" accept=".p12,.pfx,application/x-pkcs12"></label>
      <label class="f">Heslo k certifikátu<input id="ep" type="password" autocomplete="off"></label>
      <button class="btn ghost" id="eup">Nahrát certifikát</button></div>
    <div class="actions"><button class="btn primary" id="esv">Uložit</button><button class="btn ghost" id="etest">Vyzkoušet spojení</button>${(S.eetAll || []).some((x) => x.status === 'pending') ? '<button class="btn accent" id="eretry">Odeslat čekající</button>' : ''}</div>
    ${recent.length ? '<b>Poslední tržby</b>' + recent.map(eetRow).join('') : ''}
    <button class="btn ghost" data-close>Zavřít</button>`,
  (el) => {
    let m = mode;
    el.querySelectorAll('[data-em]').forEach((b) => (b.onclick = () => { m = b.dataset.em; el.querySelectorAll('[data-em]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.em === m)); }));
    el.querySelector('#esv').onclick = async () => {
      const j = el.querySelector('#ej').value.trim();
      if (m !== 'off' && !/^[1-9][0-9]{0,8}$/.test(j)) return toast('Vyplňte číslo evidenční jednotky (jen číslice)');
      if (m === 'prod' && mode !== 'prod' && !c) return toast('Pro ostrý režim nejdřív nahrajte pokladní certifikát');
      if (m === 'prod' && mode !== 'prod' && !confirm('Zapnout ostrou evidenci tržeb? Od teď se platby hotově a QR na místě budou posílat finanční správě.')) return;
      try {
        await saveSetting('eet_jednotka', j);
        if (m !== mode) { await saveSetting('eet_since', new Date().toISOString()); await saveSetting('eet_mode', m); }
        closeSheet(); await loadEet(); render(); toast('Uloženo');
      } catch (e) { toast('Uložení se nepovedlo: ' + e.message); }
    };
    el.querySelector('#eup').onclick = async () => {
      const f = el.querySelector('#ef').files[0], pw = el.querySelector('#ep').value;
      if (!f) return toast('Vyberte soubor .p12');
      if (!pw) return toast('Zadejte heslo k certifikátu');
      const buf = new Uint8Array(await f.arrayBuffer()); let bin = ''; buf.forEach((x) => (bin += String.fromCharCode(x)));
      try {
        const d = await eetCall({ action: 'cert', env: 'prod', p12: btoa(bin), password: pw });
        if (d.ok === false) return toast('Certifikát: ' + d.message);
        toast(`Certifikát ${d.eic} nahrán`); eetSettings();
      } catch (e) { toast('Certifikát: ' + e.message); }
    };
    el.querySelector('#etest').onclick = async () => {
      const env = m === 'prod' ? 'prod' : 'playground';
      const b = el.querySelector('#etest'); b.disabled = true; b.textContent = 'Zkouším…';
      try {
        const j = el.querySelector('#ej').value.trim();
        if (j && j !== S.settings.eet_jednotka) await saveSetting('eet_jednotka', j);
        const d = await eetCall({ action: 'test', env });
        if (d.ok) toast(`Spojení funguje (${env === 'prod' ? 'ostrý server' : 'testovací server'}, ${d.eic})` + (d.warnings?.length ? ' · varování: ' + d.warnings.map((w) => w.text || w.kod).join(', ') : ''));
        else toast('Spojení nefunguje: ' + (d.message || 'kód ' + d.kod));
      } catch (e) { toast('Spojení nefunguje: ' + e.message); }
      b.disabled = false; b.textContent = 'Vyzkoušet spojení';
    };
    el.querySelector('#eretry')?.addEventListener('click', async () => {
      try { await eetCall({ action: 'retry' }); await loadEet(); closeSheet(); render(); toast('Odesláno'); } catch (e) { toast('EET: ' + e.message); }
    });
  });
}

/* ---------- sheet ---------- */
function sheet(html, init) {
  closeSheet();
  const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.id = 'sheet';
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) closeSheet(); });
  document.body.appendChild(bg); init && init(bg);
}
function closeSheet() { document.getElementById('sheet')?.remove(); }

/* ---------- akce ---------- */
const ACT = {
  confirm: async (r) => { if (await patch(r, { status: 'confirmed' }, 'Potvrzeno')) mailSheet(r, 'confirm', 'Poslat potvrzení zákazníkovi'); },
  reject: async (r) => {
    if (!confirm(`Odmítnout poptávku ${r.customer_name}?`)) return;
    if (await patch(r, { status: 'rejected' }, 'Odmítnuto')) mailSheet(r, 'reject', 'Napsat zákazníkovi');
  },
  paid: (r) => sheet(`<h3>Jak zaplatil nájem ${esc(kc(r.rent_amount))}?</h3>
    <div class="choices">
      <button class="btn ghost" data-p="cash">Hotově</button>
      <button class="btn ghost" data-p="qr_onsite">QR kódem na místě</button>
      <button class="btn ghost" data-p="transfer">Převodem předem</button>
      ${r.deposit_status !== 'none' ? '<button class="btn ghost" data-p="deposit">Strhnu z kauce při vrácení</button>' : ''}
      ${r.paid_status !== 'unpaid' ? '<button class="btn danger" data-p="unpaid">Zrušit zaplacení</button>' : ''}
    </div>
    <p class="muted" style="margin:0;font-size:13px">Platby hotově a QR na místě se budou posílat do EET, až bude napojené.</p>`,
  (el) => el.querySelectorAll('[data-p]').forEach((b) => (b.onclick = async () => {
    closeSheet(); await patch(r, { paid_status: b.dataset.p, paid_at: b.dataset.p === 'unpaid' ? null : new Date().toISOString() }, 'Uloženo');
  }))),
  depIn: (r) => sheet(`<h3>Kauce ${esc(kc(r.deposit_amount))}</h3><p class="muted" style="margin:0">Jak zákazník kauci platí?</p>
    <div class="choices"><button class="btn primary" id="dcash">Hotově – převzato</button><button class="btn accent" id="dqr">Ukázat QR kód</button><button class="btn ghost" data-close>Zrušit</button></div>`,
  (el) => {
    el.querySelector('#dcash').onclick = async () => { closeSheet(); if (await patch(r, { deposit_status: 'received', deposit_received_at: new Date().toISOString() }, 'Kauce převzata')) mailSheet(r, 'depositIn', 'Poslat potvrzení o převzetí kauce'); };
    el.querySelector('#dqr').onclick = () => qrSheet(r, 'dep');
  }),
  back: (r) => {
    const hasDep = r.deposit_status === 'received';
    const canDeduct = hasDep && !['cash', 'qr_onsite', 'transfer'].includes(r.paid_status);
    sheet(`<h3>Vráceno: ${esc(itemName(r.item_id))}</h3>
    ${hasDep ? `<p style="margin:0">Kauce u nás: <b>${esc(kc(r.deposit_amount))}</b> · nájem ${esc(kc(r.rent_amount))} ${r.paid_status === 'unpaid' || r.paid_status === 'deposit' ? '<span class="muted">(nezaplacen)</span>' : `<span class="muted">(${esc(PAID[r.paid_status].toLowerCase())})</span>`}</p>` : `<p class="muted" style="margin:0">Kauce nebyla převzata.</p>`}
    ${pcOf(r) ? `<label class="f">Vráceno nepoužitých prášků (z ${pcOf(r)}, à ${POWDER} Kč)<input id="pr" type="number" inputmode="numeric" min="0" max="${pcOf(r)}" placeholder="0" value="${r.powder_returned || ''}"></label>` : ''}
    ${canDeduct ? `<label style="display:flex;gap:10px;align-items:center;min-height:44px;font-weight:600"><input id="ded" type="checkbox" style="width:22px;height:22px"${r.paid_status !== 'unpaid' || r.deposit_amount >= r.rent_amount ? ' checked' : ''}> Strhnout nájem <span id="rentv">${esc(kc(r.rent_amount))}</span> z kauce</label>` : ''}
    ${hasDep ? `<label class="f">Ponechat si navíc kvůli škodě (Kč)<input id="ret" type="number" inputmode="numeric" min="0" max="${r.deposit_amount}" placeholder="0"></label>
    <label class="f" id="whyw" style="display:none">Důvod<input id="why" placeholder="např. poškozená klouzačka"></label>
    <div class="card" style="background:var(--gsoft);margin:0;padding:12px 14px"><span class="muted">Vracíte zákazníkovi</span><b id="back" style="font-family:var(--head);font-size:28px"></b></div>` : ''}
    <div class="actions"><button class="btn primary" id="ok">Uložit vrácení</button><button class="btn ghost" data-close>Zrušit</button></div>`,
    (el) => {
      const g = (q) => el.querySelector(q);
      const prv = () => Math.min(pcOf(r), Math.max(0, Math.round(+(g('#pr')?.value) || 0)));
      const rentNow = () => r.rent_amount - prv() * POWDER;
      const calc = () => {
        if (g('#rentv')) g('#rentv').textContent = kc(rentNow());
        if (!hasDep) return null;
        const ded = g('#ded')?.checked ? rentNow() : 0, ret = Math.round(+g('#ret').value || 0);
        g('#whyw').style.display = ret > 0 ? 'flex' : 'none';
        const back = r.deposit_amount - ded - ret;
        g('#back').textContent = kc(back); g('#back').style.color = back < 0 ? 'var(--warn)' : '';
        return { ded, ret, back };
      };
      g('#pr')?.addEventListener('input', calc);
      if (hasDep) { g('#ret').addEventListener('input', calc); g('#ded')?.addEventListener('change', calc); calc(); }
      g('#ok').onclick = async () => {
        const f = { status: 'returned', deposit_returned_at: new Date().toISOString(), deposit_retained: 0, deposit_retained_reason: null };
        if (pcOf(r)) { f.powder_returned = prv(); f.rent_amount = rentNow(); }
        if (hasDep) {
          const c = calc(), why = g('#why').value.trim();
          if (c.back < 0) return toast('Stržená částka je vyšší než kauce');
          if (c.ret > 0 && !why) return toast('Napište důvod, proč si část necháváte');
          f.deposit_retained = c.ret; f.deposit_retained_reason = c.ret > 0 ? why : null;
          f.deposit_status = c.ret > 0 ? 'partial' : 'returned';
          if (c.ded) { f.paid_status = 'deposit'; f.paid_at = new Date().toISOString(); }
          else if (r.paid_status === 'deposit') { f.paid_status = 'unpaid'; f.paid_at = null; }
        }
        closeSheet();
        if (await patch(r, f, 'Uloženo') && hasDep) mailSheet(r, 'depositOut', 'Poslat vyúčtování kauce');
      };
    });
  },
  unreturn: async (r) => {
    if (!confirm('Vrátit rezervaci zpět do „Půjčeno“? Kauce se vrátí do stavu „u nás“.')) return;
    await patch(r, { status: 'confirmed', deposit_returned_at: null, deposit_retained: 0, deposit_retained_reason: null,
      ...(r.powder_returned ? { rent_amount: r.rent_amount + r.powder_returned * POWDER, powder_returned: null } : {}),
      deposit_status: ['returned', 'partial'].includes(r.deposit_status) ? 'received' : r.deposit_status,
      ...(r.paid_status === 'deposit' ? { paid_status: 'unpaid', paid_at: null } : {}) }, 'Vráceno zpět do půjčeno');
  },
  depFix: (r) => sheet(`<h3>Stav kauce ${esc(kc(r.deposit_amount))}</h3>
    <p class="muted" style="margin:0">Teď: ${{ none: 'kauce nepřijata', received: 'kauce u nás', returned: 'kauce vrácena', partial: 'část kauce zadržena' }[r.deposit_status] || r.deposit_status}</p>
    <div class="choices">
      <button class="btn ghost" data-d="none">Kauce nepřijata</button>
      <button class="btn ghost" data-d="received">Kauce u nás (přijata)</button>
      <button class="btn ghost" data-d="returned">Kauce vrácena celá</button>
    </div>
    <p class="muted" style="margin:6px 0 0;font-weight:600">Nebo část zadržena:</p>
    <label class="f">Kolik zadrženo (Kč)<input id="ret" type="number" inputmode="numeric" min="1" max="${r.deposit_amount}" value="${r.deposit_retained || ''}"></label>
    <label class="f">Důvod<input id="why" value="${esc(r.deposit_retained_reason || '')}"></label>
    <div class="actions"><button class="btn accent" id="part">Uložit jako zadrženou část</button><button class="btn ghost" data-close>Zrušit</button></div>`,
  (el) => {
    const now = new Date().toISOString();
    const save = async (st, retained, reason) => {
      closeSheet();
      await patch(r, {
        deposit_status: st, deposit_retained: retained, deposit_retained_reason: reason || null,
        deposit_received_at: st === 'none' ? null : (r.deposit_received_at || now),
        deposit_returned_at: st === 'returned' || st === 'partial' ? (r.deposit_returned_at || now) : null,
      }, 'Uloženo');
    };
    el.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => save(b.dataset.d, 0, '')));
    el.querySelector('#part').onclick = () => {
      const v = Math.round(+el.querySelector('#ret').value || 0), w = el.querySelector('#why').value.trim();
      if (v <= 0 || v > r.deposit_amount) return toast('Zadejte částku do výše kauce');
      if (!w) return toast('Napište důvod');
      save('partial', v, w);
    };
  }),
  eet: (r) => eetResSheet(r),
  qr: (r) => qrSheet(r),
  cal: (r) => { window.open(gcalUrl(r), '_blank', 'noopener'); },
  cancel: (r) => {
    const paid = r.paid_status !== 'unpaid', dep = r.deposit_status === 'received';
    sheet(`<h3>Storno rezervace</h3>
      <p style="margin:0"><b>${esc(r.customer_name)}</b>, ${esc(itemName(r.item_id))}, ${esc(range(r))}</p>
      <p class="muted" style="margin:0;font-size:13px">${esc(itemName(r.item_id))} bude v kalendáři zase volný a rezervace přejde do Archivu (Zrušeno).</p>
      ${paid ? `<label style="display:flex;gap:10px;align-items:center;min-height:44px"><input id="cp" type="checkbox" checked style="width:20px;height:20px"> Nájem ${esc(kc(r.rent_amount))} se zákazníkovi vrací, zrušit zaplacení</label>` : ''}
      ${dep ? `<label style="display:flex;gap:10px;align-items:center;min-height:44px"><input id="cd" type="checkbox" checked style="width:20px;height:20px"> Kauci ${esc(kc(r.deposit_amount))} jsem zákazníkovi vrátil</label>` : ''}
      <div class="actions"><button class="btn danger" id="cok">Stornovat</button><button class="btn ghost" data-close>Zpět</button></div>`,
    (el) => {
      el.querySelector('#cok').onclick = async () => {
        const f = { status: 'cancelled' };
        if (paid && el.querySelector('#cp').checked) { f.paid_status = 'unpaid'; f.paid_at = null; }
        if (dep && el.querySelector('#cd').checked) { f.deposit_status = 'returned'; f.deposit_returned_at = new Date().toISOString(); f.deposit_retained = 0; }
        closeSheet(); await patch(r, f, 'Rezervace stornována');
      };
    });
  },
  purge: (r) => {
    if (r.paid_status !== 'unpaid' || r.deposit_status === 'received') { toast('Rezervace má platbu nebo kauci. Nejdřív ji stornujte, smazat jde jen poptávka bez peněz.'); return; }
    sheet(`<h3>Smazat poptávku úplně?</h3>
      <p style="margin:0"><b>${esc(r.customer_name)}</b>, ${esc(itemName(r.item_id))}, ${esc(range(r))}</p>
      <p class="muted" style="margin:0;font-size:13px">Poptávka zmizí z aplikace i z kalendáře a nepůjde vrátit zpět. Pokud ji jen nechcete řešit, stačí Odmítnout nebo Storno, zůstane pak v Archivu.</p>
      <div class="actions"><button class="btn danger" id="pok">Smazat úplně</button><button class="btn ghost" data-close>Zpět</button></div>`,
    (el) => {
      el.querySelector('#pok').onclick = async () => {
        const { error } = await sb.from('pj_reservations').delete().eq('id', r.id);
        if (error) { toast('Smazání se nepovedlo: ' + error.message); return; }
        closeSheet(); await dust(document.querySelector(`.it[data-id="${r.id}"]`));
        S.res = S.res.filter((x) => x.id !== r.id); render();
        toastUndo(`Smazáno: ${r.customer_name}`, async () => {
          const back = await sb.from('pj_reservations').insert(r).select().single();
          if (back.error) return toast('Obnovení se nepovedlo: ' + back.error.message);
          S.res.push(back.data); S.res.sort((a, b) => a.start_date.localeCompare(b.start_date)); render();
        });
      };
    });
  },
  mail: (r) => mailSheet(r, r.status === 'pending' ? 'confirm' : r.deposit_status === 'received' ? 'depositIn' : 'confirm', 'Napsat zákazníkovi'),
  edit: (r) => {
    const opts = S.items.map((i) => `<option value="${i.id}"${i.id === r.item_id ? ' selected' : ''}>${esc(i.name)}</option>`).join('');
    sheet(`<h3>Upravit rezervaci <span class="muted" style="font-size:15px">#${esc(r.code)}</span></h3>
      <label class="f">Co<select id="ei">${opts}</select></label>
      <div style="display:flex;gap:10px"><label class="f" style="flex:1">Od<input id="ef" type="date" value="${r.start_date}"></label><label class="f" style="flex:1">Do<input id="et" type="date" value="${r.end_date}"></label></div>
      <label class="f">Jméno<input id="en" autocomplete="off" value="${esc(r.customer_name)}"></label>
      <label class="f">Telefon<input id="ep" type="tel" value="${esc(r.phone || '')}"></label>
      <label class="f">E-mail<input id="ee" type="email" value="${esc(r.email || '')}"></label>
      <label class="f">Adresa<input id="ea" autocomplete="off" value="${esc(r.address || '')}"></label>
      <label class="f" id="epw"${r.item_id === 'cistic' ? '' : ' hidden'}>Počet prášků<input id="epc" type="number" inputmode="numeric" min="0" placeholder="doplňte číslo" value="${r.powder_count != null ? r.powder_count : ''}"></label>
      <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input id="ed" type="checkbox" style="width:20px;height:20px"${r.delivery ? ' checked' : ''}> Dovoz</label>
      <div style="display:flex;gap:10px"><label class="f" style="flex:1">Nájem (Kč)<input id="er" type="number" inputmode="numeric" min="0" value="${r.rent_amount}"></label><label class="f" style="flex:1">Kauce (Kč)<input id="ek" type="number" inputmode="numeric" min="0" value="${r.deposit_amount}"></label></div>
      <label class="f">Poznámka zákazníka<textarea id="eno" style="min-height:80px">${esc(r.note || '')}</textarea></label>
      <p id="esum" class="muted" style="margin:0"></p>
      <div class="actions"><button class="btn primary" id="esave">Uložit změny</button><button class="btn ghost" data-close>Zrušit</button></div>`,
    (el) => {
      const g = (id) => el.querySelector(id);
      let manual = false;
      livePhone(g('#ep'));
      const powderToggle = () => { g('#epw').hidden = g('#ei').value !== 'cistic'; };
      g('#ei').addEventListener('change', powderToggle);
      g('#epc').addEventListener('input', () => check(true));
      ['#er', '#ek'].forEach((q) => g(q).addEventListener('input', () => { manual = true; }));
      const check = (recalc) => {
        const it = S.items.find((i) => i.id === g('#ei').value), f = g('#ef').value, to = g('#et').value;
        if (!f || !to || to < f) { g('#esum').textContent = 'Zkontrolujte termín.'; return null; }
        const n = Math.round((pd(to) - pd(f)) / 86400000) + 1;
        const pcv = it.id === 'cistic' ? Math.max(0, Math.round(+g('#epc').value || 0)) : 0;
        if (recalc && !manual) { g('#er').value = n * it.price + pcv * POWDER; g('#ek').value = it.deposit; }
        const clash = S.res.find((x) => x.id !== r.id && x.item_id === it.id && ['pending', 'confirmed'].includes(x.status) && x.start_date <= to && x.end_date >= f);
        g('#esum').innerHTML = `${daysWord(n)}` + (clash ? `<br><span style="color:#8A2E0A;font-weight:700">Pozor, kříží se s rezervací ${esc(clash.customer_name)} (${esc(range(clash))}).</span>` : '') + closedWarn(f, to, it.id);
        return { it, f, to };
      };
      ['#ei', '#ef', '#et'].forEach((q) => g(q).addEventListener('change', () => { if (g('#et').value < g('#ef').value) g('#et').value = g('#ef').value; check(true); }));
      check(false);
      g('#esave').onclick = async () => {
        const c = check(false); if (!c) return;
        const name = g('#en').value.trim(), phone = fmtPhone(g('#ep').value);
        if (name.length < 2) return toast('Vyplňte jméno');
        if (phone.length < 6) return toast('Vyplňte telefon');
        const rent = Math.round(+g('#er').value), dep = Math.round(+g('#ek').value);
        if (!(rent >= 0) || !(dep >= 0)) return toast('Zkontrolujte částky');
        closeSheet();
        await patch(r, { item_id: c.it.id, start_date: c.f, end_date: c.to, customer_name: name, phone, email: g('#ee').value.trim() || null,
          address: g('#ea').value.trim() || null, delivery: g('#ed').checked, powder_count: c.it.id === 'cistic' && g('#epc').value !== '' ? Math.max(0, Math.round(+g('#epc').value)) : null, rent_amount: rent, deposit_amount: dep, note: g('#eno').value.trim() || null }, 'Změny uloženy');
      };
    });
  },
  note: (r) => sheet(`<h3>Poznámka pro sebe</h3><label class="f">Poznámka<textarea id="an" style="min-height:120px">${esc(r.admin_note || '')}</textarea></label>
    <div class="actions"><button class="btn primary" id="sv">Uložit</button><button class="btn ghost" data-close>Zrušit</button></div>`,
  (el) => (el.querySelector('#sv').onclick = async () => { closeSheet(); await patch(r, { admin_note: el.querySelector('#an').value }, 'Uloženo'); })),
};

/* ---------- řádek, náhled ---------- */
const STL = { pending: 'Nová', confirmed: 'Potvrzeno', returned: 'Vráceno', rejected: 'Odmítnuto', cancelled: 'Storno' };
const info = (t) => `<button class="i" data-info="${esc(t)}" aria-label="Vysvětlení">i</button>`;
let LAST = Date.now(); try { const v = +localStorage.getItem('pj-seen'); if (v) LAST = v; } catch {}
document.addEventListener('visibilitychange', () => { if (document.hidden) { try { localStorage.setItem('pj-seen', String(Date.now())); } catch {} } });

/* co je u rezervace potřeba udělat jako další krok: [akce, popisek] */
function nextStep(r) {
  const t = todayIso();
  if (r.status === 'pending') return ['confirm', 'Potvrdit'];
  if (r.status === 'confirmed') {
    if (r.deposit_status === 'none' && r.start_date <= t) return ['depIn', 'Vzít kauci'];
    if (r.deposit_status === 'none' && r.paid_status === 'unpaid') return ['depIn', 'Vzít kauci'];
    if (r.start_date <= t) return ['back', 'Vráceno'];
    return null;
  }
  if (r.status === 'returned' && r.paid_status === 'unpaid') return ['paid', 'Zaplaceno?'];
  return null;
}
function dateCls(r) {
  if (r.status !== 'confirmed') return '';
  const t = todayIso(), x = new Date(); x.setDate(x.getDate() + 1); const tm = iso(x);
  const d = r.start_date > t ? r.start_date : r.end_date;
  return d < t ? ' now' : d === t ? ' now' : d === tm ? ' soon' : '';
}
function warnTags(r) {
  const out = [], t = todayIso(), er = S.eet[r.id] || [];
  if (r.status === 'confirmed' && r.end_date < t) out.push('<span class="tag warn">Mělo být vráceno</span>');
  if (r.status === 'returned' && r.paid_status === 'unpaid') out.push('<span class="tag warn">Nezaplaceno</span>');
  if (r.delivery && ['pending', 'confirmed'].includes(r.status)) out.push('<span class="tag warn">Dovoz</span>');
  if (er.some((x) => x.status === 'error')) out.push('<span class="tag warn">EET chyba</span>');
  else if (er.some((x) => x.status === 'pending')) out.push('<span class="tag warn">EET čeká</span>');
  return out.join('');
}
function row(r, o = {}) {
  const step = o.step ? nextStep(r) : null;
  const fresh = r.status === 'pending' && r.created_at && new Date(r.created_at).getTime() > LAST ? ' fresh' : '';
  return `<div class="it s-${r.status}${fresh}" data-id="${r.id}">
    <div class="line"><button class="hd" data-open="${r.id}">
      <span class="t1"><b>${esc(r.customer_name)}</b>${o.status ? `<span class="tag">${STL[r.status]}</span>` : ''}${warnTags(r)}</span>
      <span class="t2"><span class="due${dateCls(r)}">${esc(range(r))}</span> ${esc(itemName(r.item_id))}${step ? '' : ` · ${kc(r.rent_amount)}`}</span></button>
    ${step ? `<button class="btn sm primary" data-a="${step[0]}">${step[1]}</button>` : ''}</div></div>`;
}
function detail(r) {
  const b = (a, l, c = 'ghost') => `<button class="btn sm ${c}" data-a="${a}">${l}</button>`;
  const step = nextStep(r), main = step?.[0];
  const money = [], msg = [], more = [];
  if (r.status === 'confirmed' || r.status === 'returned') {
    if (main !== 'paid') money.push(b('paid', r.paid_status === 'unpaid' ? 'Zaplaceno' : 'Platba'));
    if (main !== 'depIn') money.push(b(r.status === 'confirmed' && r.deposit_status === 'none' ? 'depIn' : 'depFix', 'Kauce'));
    if (r.status === 'confirmed') money.push(b('qr', 'QR platba'));
    if (eetOn()) money.push(b('eet', 'EET'));
  }
  if (r.phone) msg.push(`<a class="btn sm ghost" href="tel:${esc(r.phone.replace(/\s/g, ''))}">Zavolat</a>`);
  if (r.email) msg.push(b('mail', 'E-mail'));
  if (['pending', 'confirmed'].includes(r.status)) msg.push(b('cal', 'Do kalendáře'));
  if (['pending', 'confirmed', 'returned'].includes(r.status)) more.push(b('edit', 'Upravit'));
  more.push(b('note', 'Poznámka'));
  if (r.status === 'confirmed' && main !== 'back') more.push(b('back', 'Vráceno'));
  if (r.status === 'returned') more.push(b('unreturn', 'Zpět do půjčeno'));
  if (r.status === 'pending') more.push(b('reject', 'Odmítnout', 'danger'));
  if (['pending', 'confirmed'].includes(r.status)) more.push(b('cancel', 'Storno', 'danger'));
  if (['pending', 'rejected', 'cancelled'].includes(r.status)) more.push(b('purge', 'Smazat', 'danger'));
  const dep = { none: 'nepřijata', received: 'u nás', returned: 'vrácena', partial: `zadrženo ${kc(r.deposit_retained)}` }[r.deposit_status];
  const er = S.eet[r.id] || [];
  const kv = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : '');
  const group = (t, a) => (a.length ? `<div class="grp"><span>${t}</span><div class="actions">${a.join('')}</div></div>` : '');
  return `<div data-id="${r.id}"><h3>${esc(r.customer_name)}</h3>
    <p class="sub">${esc(itemName(r.item_id))} · ${esc(range(r))} · ${daysWord(nDays(r))} <span class="tag">${STL[r.status]}</span>${warnTags(r)}</p>
    <dl>${kv('Nájem', `<b>${kc(r.rent_amount)}</b> · ${PAID[r.paid_status].toLowerCase()}`)}${kv('Kauce', `<b>${kc(r.deposit_amount)}</b> · ${dep}`)}
      ${kv('Telefon', r.phone ? esc(fmtPhone(r.phone)) : '')}${kv('E-mail', r.email ? esc(r.email) : '')}
      ${kv('Adresa', r.address ? `<a href="https://mapy.cz/?q=${encodeURIComponent(r.address)}" target="_blank" rel="noopener">${esc(r.address)}</a>` : '')}
      ${kv('Vzkaz', r.note ? esc(r.note) : '')}${kv('Moje pozn.', r.admin_note ? esc(r.admin_note) : '')}
      ${kv('EET', er.length ? `${kc(er.filter((x) => x.status === 'ok').reduce((a, x) => a + Number(x.amount), 0))} zaevidováno` : '')}
      ${kv('Číslo', `#${esc(r.code)}${madeAt(r) ? ` · ${madeAt(r)}` : ''}`)}</dl>
    ${step ? `<button class="btn primary wide" data-a="${step[0]}">${step[1]}</button>` : ''}
    ${group('Peníze', money)}${group('Zákazník', msg)}${group('Rezervace', more)}</div>`;
}
function showDetail(it) {
  const r = S.res.find((x) => x.id === it.dataset.id);
  if (!r) { const x = S.hist.find((z) => String(z.id) === it.dataset.id); if (!x) return;
    return openQL(it, `<h3>${esc(x.customer_name)}</h3><p class="sub">${esc(itemName(x.item_id))} · ${MONTHS[x.month - 1]} ${x.year}${x.kind === 'sale' ? ' · prodej' : ''}</p><dl><dt>Částka</dt><dd><b>${kc(x.amount)}</b></dd>${x.note ? `<dt>Poznámka</dt><dd>${esc(x.note)}</dd>` : ''}</dl>`); }
  openQL(it, detail(r), (ov) => ov.addEventListener('click', (e) => { const a = e.target.closest('[data-a]'); if (a) { closeQL(true); ACT[a.dataset.a](r); } }));
}
async function toggleInline(it) {
  let bd = it.querySelector(':scope>.bd');
  if (bd) { if (!calm()) await genie(bd, false).finished.catch(() => {}); bd.remove(); return; }
  const r = S.res.find((x) => x.id === it.dataset.id); if (!r) return;
  bd = document.createElement('div'); bd.className = 'bd'; bd.innerHTML = detail(r); it.appendChild(bd);
  if (!calm()) genie(bd, true);
}
/* sbalovací sekce */
let CLOSED = []; try { CLOSED = JSON.parse(localStorage.getItem('pj-closed') || '[]'); } catch {}
const section = (key, title, count, body, extra = '') => `<details class="blk" data-key="${key}"${CLOSED.includes(key) ? '' : ' open'}><summary>${title} <em>${count}</em>${extra}</summary><div class="in">${body}</div></details>`;
function wireSections() {
  app.querySelectorAll('details.blk').forEach((d) => d.querySelector('summary').addEventListener('click', async (e) => {
    if (e.target.closest('button')) return;
    e.preventDefault(); if (d.dataset.anim) return; d.dataset.anim = '1';
    const w = d.querySelector(':scope>.in'), closing = d.open;
    CLOSED = CLOSED.filter((k) => k !== d.dataset.key); if (closing) CLOSED.push(d.dataset.key);
    try { localStorage.setItem('pj-closed', JSON.stringify(CLOSED)); } catch {}
    if (closing) { if (!calm()) await genie(w, false).finished.catch(() => {}); d.open = false; }
    else { d.open = true; if (!calm()) await genie(w, true).finished.catch(() => {}); }
    delete d.dataset.anim;
  }));
}

/* ---------- pohledy ---------- */
function viewTed() {
  const t = todayIso();
  const pend = S.res.filter((r) => r.status === 'pending');
  const conf = S.res.filter((r) => r.status === 'confirmed');
  const now = conf.filter((r) => r.start_date <= t), next = conf.filter((r) => r.start_date > t);
  const owe = S.res.filter((r) => r.status === 'returned' && r.paid_status === 'unpaid');
  const list = (a) => a.map((r) => row(r, { step: true })).join('');
  const sec = (k, title, a) => (a.length ? section(k, title, a.length, list(a)) : '');
  return (sec('pend', 'Nové poptávky', pend) + sec('now', 'Půjčeno teď', now) + sec('next', 'Nadcházející', next) + sec('owe', 'Čeká na zaplacení', owe))
    || `<div class="empty">Teď není co řešit.</div>`;
}
const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
/* vrácené rezervace z aplikace se počítají do historie spolu s tabulkou */
const RF = [['aktivni', 'Aktivní'], ['hotove', 'Hotové'], ['zrusene', 'Zrušené'], ['vse', 'Vše']];
function viewRezervace() {
  const o = S.ov, q = o.q.trim().toLowerCase();
  const ok = { aktivni: ['pending', 'confirmed'], hotove: ['returned'], zrusene: ['rejected', 'cancelled'], vse: ['pending', 'confirmed', 'returned', 'rejected', 'cancelled'] }[o.st];
  const old = o.st === 'hotove' || o.st === 'vse' ? S.hist : [];
  const years = [...new Set(S.hist.map((h) => h.year).concat(S.res.map((r) => +r.start_date.slice(0, 4))))].sort((a, b) => b - a);
  const hit = (vals) => !q || vals.some((v) => String(v || '').toLowerCase().includes(q));
  const all = S.res.filter((r) => ok.includes(r.status) && hit([r.customer_name, r.phone, r.email, r.address, r.code, r.note, r.admin_note]))
    .map((r) => ({ y: +r.start_date.slice(0, 4), m: +r.start_date.slice(5, 7), d: r.start_date, item: r.item_id, sum: ['rejected', 'cancelled'].includes(r.status) ? 0 : r.rent_amount, html: () => row(r, { status: o.st === 'vse' || o.st === 'zrusene' }) }))
    .concat(old.filter((h) => hit([h.customer_name, h.note])).map((h) => ({ y: h.year, m: h.month, d: `${h.year}-${String(h.month).padStart(2, '0')}-00`, item: h.item_id, sum: h.amount,
      html: () => `<div class="it" data-id="${h.id}"><div class="line"><button class="hd" data-open="${h.id}"><span class="t1"><b>${esc(h.customer_name)}</b>${h.kind === 'sale' ? '<span class="tag">Prodej</span>' : ''}</span><span class="t2">${MONTHS[h.month - 1]} · ${esc(itemName(h.item_id))} · ${kc(h.amount)}</span></button></div></div>` })))
    .filter((x) => (o.item === 'vse' || x.item === o.item) && (o.year === 'vse' || x.y === +o.year))
    .sort((a, b) => (o.st === 'aktivni' ? a.d.localeCompare(b.d) : b.d.localeCompare(a.d)));
  const opt = (v, l, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${esc(l)}</option>`;
  const groups = []; all.forEach((x) => { const k = `${x.y}-${x.m}`; let g = groups[groups.length - 1]; if (!g || g.k !== k) groups.push((g = { k, x, a: [] })); g.a.push(x); });
  return `<div class="seg full">${RF.map(([k, l]) => `<button data-ovst="${k}" aria-pressed="${o.st === k}">${l}</button>`).join('')}</div>
    <div class="filters"><select id="fit" aria-label="Věc">${opt('vse', 'Všechny věci', o.item)}${S.items.map((i) => opt(i.id, i.short_name || i.name, o.item)).join('')}</select>
    <select id="fyr" aria-label="Rok">${opt('vse', 'Všechny roky', o.year)}${years.map((y) => opt(y, y, o.year)).join('')}</select></div>
    <input id="ovq" type="search" placeholder="Hledat jméno, telefon, kód…" value="${esc(o.q)}">
    <p class="sum">Celkem <b>${all.length}</b> · nájem <b>${kc(all.reduce((a, x) => a + x.sum, 0))}</b>${info('Hotové zahrnují i starší výpůjčky z tabulky (u nich je známý jen měsíc). Zrušené a odmítnuté se do nájmu nepočítají.')}</p>` +
    (groups.map((g) => section('m' + g.k, `${MONTHS[g.x.m - 1]} ${g.x.y}`, g.a.length, g.a.map((x) => x.html()).join(''))).join('') || `<div class="empty">Nic nenalezeno.</div>`);
}
async function loadStats() {
  const { data, error } = await sb.rpc('pj_stats', { p_days: S.statDays });
  if (error) { toast('Statistiky se nenačetly: ' + error.message); return; }
  (data.daily || []).forEach((x) => { x.d = String(x.d).slice(0, 10); });
  S.stats = data; if (S.tab === 'navstevy') render();
}
const PAGE_NAMES = { '/': 'Úvod', '/skakaci-hrad': 'Skákací hrad', '/cistic-kobercu': 'Čistič koberců', '/nosic-kol': 'Nosič kol', '/stresni-box': 'Střešní box', '/pricniky': 'Příčníky', '/odvlhcovac': 'Odvlhčovač', '/podminky': 'Podmínky zapůjčení', '/gdpr': 'GDPR', '/404': 'Nenalezeno' };
const DEVS = { mobile: 'Telefon', tablet: 'Tablet', desktop: 'Počítač', '?': 'Neznámé' };
function viewNavstevy() {
  const st = S.stats;
  const chips = [7, 30, 90].map((d) => `<button data-sd="${d}" aria-pressed="${S.statDays === d}">${d} dní</button>`).join('');
  if (!st) { loadStats(); return `<h2>Návštěvnost</h2><div class="seg">${chips}</div><div class="empty">Načítám…</div>`; }
  const delta = (a, b) => (b > 0 ? `<span class="muted" style="font-size:13px">${a >= b ? '▲' : '▼'} ${Math.abs(Math.round(((a - b) / b) * 100))} % proti předchozím ${S.statDays} dnům</span>` : '<span class="muted" style="font-size:13px">&nbsp;</span>');
  const tile = (l, v, d) => `<div class="card" style="flex:1;min-width:150px;padding:14px 16px;gap:2px"><span class="muted">${l}</span><b style="font-family:var(--head);font-size:32px">${v}</b>${d}</div>`;
  const M = S.statMetric === 'views' ? 'views' : 'visits';
  const max = Math.max(1, ...st.daily.map((x) => x[M]));
  const dayLine = (x) => `<b>${WD[pd(x.d).getDay()]} ${dmy(x.d)}</b>: ${x.visits} ${x.visits === 1 ? 'návštěva' : x.visits >= 2 && x.visits <= 4 ? 'návštěvy' : 'návštěv'} · ${x.views} zobrazení stránek`;
  const cols = st.daily.map((x) => { const dow = pd(x.d).getDay(), we = dow === 0 || dow === 6, td = x.d === todayIso();
    return `<div class="dcol" data-day="${x.d}" data-line="${esc(dayLine(x))}" style="flex:0 0 30px;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;${we ? 'background:var(--gsoft);border-radius:8px;' : ''}">
      <div style="height:100px;width:100%;display:flex;align-items:flex-end;justify-content:center"><div style="width:18px;height:${x[M] ? Math.max(4, Math.round((x[M] / max) * 100)) : 2}%;background:${td ? 'var(--accent)' : x[M] ? 'var(--green)' : 'var(--line)'};border-radius:5px 5px 0 0"></div></div>
      <b style="font-size:12px;${x[M] ? '' : 'color:var(--muted);font-weight:500'}">${x[M]}</b>
      <span style="font-size:11px;line-height:1.1;color:${td ? 'var(--accent)' : 'var(--muted)'};font-weight:${td ? 800 : 500}">${pd(x.d).getDate()}.${pd(x.d).getMonth() + 1}.</span>
      <span style="font-size:10px;color:var(--muted)">${WD[dow]}</span></div>`; }).join('');
  const tot = st.daily.length, avg = (st[M] / tot).toFixed(1).replace('.', ',');
  const best = st.daily.reduce((m, x) => (x[M] > m[M] ? x : m), st.daily[0]);
  const pageName = (pth) => { const k = pth === '/' ? '/' : pth.replace(/\.html$/, '').replace(/\/$/, ''); return PAGE_NAMES[k] || pth; };
  const list = (rows, name, key, unit) => rows.length ? rows.map((x) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid var(--line)"><span>${esc(name(x))}</span><b>${x[key]}${unit || ''}</b></div>`).join('') : '<div class="muted">Zatím nic.</div>';
  const today = st.daily[st.daily.length - 1] || { views: 0, visits: 0 };
  return `<h2>Návštěvnost</h2><div class="seg">${chips}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">${tile('Návštěvy', st.visits, delta(st.visits, st.prev_visits))}${tile('Zobrazení stránek', st.views, delta(st.views, st.prev_views))}</div>
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>Po dnech${info('Klepněte na sloupec a nahoře uvidíte podrobnosti dne. Zelené pozadí je víkend. Do stran se posunete na starší dny.')}</b><div class="seg" style="margin:0"><button data-sm="visits" aria-pressed="${M === 'visits'}">Návštěvy</button><button data-sm="views" aria-pressed="${M === 'views'}">Zobrazení</button></div></div>
      <div id="dline" style="background:var(--gsoft);border-radius:12px;padding:8px 12px;font-size:14px;min-height:20px">${dayLine(today)}</div>
      <div class="dchart" style="display:flex;gap:2px;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch">${cols}</div>
      <div class="muted" style="font-size:13px">Průměr: <b style="color:var(--ink)">${avg}</b> ${M === 'visits' ? 'návštěv' : 'zobrazení'} denně · nejlepší den: <b style="color:var(--ink)">${dm(best.d)} (${best[M]})</b></div></div>
    <details class="card" open><summary style="cursor:pointer;font-weight:700">Zájem o položky${info('Zobr. = zobrazení stránky položky. Výběr = kolik návštěvníků si ji vybralo v rezervaci. Termín = kolik z nich zvolilo datum. Poptávky = odeslané poptávky. Kontakt = klepnutí na telefon nebo e-mail. Údaje o výběru od 20. 11. 2026.')}</summary>
      <div class="muted" style="font-size:12px;display:grid;grid-template-columns:1fr repeat(4,48px);gap:4px;padding:6px 0;text-align:right"><span style="text-align:left">Položka</span><span>Zobr.</span><span>Výběr</span><span>Termín</span><span>Poptávky</span></div>
      ${(st.items || []).map((x) => `<div style="display:grid;grid-template-columns:1fr repeat(4,48px);gap:4px;padding:6px 0;border-top:1px solid var(--line);text-align:right"><span style="text-align:left">${esc(itemName(x.id))}${x.contacts ? ` <span class="muted" style="font-size:12px">· ${x.contacts}× kontakt</span>` : ''}</span><b>${x.views}</b><b>${x.picks}</b><b>${x.dates}</b><b>${x.requests}</b></div>`).join('') || '<div class="muted">Zatím nic.</div>'}
      </details>
    <div class="card"><b>Nejnavštěvovanější stránky</b>${list(st.pages, (x) => pageName(x.path), 'views', '×')}</div>
    <div class="card"><b>Odkud lidé přišli</b>${list(st.refs, (x) => x.ref || 'Přímo / nezjištěno', 'visits', '')}</div>
    <div class="card"><b>Zařízení</b>${list(st.devices, (x) => DEVS[x.device] || x.device, 'visits', '')}</div>
    <p class="sum">Jak se počítá ${info('Návštěva = jedno otevřené okno prohlížeče. Počítá se anonymně, bez cookies a IP adres. Vaše návštěvy z tohoto zařízení se nepočítají.')}</p>`;
}
function viewKalendar() {
  const MON = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
  const SHORT = { hrad: 'Hrad', cistic: 'Čistič', nosic: 'Nosič', box: 'Box', pricniky: 'Příčn.', odvlhcovac: 'Odvlh.' };
  const y = S.calY, m = S.calM, cnt = new Date(y, m + 1, 0).getDate(), t = todayIso();
  const items = S.items.filter((i) => i.active);
  const live = S.res.filter((x) => ['pending', 'confirmed', 'returned'].includes(x.status));
  const first = (s) => esc(String(s).trim().split(/\s+/)[0]).slice(0, 7);
  let rows = '';
  for (let d = 1; d <= cnt; d++) {
    const s = iso(new Date(y, m, d)), dow = new Date(y, m, d).getDay(), we = dow === 0 || dow === 6;
    rows += `<div class="kr${we ? ' we' : ''}${s === t ? ' today' : ''}"><div class="kd"><b>${d}.</b><span>${WD[dow]}</span></div>`;
    for (const it of items) {
      const r = live.find((x) => x.item_id === it.id && x.start_date <= s && x.end_date >= s);
      if (!r) { rows += S.closures.some((c) => (!c.item_id || c.item_id === it.id) && c.start_date <= s && c.end_date >= s) ? '<div class="kc cl"></div>' : '<div class="kc"></div>'; continue; }
      const st = r.start_date === s || d === 1, en = r.end_date === s || d === cnt;
      rows += `<button class="kc on ${r.status === 'pending' ? 'p' : r.status === 'returned' ? 'r' : ''}${st ? ' st' : ''}${en ? ' en' : ''}" data-open="${r.id}" data-id="${r.id}" aria-label="${esc(it.short_name)} ${d}. – ${esc(r.customer_name)}">${st ? first(r.customer_name) : ''}</button>`;
    }
    rows += '</div>';
  }
  const head = `<div class="kr kh"><div class="kd"></div>${items.map((it) => `<div class="kc">${esc(SHORT[it.id] || it.short_name)}</div>`).join('')}</div>`;
  const monthRes = live.filter((x) => x.start_date <= iso(new Date(y, m, cnt)) && x.end_date >= iso(new Date(y, m, 1)));
  return `<div class="cal-wrap">
    <div class="cal-nav"><button data-cal="-1" aria-label="Předchozí měsíc">‹</button><b>${MON[m]} ${y}</b><button data-cal="1" aria-label="Další měsíc">›</button></div>
    <div style="margin:0 0 8px"><button class="btn ghost" id="closeDays" style="min-height:40px">Zavřené dny${S.closures.some((c) => c.end_date >= t) ? ' (' + S.closures.filter((c) => c.end_date >= t).length + ')' : ''}</button></div>
    <div class="kgrid" style="--n:${items.length}">${head}${rows}</div>
    <p class="muted" style="font-size:12px;margin:8px 0 0;display:flex;gap:14px;flex-wrap:wrap"><span><i class="lg" style="background:#1F4D3A"></i>potvrzeno</span><span><i class="lg" style="background:#FF7A3D"></i>čeká</span><span><i class="lg" style="background:#9DB5A8"></i>vráceno</span><span><i class="lg" style="background:repeating-linear-gradient(45deg,#cfc7ba,#cfc7ba 3px,#eee8de 3px,#eee8de 6px)"></i>zavřeno / servis</span><span>Klepnutím otevřete</span></p></div>
    <p class="muted" style="margin:10px 2px 0;font-size:13px">Tento měsíc: <b style="color:var(--ink)">${monthRes.length}</b> rezervací</p>`;
}

/* ---------- zavřené dny (pro všechny věci) ---------- */
function closedWarn(f, to, itemId) {
  const c = S.closures.find((x) => (!x.item_id || x.item_id === itemId) && x.start_date <= to && x.end_date >= f);
  return c ? `<br><span style="color:#8A2E0A;font-weight:700">Pozor, v tomto termínu je zavřeno (${esc(range(c))}${c.reason ? ', ' + esc(c.reason) : ''}).</span>` : '';
}
const closureWho = (c) => (c.item_id ? esc((S.items.find((i) => i.id === c.item_id) || {}).name || c.item_id) : 'Všechno');
function closuresSheet() {
  const t = todayIso();
  const list = () => S.closures.filter((c) => c.end_date >= t).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const body = () => `<h3>Zavřené dny</h3>
    <p class="muted" style="margin:0;font-size:13px">V těchto dnech si na webu nikdo nemůže rezervovat vybranou věc (nebo nic, když zavřete všechno). Už přijaté rezervace se tím nemění.</p>
    ${list().length ? list().map((c) => `<div class="card" style="display:flex;align-items:center;gap:10px;justify-content:space-between"><div><b>${esc(range(c))}</b><div style="font-size:13px;font-weight:700;color:var(--green)">${closureWho(c)}</div>${c.reason ? `<div class="muted" style="font-size:13px">${esc(c.reason)}</div>` : ''}</div><button class="btn danger" data-del="${c.id}" style="min-height:40px">Smazat</button></div>`).join('') : '<p class="muted" style="margin:0">Teď není zavřeno žádné období.</p>'}
    <h3 style="margin-top:6px">Zavřít další dny</h3>
    <label class="f">Co zavřít<select id="ci"><option value="">Všechno (dovolená, nejsem doma)</option>${S.items.filter((i) => i.active).map((i) => `<option value="${i.id}">Jen ${esc(i.name)} (např. servis)</option>`).join('')}</select></label>
    <div style="display:flex;gap:10px"><label class="f" style="flex:1">Od<input id="cf" type="date" value="${t}" min="${t}"></label><label class="f" style="flex:1">Do<input id="ct" type="date" value="${t}" min="${t}"></label></div>
    <label class="f">Důvod (jen pro vás, nepovinné)<input id="cr" autocomplete="off" placeholder="např. dovolená, servis"></label>
    <p id="cw" style="margin:0;font-size:13px"></p>
    <div class="actions"><button class="btn primary" id="csave">Zavřít tyto dny</button><button class="btn ghost" data-close>Hotovo</button></div>`;
  const init = (el) => {
    const g = (id) => el.querySelector(id);
    const warn = () => {
      const f = g('#cf').value, to = g('#ct').value;
      const it = g('#ci').value;
      const hit = f && to && to >= f ? S.res.filter((x) => (!it || x.item_id === it) && ['pending', 'confirmed'].includes(x.status) && x.start_date <= to && x.end_date >= f) : [];
      g('#cw').innerHTML = hit.length ? `<span style="color:#8A2E0A;font-weight:700">Pozor, v tomto období už jsou rezervace: ${hit.map((x) => esc(x.customer_name) + ' (' + esc(range(x)) + ')').join(', ')}. Zůstanou platit, rozhodněte, jestli je zrušit.</span>` : '';
    };
    ['#ci', '#cf', '#ct'].forEach((s) => g(s).addEventListener('change', () => { if (g('#ct').value < g('#cf').value) g('#ct').value = g('#cf').value; warn(); }));
    warn();
    el.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Znovu otevřít tyto dny pro rezervace?')) return;
      const { error } = await sb.from('pj_closures').delete().eq('id', b.dataset.del);
      if (error) return toast('Smazání se nepovedlo: ' + error.message);
      S.closures = S.closures.filter((c) => c.id !== b.dataset.del);
      el.querySelector('.sheet').innerHTML = body(); init(el); render(); toast('Dny jsou znovu otevřené');
    }));
    g('#csave').onclick = async () => {
      const f = g('#cf').value, to = g('#ct').value;
      if (!f || !to || to < f) return toast('Zkontrolujte termín');
      const { data, error } = await sb.from('pj_closures').insert({ item_id: g('#ci').value || null, start_date: f, end_date: to, reason: g('#cr').value.trim() || null }).select().single();
      if (error) return toast('Uložení se nepovedlo: ' + error.message);
      S.closures.push(data); el.querySelector('.sheet').innerHTML = body(); init(el); render(); toast('Zavřeno');
    };
  };
  sheet(body(), init);
}

/* ---------- nová rezervace (telefonem) ---------- */
function newRes() {
  const opts = S.items.filter((i) => i.active).map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join('');
  const t = todayIso();
  sheet(`<h3>Nová rezervace</h3>
    <label class="f">Co<select id="ni">${opts}</select></label>
    <div style="display:flex;gap:10px"><label class="f" style="flex:1">Od<input id="nf" type="date" value="${t}"></label><label class="f" style="flex:1">Do<input id="nt" type="date" value="${t}"></label></div>
    <label class="f">Jméno<input id="nn" autocomplete="off"></label>
    <label class="f">Telefon<input id="np" type="tel"></label>
    <label class="f" id="npw" hidden>Počet prášků<input id="npc" type="number" inputmode="numeric" min="0" placeholder="doplňte číslo"></label>
    <label class="f">E-mail (nepovinné)<input id="ne" type="email"></label>
    <label class="f">Adresa (nepovinné)<input id="na" autocomplete="off"></label>
    <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input id="nd" type="checkbox" style="width:20px;height:20px"> Dovoz</label>
    <label class="f">Poznámka<textarea id="nno" style="min-height:80px"></textarea></label>
    <p id="nsum" class="muted" style="margin:0"></p>
    <div class="actions"><button class="btn primary" id="nsave">Uložit jako potvrzenou</button><button class="btn ghost" data-close>Zrušit</button></div>`,
  (el) => {
    const g = (id) => el.querySelector(id);
    const calc = () => {
      const it = S.items.find((i) => i.id === g('#ni').value); const f = g('#nf').value, to = g('#nt').value;
      if (!f || !to || to < f) { g('#nsum').textContent = 'Zkontrolujte termín.'; return null; }
      const n = Math.round((pd(to) - pd(f)) / 86400000) + 1;
      const clash = S.res.find((x) => x.item_id === it.id && ['pending', 'confirmed'].includes(x.status) && x.start_date <= to && x.end_date >= f);
      const pcn = it.id === 'cistic' ? Math.max(0, Math.round(+g('#npc').value || 0)) : 0;
      g('#nsum').innerHTML = `${daysWord(n)} · nájem <b>${kc(n * it.price)}</b>${pcn ? ` · prášky <b>${kc(pcn * POWDER)}</b>` : ''} · kauce <b>${kc(it.deposit)}</b>` + (clash ? `<br><span style="color:#8A2E0A;font-weight:700">Pozor, kříží se s rezervací ${esc(clash.customer_name)} (${esc(range(clash))}).</span>` : '') + closedWarn(f, to, it.id);
      return { it, f, to, n };
    };
    ['#ni', '#nf', '#nt'].forEach((s) => g(s).addEventListener('change', () => { if (g('#nt').value < g('#nf').value) g('#nt').value = g('#nf').value; calc(); }));
    livePhone(g('#np'));
    const powderToggle = () => { g('#npw').hidden = g('#ni').value !== 'cistic'; };
    g('#ni').addEventListener('change', powderToggle); powderToggle(); g('#npc').addEventListener('input', () => calc());
    calc();
    g('#nsave').onclick = async () => {
      const c = calc(); if (!c) return;
      if (g('#nn').value.trim().length < 2 || g('#np').value.trim().length < 6) return toast('Vyplňte jméno a telefon');
      const { data, error } = await sb.from('pj_reservations').insert({
        item_id: c.it.id, start_date: c.f, end_date: c.to, customer_name: g('#nn').value.trim(), phone: fmtPhone(g('#np').value),
        powder_count: c.it.id === 'cistic' && g('#npc').value !== '' ? Math.max(0, Math.round(+g('#npc').value)) : null,
        email: g('#ne').value.trim() || null, address: g('#na').value.trim() || null, note: g('#nno').value.trim() || null, delivery: g('#nd').checked, source: 'phone',
        status: 'confirmed', rent_amount: c.n * c.it.price + (c.it.id === 'cistic' ? Math.max(0, Math.round(+g('#npc').value || 0)) * POWDER : 0), deposit_amount: c.it.deposit,
      }).select().single();
      if (error) return toast('Uložení se nepovedlo: ' + error.message);
      S.res.push(data); S.res.sort((a, b) => a.start_date.localeCompare(b.start_date));
      closeSheet(); S.tab = 'ted'; render(); toast('Rezervace uložena');
    };
  });
}

/* ---------- render ---------- */
const ICONS = {
  poptavky: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v12H5.2L4 17.5z"/><path d="M8 9h8M8 12h5"/></svg>',
  aktualni: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 4l9 6.5"/><path d="M5 9.5V20h14V9.5"/></svg>',
  prehled: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  kalendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  navstevy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  archiv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/></svg>',
};
function render() {
  const pending = S.res.filter((r) => r.status === 'pending').length;
  const views = { ted: viewTed, kalendar: viewKalendar, rezervace: viewRezervace, navstevy: viewNavstevy };
  const tabs = [['ted', 'Teď', 'aktualni'], ['kalendar', 'Kalendář', 'kalendar'], ['rezervace', 'Rezervace', 'prehled']]
    .map(([k, l, i]) => `<button data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${ICONS[i]}${l}${k === 'ted' && pending ? `<span class="badge">${pending}</span>` : ''}</button>`).join('');
  app.innerHTML = `<header class="top"><h1>${S.tab === 'navstevy' ? 'Návštěvnost' : 'Půjčovna Žďár'}</h1><button id="more" aria-label="Další">⋯ Více</button></header>
    <main>${S.tab === 'ted' ? pushBanner() : ''}${views[S.tab]()}</main>
    <button class="fab" id="add"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Rezervace</button>
    <nav class="tabs">${tabs}</nav>`;
  document.title = (pending ? `(${pending}) ` : '') + 'Správa – Půjčovna Žďár';
  document.body.classList.toggle('cal', S.tab === 'kalendar');
  const ch = document.querySelector('.dchart'); if (ch) ch.scrollLeft = ch.scrollWidth;
  wireSections();
}
function moreMenu(btn) {
  openQL(btn, `<h3>Další</h3><div class="choices">
    <button class="btn ghost" data-m="navstevy">Návštěvnost webu</button><button class="btn ghost" data-m="eet">EET – nastavení</button>
    <button class="btn ghost" data-m="closed">Zavřené dny</button><button class="btn ghost" data-m="refresh">Obnovit data</button><button class="btn ghost" data-m="out">Odhlásit</button></div>`,
  (ov) => ov.querySelectorAll('[data-m]').forEach((b) => (b.onclick = async () => {
    closeQL(true); const m = b.dataset.m;
    if (m === 'navstevy') { S.tab = 'navstevy'; S.stats = null; render(); }
    else if (m === 'eet') eetSettings();
    else if (m === 'closed') closuresSheet();
    else if (m === 'refresh') { await load(); render(); toast('Aktualizováno'); }
    else { await sb.auth.signOut(); boot(); }
  })));
}
app.addEventListener('change', (e) => {
  if (e.target.id === 'fit') { S.ov.item = e.target.value; render(); }
  if (e.target.id === 'fyr') { S.ov.year = e.target.value; render(); }
});
document.addEventListener('click', (e) => {
  const i = e.target.closest('[data-info]'), old = document.querySelector('.bubble');
  old?.remove(); if (!i) return;
  e.preventDefault(); e.stopPropagation();
  const b = document.createElement('div'); b.className = 'bubble'; b.textContent = i.dataset.info; document.body.appendChild(b);
}, true);
app.addEventListener('input', (e) => {
  if (e.target.id !== 'ovq') return;
  const id = e.target.id; S.ov.q = e.target.value;
  const pos = e.target.selectionStart; render();
  const el = document.getElementById(id); if (el) { el.focus(); el.setSelectionRange(pos, pos); }
});
function pickDay(e) {
  const c = e.target.closest && e.target.closest('.dcol'); if (!c) return;
  const l = document.getElementById('dline'); if (l) l.innerHTML = c.dataset.line;
}
app.addEventListener('mouseover', pickDay);
app.addEventListener('click', pickDay);
app.addEventListener('click', async (e) => {
  const b = e.target.closest('button,[data-open]'); if (!b) return;
  if (b.dataset.sm) { S.statMetric = b.dataset.sm; render(); return; }
  if (b.dataset.sd) { S.statDays = +b.dataset.sd; S.stats = null; render(); return; }
  if (b.dataset.tab) { S.tab = b.dataset.tab; if (S.tab === 'navstevy') S.stats = null; render(); scrollTo(0, 0); return; }
  if (b.dataset.ovst) { S.ov.st = b.dataset.ovst; render(); return; }
  if (b.dataset.cal) { S.calM += +b.dataset.cal; if (S.calM < 0) { S.calM = 11; S.calY--; } if (S.calM > 11) { S.calM = 0; S.calY++; } render(); return; }
  if (b.dataset.open) {
    if (b.classList.contains('hd')) { const it = b.closest('.it'); return e.altKey ? toggleInline(it) : showDetail(it); }
    return showDetail(b);
  }
  if (b.id === 'pushOn') return pushOn();
  if (b.id === 'add') return newRes();
  if (b.id === 'closeDays') return closuresSheet();
  if (b.id === 'more') return moreMenu(b);
  if (b.dataset.a) { const r = S.res.find((x) => x.id === b.closest('[data-id]').dataset.id); if (r) ACT[b.dataset.a](r); }
});

boot();
