{
const SITE = window.HS_SITE, APP_URL = SITE ? location.origin + location.pathname : 'https://claude.ai/artifact/QQM6XEmtBRUf9pY8F7ySiA';
const $ = s => document.querySelector(s), view = $('#view'), dlg = $('#dlg');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(36).padStart(2, '0')).join('');
const TABS = { mac: 'Maç', kadro: 'Kadro', oyuncular: 'Oyuncular', post: 'Post', sonuclar: 'Gazete', istatistik: 'İstatistik' };
const D = { players: [], matches: [], rsvp: [], votes: [], talks: [], photos: [], locks: [], games: [], team: null };
let store = null, real = null, demo = false, got = new Set(), subs = [], PW = {}, sel = null, dragging = false, undo = [], sortBy = 'g', open = null, failed = false, star = null, filt = '', flip = false, crop = null, saver = null, upFor = null, awK = 'ay', awP = '';

/* yardımcılar */
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
// Oturum: "beni hatırla" seçiliyse cihazda, değilse sekme kapanana kadar durur
const KEY = 'hs-login', ss = { get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } }, set: v => { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch {} } };
const parse = v => { try { return JSON.parse(v); } catch { return null; } };
let sess = parse(ss.get()) || parse(ls.get(KEY)), freshC = new Set(), gateT = null, legacy = null, logoBlob = null;
const recents = () => (parse(ls.get('hs-teams')) || []).filter(x => x?.tid && x.name);
const myId = () => (demo ? 'p5' : sess?.pid);
const me = () => D.players.find(p => p.id === myId() && !p.gone);
const cap = () => !!me() && D.team?.captain === me().id;
const crest = (tm = D.team) => { const u = tm?.logo && (store || real)?.photoUrl(tm.logo); return u || smy(tm?.name) ? `<img class="crest" src="${esc(u || 'logo.png')}" alt="">` : T.crest(tm?.name); };
const smy = n => /^smyrna\s*fem\b/i.test(n || ''); // logo sayfayla birlikte gelir
// Takım renkleri: ad, forma, üstündeki yazı, beyaz yazı taşıyan koyu tonu
const COL = { turuncu: ['Turuncu', '#ff7a00', '#111', '#c24a00'], mavi: ['Mavi', '#1557e0', '#fff', '#1746d1'], kirmizi: ['Kırmızı', '#e4002b', '#fff', '#d10027'], beyaz: ['Beyaz', '#ffffff', '#111', '#4a5563'], siyah: ['Siyah', '#1c1c1c', '#fff', '#1c1c1c'], yesil: ['Yeşil', '#0b8a3c', '#fff', '#0a7a35'], sari: ['Sarı', '#ffe95c', '#111', '#8a6400'], mor: ['Mor', '#6f2dbd', '#fff', '#6f2dbd'], pembe: ['Pembe', '#ff6fae', '#111', '#c2186a'] };
const kit = (m, s) => COL[m['c' + s]] || COL[s === 'a' ? 'turuncu' : 'mavi'];
const tint = m => { const a = kit(m, 'a'), b = kit(m, 'b'); return `style="--ca:${a[1]};--cai:${a[2]};--cb:${b[1]};--cbi:${b[2]}"`; };
// Adı hiç değiştirilmemiş eski maçlar yeni varsayılan adları alır
const norm = m => { if (!m.ca && m.na === 'Yelekliler' && m.nb === 'Yeleksizler') { m.na = 'Turuncu Takım'; m.nb = 'Mavi Takım'; } return m; };
const P = id => D.players.find(p => p.id === id);
const nm = id => P(id)?.name || 'Silinmiş oyuncu';
const short = p => { const [f, ...r] = p.name.split(' '); return r.length && D.players.some(o => o !== p && !o.gone && o.name.split(' ')[0] === f) ? f + ' ' + r.at(-1)[0] + '.' : f; };
const active = () => D.players.filter(p => !p.gone).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
const opens = () => D.matches.filter(m => m.status !== 'done').sort((a, b) => (a.date < b.date ? -1 : 1));
const dones = () => D.matches.filter(m => m.status === 'done').sort((a, b) => (a.date < b.date ? 1 : -1));
let curId = null;
const cur = () => opens().find(m => m.id === curId) || opens()[0];
// Tarihi gelmemiş maç varken sıradaki maç açılmaz, maç başlamadan sonuç girilmez
const ahead = () => D.matches.filter(m => new Date(m.date) > Date.now()).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
const twins = m => D.matches.filter(o => o.id !== m.id && o.date.slice(0, 10) === m.date.slice(0, 10)); // aynı güne iki kez açılmış maç
const newBtn = c => (ahead() ? `<p><b>Sıradaki maçı ${esc(dt(ahead().date))} maçından sonra açabilirsin.</b></p>` : `<div class="row"><button class="btn hot ${c}" data-act="match">Maç oluştur</button></div>`);
const dt = d => `${day(d)}, ${hour(d)}`; // her sekmede aynı tarih ve saat yazımı
const M = id => D.matches.find(m => m.id === id);
const fmt = (d, o) => new Intl.DateTimeFormat('tr-TR', o).format(new Date(d));
const day = d => fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }), hour = d => fmt(d, { hour: '2-digit', minute: '2-digit' });
const vs = (a, b) => `${a}’${{ 6: 'ya', 7: 'ye', 9: 'a', 10: 'a' }[a] || 'e'} ${b}`;
const today = d => iso(new Date()).slice(0, 10) === d.slice(0, 10);
const att = m => L.attendance(m, D.rsvp, D.players);
const played = m => { const l = L.line(m).map(o => o.id).filter(P); return l.length ? l : att(m).main.map(p => p.id); };
const plural = (ids, n = 3) => ids.slice(0, n).map(nm).join(', ') + (ids.length > n ? ` ve ${ids.length - n} kişi` : '');
function left(d) {
  const ms = new Date(d) - Date.now(); if (ms < 0) return ms > -54e5 ? 'Maç şu an oynanıyor' : 'Maç saati geçti';
  const h = Math.floor(ms / 36e5), g = Math.floor(h / 24);
  return g ? `${g} gün ${h % 24} saat kaldı` : h ? `${h} saat ${Math.floor(ms / 6e4) % 60} dakika kaldı` : `${Math.ceil(ms / 6e4)} dakika kaldı`;
}
let tt; const tel = $('#toast'), toast = s => { tel.textContent = s; try { tel.hidePopover(); tel.showPopover(); } catch {} clearTimeout(tt); tt = setTimeout(() => { tel.textContent = ''; try { tel.hidePopover(); } catch {} }, 4200); };
const saveErr = e => (SITE ? (e?.code === 'hs/kod' ? 'Kaydolmak için güncel takım kodu gerekiyor. Takım koduyla gir’e dokunup kodu yaz.' : e?.code === 'permission-denied' ? 'Bunu yapma yetkin yok.' : e?.code === 'auth/too-many-requests' ? 'Çok fazla yanlış deneme oldu. Birkaç dakika sonra tekrar dene.' : 'Kaydedilemedi. Bağlantını kontrol edip tekrar dene.') : e?.code === 'invalid_argument' ? 'Kaydedilemedi: bu hesabın düzenleme yetkisi yok. Sayfanın sahibinden Editör daveti iste.'
  : e?.code === 'quota_exceeded' ? 'Kaydedilemedi: veri alanı dolu. Eski maçları silip tekrar dene.' : 'Kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
async function save(kind, path, data) {
  try { await store[kind](path, data); return true; }
  catch (e) {
    toast(saveErr(e));
    render(); return false;
  }
}

/* kart */
const pic = p => { const u = p.photo && store?.photoUrl(p.photo); return u ? `<img class="av ph" src="${esc(u)}" alt="" data-pid="${esc(p.id)}" draggable="false">` : F.avatar(p); };
addEventListener('error', e => { const i = e.target; if (i.matches?.('img.crest')) i.outerHTML = T.crest(D.team?.name || gateT?.team.name); else if (i.matches?.('img.ph')) i.outerHTML = F.avatar(P(i.dataset.pid) || { id: i.dataset.pid }); }, true);
const posT = k => L.POS[k] + (k !== 'KL' && L.GRP[k] ? ' (genel)' : '');
const face = (p, pos) => `<span class="face"><span class="pw"><b>${PW[p.id] ?? p.power}</b><i>${esc(pos || p.pos)}</i></span>${pic(p)}<span class="nm">${esc(short(p))}</span></span>`;
// Konsol kartı
const tier = n => (n >= 85 ? 'leg' : n >= 75 ? 'gold' : n >= 65 ? 'sil' : 'bro');
const TIER = { leg: 'Efsane', gold: 'Altın', sil: 'Gümüş', bro: 'Bronz' };
const big = (p, n, cls = '') => `<div class="big-c ${tier(n)} ${cls}"><div class="slot">${pic(p)}</div><div class="rt"><b>${n}</b><i>${esc(p.pos)}</i>${p.no != null && p.no !== '' ? `<small>${+p.no}</small>` : ''}</div><strong>${esc(p.name || 'İsim yaz')}</strong><dl>${L.attrs(p).map((v, i) => `<div><dt>${(L.ABB[L.grp(p.pos)] || L.ABB._)[i]}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
const card = (p, act, cls = '') => `<button class="pc ${cls}" data-act="${act}" data-id="${esc(p.id)}" aria-label="${esc(p.name)}, ${esc(L.POS[p.pos])}, güç ${PW[p.id]}">${face(p)}</button>`;

/* görünümler */
const V = {
  mac() {
    const m = cur(), last = dones()[0];
    if (!active().length) return welcome();
    if (!m) return `<div class="front"><div class="wrap"><h1>Saha boş, ayaklar kaşınıyor</h1><p class="when">Tarihi ve sahayı gir, bakalım kim sözünde duracak.</p>${newBtn('big')}</div></div>` + lastBox(last);
    const a = att(m), mine = me() && a.by[me().id]?.s, all = opens(), past = new Date(m.date) < Date.now();
    const st = !me() ? 'Cevap vermek için önce kim olduğunu seç.' : mine === 'yes' ? (a.reserve.includes(me()) ? `Yedeksin, sıran ${a.reserve.indexOf(me()) + 1}.` : 'Kadrodasın, krampona sarıl.') : mine === 'no' ? `Bu maçta yoksun. Bahane makinesi diyor ki: “${F.excuse(m, me().id)}.”` : mine === 'maybe' ? 'Belki dedin. Belki ile kadro kurulmuyor.' : `${me().name}, geliyor musun?`;
    const B = (s, t) => `<button class="btn big" data-act="rsvp" data-s="${s}" id="r-${s}" aria-pressed="${mine === s}">${t}</button>`;
    return `<div class="front"><div class="wrap duo"><div class="lead">
      <div class="club">${crest()}<b>${esc(groupName())}</b></div>${all.length > 1 ? `<div class="row">${all.map(x => `<button class="btn" data-act="pick" data-id="${esc(x.id)}" aria-pressed="${x === m}">${fmt(x.date, { day: 'numeric', month: 'short' })}</button>`).join('')}</div>` : ''}
      <h1>${esc(F.before(m, fmt(m.date, { weekday: 'long' })))}</h1><div><p class="date">${esc(day(m.date))}, ${hour(m.date)}</p><p class="when">${esc(m.place || 'Saha belli değil')}, ${vs(...L.sizes(m))}. <span id="left" data-d="${esc(m.date)}">${left(m.date)}</span></p>${m.note ? `<p>${esc(m.note)}</p>` : ''}</div>
      ${today(m.date) && !past ? `<div class="warn row between"><b>Bugün maç var. ${m.reminded === iso(new Date()).slice(0, 10) ? 'Hatırlatma bugün hazırlandı.' : 'Gruba hatırlatmayı at.'}</b><button class="btn hot" data-act="share" data-k="remind">WhatsApp hatırlatması</button></div>` : ''}
      ${past && twins(m).some(o => o.status === 'done') ? `<div class="warn row between"><b>${esc(day(m.date))} maçının sonucu zaten girilmiş. Bu, aynı güne fazladan açılmış bir maç.</b>${cap() ? `<button class="btn hot" data-act="ask" data-k="delmatch" data-id="${esc(m.id)}">Fazla maçı sil</button>` : ''}</div>` : past ? `<div class="warn row between"><b>Maç bitti mi? Skoru ve özeti gir, oylama açılsın.</b><button class="btn hot" data-act="result" data-id="${esc(m.id)}">Sonucu gir</button></div>` : ''}
      ${past ? '' : `<div><p style="margin-bottom:8px;font-weight:600">${esc(st)}</p><div class="row">${me() ? B('yes', 'Geliyorum') + B('maybe', 'Belki') + B('no', 'Gelemem') : '<button class="btn hot big" data-act="who">Ben kimim?</button>'}</div></div>`}
    </div>${versus(m, a)}</div></div>
    <div class="wrap"><section><div class="row between"><h2>Gelenler ${a.main.length}/${a.cap}</h2><div class="row">${past ? '' : `${short7(m, a)}<button class="btn" data-act="share" data-k="remind">WhatsApp’tan hatırlat</button>`}<button class="btn" data-act="match" data-id="${esc(m.id)}">Maçı düzenle</button></div></div>
      ${a.main.length ? `<div class="grid">${a.main.map(p => card(p, 'status')).join('')}</div>` : '<p class="soft" style="margin-top:12px">Henüz gelen yok. Linki gruba at, ilk sen işaretle.</p>'}</section>${past && !rps(m).win ? '' : tkmBox(m)}
    <div class="cols">${[['Yedekler', a.reserve], ['Ses vermeyenler', a.none], ['Belki', a.maybe], ['Gelemeyenler', a.no]].filter(x => x[1].length).map(([t, l]) => `<div><h3>${t} (${l.length})</h3><div class="names">${l.map(p => `<button class="tag" data-act="status" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div></div>`).join('')}</div>
    ${a.no.length ? `<div class="excuse"><h3>Bahane makinesi</h3>${a.no.map(p => `<p><b>${esc(p.name)}:</b> “${esc(F.excuse(m, p.id))}.”</p>`).join('')}<small>Makine uydurur, kimse böyle bir şey demedi.</small></div>` : ''}<p class="soft" style="padding-top:18px">${cap() ? 'Kaptansın: uygulamaya girmeyen biri için cevap girmek istersen adına dokun.' : 'Herkes kendi cevabını verir. Uygulamaya girmeyenler için kaptan cevap girebilir.'}</p></div>` + lastBox(last);
  },

  kadro() {
    const m = cur(); if (!active().length) return welcome();
    if (!m) return `<div class="wrap wait stackf" style="justify-items:center"><h2>Kadro kurmak için önce bir maç oluştur</h2>${newBtn('')}</div>`;
    const a = att(m), on = L.line(m).filter(o => P(o.id)), ids = new Set(on.map(o => o.id)), land = view.clientWidth >= 760;
    const T = s => { const t = on.filter(o => L.team(o) === s), sum = t.reduce((x, o) => x + PW[o.id], 0); return { n: t.length, avg: t.length ? Math.round(sum / t.length) : 0 }; }, A = T('a'), B = T('b');
    const gone = on.filter(o => a.by[o.id]?.s === 'no'), inn = [...a.main, ...a.reserve].filter(p => !ids.has(p.id)), rest = [...a.maybe, ...a.none].filter(p => !ids.has(p.id));
    const chip = o => { const p = P(o.id), [l, t] = land ? [100 - o.y, o.x] : [o.x, o.y]; return `<button class="pc chip ${L.team(o)} ${sel === o.id ? 'sel' : ''} ${gone.includes(o) ? 'out' : ''}" data-chip="${esc(o.id)}" aria-pressed="${sel === o.id}" aria-label="${esc(p.name)}, güç ${PW[p.id]}" style="left:${+l}%;top:${+t}%">${face(p, L.role(p, o))}</button>`; };
    const bench = p => `<button class="pc ${sel === p.id ? 'sel' : ''}" data-chip="${esc(p.id)}" aria-pressed="${sel === p.id}" aria-label="${esc(p.name)}, güç ${PW[p.id]}">${face(p)}</button>`;
    return `<div class="wrap" style="padding-top:24px"><div class="row between"><div><h2>${esc(dt(m.date))} kadrosu</h2><p class="soft">Kartı sürükle, ya da iki karta sırayla dokunup yerlerini değiştir.</p></div>
      <div class="row"><button class="btn hot" data-act="auto">${on.length ? 'Farklı kadro dene' : 'Otomatik kur'}</button><button class="btn" data-act="undo" ${undo.some(u => u.m === m.id) ? '' : 'disabled'}>Geri al</button><button class="btn" data-act="clear" ${on.length ? '' : 'disabled'}>Temizle</button><button class="btn" data-act="share" data-k="line" ${on.length ? '' : 'disabled'}>Kadroyu gönder</button></div></div>
      ${gone.map((o, i) => `<p class="row" style="margin-top:12px;color:var(--bad)"><b>${esc(nm(o.id))} gelemiyor ama kadroda.</b>${inn[i] ? `<button class="btn" data-act="swapin" data-id="${esc(o.id)}" data-in="${esc(inn[i].id)}">Yerine ${esc(inn[i].name)} girsin</button>` : ''}</p>`).join('')}
      <div class="score2" ${tint(m)}><div><span class="sw"></span>${esc(m.na)}<strong>${A.avg || '–'}</strong></div><em>${on.length ? (A.n !== B.n ? `${A.n} kişiye ${B.n} kişi` : F.mood(Math.abs(A.avg - B.avg))) : 'Ortalama güç'}</em><div><span class="sw w"></span>${esc(m.nb)}<strong>${B.avg || '–'}</strong></div></div>
      <div class="pitch ${land ? 'land' : ''}" id="pitch" ${tint(m)}>${land
        ? '<svg viewBox="0 0 185 100" preserveAspectRatio="none"><rect x="2" y="2" width="181" height="96"/><path d="M92.5 2V98M2 26H24V74H2M183 26H161V74H183"/><circle cx="92.5" cy="50" r="15"/></svg>'
        : '<svg viewBox="0 0 53 100" preserveAspectRatio="none"><rect x="1" y="1" width="51" height="98"/><path d="M1 50H52M13 1V13H40V1M13 99V87H40V99"/><circle cx="26.5" cy="50" r="8"/></svg>'}
        ${on.length ? on.map(chip).join('') : `<div class="hint"><h3>Çimler sizi bekliyor</h3><p>${a.main.length < 2 ? 'Yeterli gelen yok. Şimdi kurarsan cevap vermeyenler de katılır.' : `Gelen ${a.main.length} kişiden dengeli iki takım kurayım mı?`}</p><button class="btn hot" data-act="auto">Otomatik kur</button></div>`}</div>
      ${sel && P(sel) ? selbar(m, ids) : ''}
      ${inn.length ? `<section><h3>Gelen ama sahada olmayanlar</h3><div class="grid bench">${inn.map(bench).join('')}</div></section>` : ''}
      ${rest.length ? `<section><h3>Belki diyenler ve cevap vermeyenler</h3><div class="grid bench dim">${rest.map(bench).join('')}</div></section>` : ''}</div>`;
  },

  oyuncular() {
    const all = active(); if (!all.length) return welcome();
    const l = roster(), p = l.find(x => x.id === star) || l[0], n = PW[p.id], df = n - p.power, st = L.stats(D.players, D.matches, D.votes).list.find(x => x.id === p.id), cls = flip ? 'in' : ''; flip = false;
    return `<div class="con screen"><div class="wrap"><div class="row between"><h2>Oyuncu seç</h2><div class="row"><button class="btn hot" data-act="player">Yeni oyuncu</button><button class="btn" data-act="bulk">Toplu ekle</button></div></div>
      <div class="row filt" role="group" aria-label="Mevkiye göre süz">${[['', 'Hepsi'], ...Object.entries(L.GRP)].filter(([k]) => !k || all.some(x => L.plays(x, k))).map(([k, t]) => `<button class="tag" data-act="filt" data-k="${k}" id="fi-${k}" aria-pressed="${filt === k}">${t}</button>`).join('')}</div>
      <div class="strip" id="strip">${l.map(x => `<button class="pc ${x === p ? 'cur' : ''}" data-act="star" data-id="${esc(x.id)}" aria-pressed="${x === p}" aria-label="${esc(x.name)}, ${L.POS[x.pos]}, güç ${PW[x.id]}">${face(x)}</button>`).join('')}</div>
      <div class="stage"><div class="hold"><button class="arr" data-act="step" data-s="-1" id="st-l" aria-label="Önceki oyuncu">‹</button>${big(p, n, cls)}<button class="arr" data-act="step" data-s="1" id="st-r" aria-label="Sonraki oyuncu">›</button></div>
      <div class="info"><div><h1>${esc(p.name)}</h1><p class="when">${L.POS[p.pos]}, ${TIER[tier(n)].toLocaleLowerCase('tr')} kart${df ? `. Form ${df > 0 ? '+' + df : '−' + -df}` : ''}</p>${L.alts(p).length ? `<p class="alts">Alternatif: ${esc(L.altText(p))}</p>` : ''}</div>
        <div class="ats">${L.attrs(p).map((v, i) => `<div class="at"><span>${(L.ATT[L.grp(p.pos)] || L.ATT._)[i]}</span><span class="tr"><u style="width:${v}%" class="${v >= 80 ? 'hi' : v < 55 ? 'lo' : ''}"></u></span><b>${v}</b></div>`).join('')}</div>
        <div class="sea">${[['Maç', st.m], ['Gol', st.g], ['Asist', st.as], ['Haftanın oyuncusu', st.mvp]].map(([t, v]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</div>
        <div class="row"><button class="btn hot" data-act="player" data-id="${esc(p.id)}">Düzenle</button><span class="soft">Form, maç sonu puanlarından gelir ve gücü en çok 15 puan oynatır.</span></div></div></div></div></div>`;
  },

  post() {
    const ms = [...opens(), ...dones()]; if (!ms.length) return `<div class="wrap wait stackf" style="justify-items:center"><h2>Post için önce bir maç oluştur</h2><button class="btn hot" data-act="match">Maç oluştur</button></div>`;
    const want = M(PO.done)?.status === 'done' ? PO.done : (cur() || ms[0]).id; if (PO.m !== want) Object.assign(PO, { m: want, head: null, sub: null, photo: '', file: null });
    const m = M(PO.m), ph = D.photos.filter(p => store.photoUrl(p.asset)).sort((a, b) => (b.match === m.id) - (a.match === m.id) || b.at - a.at).slice(0, 12);
    const seg = (k, l, on) => l.map(([v, t]) => `<button type="button" class="tag" data-act="poset" data-k="${k}" data-v="${v}" id="po-${k}-${v}" aria-pressed="${String(on) === v}">${t}</button>`).join('');
    return `<div class="wrap" style="padding-top:24px"><h2>${heads(m)} postu</h2><div class="postlab"><div class="stackf">
      ${fld('po-m', 'Maç', `<select id="po-m">${ms.map(x => `<option value="${esc(x.id)}" ${x === m ? 'selected' : ''}>${esc(dt(x.date))}${x.status === 'done' ? `, sonuç ${+x.sa}–${+x.sb}` : ''}</option>`).join('')}</select>`)}
      <div class="f"><span>Tasarım</span><div class="row">${seg('style', [['logo', 'Logolu'], ['duello', 'Düello'], ['foto', 'Fotoğraflı']], PO.style)}</div></div>
      ${PO.style === 'foto' ? `<div class="f"><span>Fotoğraf</span><div class="bgs">${ph.map(p => `<button type="button" data-act="poset" data-k="photo" data-v="${esc(p.asset)}" aria-pressed="${!PO.file && PO.photo === p.asset}" aria-label="Maç fotoğrafı"><img class="av ph" src="${esc(store.photoUrl(p.asset))}" alt=""></button>`).join('')}</div><div class="logo"><label class="btn" for="po-file">Telefondan seç</label><input type="file" id="po-file" class="hid" accept="image/*"></div></div>` : ''}
      <div class="f"><span>Boyut</span><div class="row">${seg('tall', [['false', 'Gönderi'], ['true', 'Hikâye']], PO.tall)}</div></div>
      ${fld('po-head', 'Başlık', inp('po-head', PO.head ?? heads(m), 'maxlength="24"'))}${fld('po-sub', 'Alt yazı', inp('po-sub', PO.sub ?? subs0(m), 'maxlength="60"'))}
      <div class="row">${imgBtns()}</div><p class="soft">Görsele basılı tutarak da kaydedebilirsin.</p></div>
      <div class="shot"><img id="po-img" alt="${esc(heads(m))} postunun önizlemesi" hidden></div></div></div>`;
  },

  sonuclar() {
    const l = dones();
    if (!l.length) return `<div class="wrap wait stackf" style="justify-items:center"><h2>Henüz oynanmış maç yok</h2><p class="soft">İlk maçtan sonra skoru ve özeti girince burada görünür, oylama da açılır.</p>${cur() ? `<button class="btn hot" data-act="result" data-id="${esc(cur().id)}">Sonucu gir</button>` : ''}</div>`;
    return `<div class="wrap"><section><h2>Maç sonuçları (${l.length})</h2><p class="soft">Sonucu girilen her maç burada kalır, yeni maç açmak eskileri silmez.</p>${l.map((m, i) => resBox(m, i === 0 || open === m.id)).join('')}</section></div>`;
  },

  istatistik() {
    const { list, pair } = L.stats(D.players, D.matches, D.votes), l = list.filter(s => s.m || s.g);
    if (!l.length) return '<div class="wrap wait"><h2>İstatistikler ilk maçtan sonra dolacak</h2></div>';
    const top = (f, txt, ok = () => true) => { const c = l.filter(s => s[f] > 0 && ok(s)).sort((a, b) => b[f] - a[f]); if (!c.length) return null; const w = c.filter(s => s[f] === c[0][f]); return [plural(w.map(s => s.id), 2), txt(c[0]), w[0].id]; };
    const kr = { kadin: 'kraliçesi', erkek: 'kralı' }[D.team.kind] || 'lideri';
    const B = [[`Gol ${kr}`, top('g', s => `${s.g} gol`)], [`Asist ${kr}`, top('as', s => `${s.as} asist`)], ['En çok haftanın oyuncusu', top('mvp', s => `${s.mvp} kez`)], [`Kazma ${kr}`, top('flop', s => `${s.flop} kez haftanın kazması`)],
      ['En yüksek puan', top('rate', s => `Ortalama ${s.rate.toFixed(1).replace('.', ',')}`, s => s.r.length > 1)], ['Demirbaş', top('m', s => `${s.m} maç`)], ['En uyumlu ikili', pair && [pair.ids.map(nm).join(' ve '), `Birlikte ${pair.m} maçta ${pair.w} galibiyet`, ...pair.ids]]].filter(x => x[1]);
    const C = [['m', 'Maç'], ['w', 'Galibiyet', 'Gal.'], ['g', 'Gol'], ['as', 'Asist'], ['mvp', 'Haftanın oyuncusu', 'HO'], ['rate', 'Puan']];
    l.sort((a, b) => b[sortBy] - a[sortBy] || b.g - a.g);
    return `<div class="wrap">${awards()}<section><h2>Rozetler</h2><div class="badges">${B.map(([t, [n, x, ...ids]]) => `<div><span class="heads">${ids.map(i => pic(P(i))).join('')}</span><p><span>${t}</span><strong>${esc(n)}</strong>${esc(x)}</p></div>`).join('')}</div></section>
    <section><h2>Oyuncu tablosu</h2><p class="soft">Sıralamak için başlığa dokun. HO: haftanın oyuncusu.</p><table><thead><tr><th scope="col">Oyuncu</th>${C.map(([k, t, s]) => `<th scope="col" ${k === sortBy ? 'aria-sort="descending"' : ''}><button data-act="sort" data-k="${k}" id="s-${k}" title="${t}" aria-label="${t}">${s || t}</button></th>`).join('')}</tr></thead><tbody>${l.map(s => `<tr><td>${esc(nm(s.id))}</td>${C.map(([k]) => `<td>${k === 'rate' ? (s.r.length ? s.rate.toFixed(1).replace('.', ',') : '–') : s[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></section></div>`;
  },
};
const roster = () => active().filter(p => !filt || L.plays(p, filt)).sort((a, b) => PW[b.id] - PW[a.id] || a.name.localeCompare(b.name, 'tr'));
const welcome = () => `<div class="front"><div class="wrap duo"><div class="lead"><h1>Transfer dönemi açıldı</h1><p class="when" style="max-width:34ch">Arkadaşlarını tek tek ekle, fotoğraflarını koy, özelliklerini ayarla. Acelen varsa isimleri toplu yapıştır.</p><div class="row"><button class="btn hot big" data-act="player">Oyuncu ekle</button><button class="btn big" data-act="bulk">Toplu ekle</button>${demo ? '' : '<button class="btn big" data-act="demo">Örnekle gez</button>'}</div></div>${poster([{ id: 'ornek3', look: 1 }, { id: 'ornek8', look: 0 }], ['Sen', 'Rakip'])}</div></div>
  <div class="wrap"><section class="cols"><div><h3>Maçı kur</h3><p>Tarih ve sahayı gir. Herkes geliyorum ya da gelemem desin, fazlası yedeğe düşsün.</p></div><div><h3>Takımları ayır</h3><p>Güçlere göre dengeli iki takım kurulsun, sen kartları sürükleyip değiştir.</p></div><div><h3>Maçı konuş</h3><p>Haftanın oyuncusunu ve kazmasını seçin, maç sonu röportajı verin.</p></div></section></div>`;
const PEN = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 17l1-4L14 3l3 3L7 16z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';
// Takım afişinde kişi yerine takım renginde forma durur
const shirt = n => `<svg class="shirt" viewBox="0 0 240 232" aria-hidden="true"><g stroke="#00123a" stroke-width="7" stroke-linejoin="round"><path d="M84 18 18 48 4 112l42 12 10-26v126h128V98l10 26 42-12-14-64-66-30c-8 20-64 20-72 0Z" fill="var(--kit)"/><path d="M84 18c8 20 64 20 72 0l12 6c-10 36-86 36-96 0Z" fill="#fff"/><path d="m4 112 42 12 5-15L8 96ZM236 112l-42 12-5-15 43-13Z" fill="#fff"/></g><text x="120" y="176" text-anchor="middle" font-size="104" fill="#fff" stroke="#00123a" stroke-width="9" paint-order="stroke" stroke-linejoin="round">${n}</text></svg>`;
function poster(ps, names, m) {
  const tag = t => (m ? `<button data-act="names" data-id="${esc(m.id)}" aria-label="${esc(t)}, takım adını ve rengini değiştir"><span>${esc(t)}</span>${PEN}</button>` : `<b>${esc(t)}</b>`);
  return `<div class="poster" ${m ? tint(m) : 'aria-hidden="true"'}><div class="a">${m ? shirt(10) : pic(ps[0])}${tag(names[0])}</div><i aria-hidden="true">VS</i><div class="b">${m ? shirt(7) : pic(ps[1])}${tag(names[1])}</div></div>`;
}
/* ilk vuruş: taş kâğıt makas */
const RPS = { t: 'Taş', k: 'Kâğıt', m: 'Makas' }, SAY = { t: 'Taş makası kırdı', k: 'Kâğıt taşı sardı', m: 'Makas kâğıdı kesti' };
const game = (m, s) => D.games.find(g => g.id === m.id + '~' + s);
const rps = m => L.rps(game(m, 'a')?.picks || '', game(m, 'b')?.picks || '');
const sideOf = m => ['a', 'b'].find(s => game(m, s)?.player === me().id);
const hands = (act, x = '') => `<div class="hands">${Object.entries(RPS).map(([k, t]) => `<button type="button" data-act="${act}" data-k="${k}" ${x}>${F.hand(k)}<b>${t}</b></button>`).join('')}</div>`;
function tkmBox(m) {
  const r = rps(m), mine = sideOf(m), N = { a: m.na, b: m.nb }, any = game(m, 'a') || game(m, 'b');
  const reset = any && (cap() || (mine && !r.win)) ? '<button class="btn" data-act="tkreset">Baştan oyna</button>' : '';
  const who = s => { const g = game(m, s); return g?.player ? nm(g.player) : g?.bot ? 'Uygulama' : ''; };
  if (r.win) return `<section class="tkm" ${tint(m)}><h2>İlk vuruş ${esc(N[r.win])}</h2><div class="duel">${['a', 'b'].map(s => `<div class="${s} ${r.win === s ? 'won' : 'lost'}">${F.hand(r[s])}<b>${esc(N[s])}</b><span>${esc(who(s))}</span></div>`).join('')}</div><p><b>${SAY[r[r.win]]}.</b> Maça ${esc(N[r.win])} başlıyor.</p>${reset ? `<div class="row">${reset}</div>` : ''}</section>`;
  const team = m.line?.[me().id] && L.team(m.line[me().id]);
  const slot = s => { const g = game(m, s), can = !g && !mine && (!team || team === s); return `<div class="${s}">${g?.player ? pic(P(g.player) || { id: g.player }) : ''}<b>${esc(N[s])}</b>${g ? `<span>${esc(who(s))} ${g.picks.length > r.n ? 'seçti' : 'düşünüyor'}</span>` : can ? `<button class="btn" data-act="tkjoin" data-s="${s}" id="tk-${s}">Ben oynarım</button>` : '<span>Oyuncu bekleniyor</span>'}</div>`; };
  const turn = mine && game(m, mine).picks.length === r.n;
  return `<section class="tkm" ${tint(m)}><h2>İlk vuruş kimin?</h2><p>${r.tie ? `<b>Berabere, ikiniz de ${RPS[r.tie].toLocaleLowerCase('tr')} dediniz. Bir daha!</b>` : 'Her takımdan bir kişi taş kâğıt makas oynasın, kazanan taraf maça başlasın. Yan yanaysanız tek telefon yeter.'}</p><div class="duel">${slot('a')}${slot('b')}</div>
    ${turn ? `<p><b>Seçimini yap, rakibin iki taraf da seçince görecek.</b></p>${hands('tkpick')}` : mine ? '<p><b>Seçimin kaydedildi, rakip bekleniyor.</b> Rakibin kendi telefonunda bu sayfayı açıp “Ben oynarım” demesi gerekiyor.</p>' : ''}<div class="row"><button class="btn ${any ? '' : 'hot'}" data-act="tkone">Tek telefondan oyna</button>${mine && !game(m, mine === 'a' ? 'b' : 'a') ? '<button class="btn" data-act="tkbot">Rakip yok, uygulama oynasın</button>' : ''}${reset}</div></section>`;
}
/* paylaşım görselleri */
const crestSrc = () => [...(D.team.logo ? [{ url: store.photoUrl(D.team.logo) }] : smy(D.team.name) ? [{ url: 'logo.png' }] : []), { svg: T.crest(D.team.name) }].filter(s => s.svg || s.url);
const faceSrc = p => [...(p.photo && store.photoUrl(p.photo) ? [{ url: store.photoUrl(p.photo) }] : []), { svg: F.avatar(p) }];
const sideInfo = (m, s) => { const k = kit(m, s); return { name: s === 'a' ? m.na : m.nb, bg: k[1], ink: k[2] }; };
const lineupImg = m => { const r = rps(m); return G.lineup({ title: 'Maç kadrosu', when: `${day(m.date)}, ${hour(m.date)}${m.place ? ', ' + m.place : ''}`, crest: crestSrc(), a: sideInfo(m, 'a'), b: sideInfo(m, 'b'), foot: r.win ? `İlk vuruş: ${r.win === 'a' ? m.na : m.nb}` : groupName(),
  men: L.line(m).filter(o => P(o.id)).map(o => ({ x: o.x, y: o.y, t: L.team(o), name: short(P(o.id)), src: faceSrc(P(o.id)) })) }); };
const PO = { m: '', style: 'logo', tall: false, head: null, sub: null, photo: '', file: null };
const heads = m => (m.status === 'done' ? 'Maç sonucu' : 'Maç günü'), subs0 = m => (m.status === 'done' ? F.after(m) : F.before(m, fmt(m.date, { weekday: 'long' })));
function matchImg(m, o = {}) {
  return G.match({ style: 'logo', head: heads(m), sub: subs0(m), ...o, crest: crestSrc(), group: groupName(), a: sideInfo(m, 'a'), b: sideInfo(m, 'b'), shirts: [{ svg: shirt('') }, { svg: shirt('') }], score: m.status === 'done' ? `${+m.sa}–${+m.sb}` : '', date: fmt(m.date, { day: 'numeric', month: 'long' }), hour: hour(m.date), place: m.place });
}
let img = null; // hazır görsel: {blob, url, name}
const setImg = (el, blob, name) => { if (img) URL.revokeObjectURL(img.url); img = { blob, name, url: URL.createObjectURL(blob) }; el.src = img.url; el.hidden = false; };
const fileOf = () => new File([img.blob], img.name, { type: 'image/png' });
const canSend = () => { try { return !!navigator.canShare?.({ files: [new File([new Blob(['x'])], 'a.png', { type: 'image/png' })] }); } catch { return false; } };
const imgBtns = () => `${canSend() ? '<button type="button" class="btn hot" data-act="imgsend">Fotoğrafı gönder</button>' : ''}${saver || SITE ? `<button type="button" class="btn ${canSend() ? '' : 'hot'}" data-act="imgsave">Fotoğrafı indir</button>` : ''}`;
/* röportaj postunun paylaşılacak kareleri; paylaş düğmesi beklemeden açılsın diye önceden çizilir */
let shots = [], shotRun = 0;
const dropShots = () => { shotRun++; shots.forEach(s => s && URL.revokeObjectURL(s.url)); shots = []; };
function markShots() {
  document.querySelectorAll('#shots button').forEach((b, i) => b.setAttribute('aria-pressed', !!shots[i]?.on));
  const n = shots.filter(s => s?.on).length, all = shots.length && shots.every(Boolean);
  document.querySelectorAll('[data-act=shsend],[data-act=shsave]').forEach(b => { b.disabled = !all || !n; b.textContent = all ? `${b.dataset.l} (${n} kare)` : 'Hazırlanıyor'; });
}
async function drawShots(id, tall) {
  dropShots(); const run = shotRun, t = D.talks.find(x => x.id === id), x = postData(M(t.match), t), svg = { svg: F.avatar(P(t.player)) }, n = x.qa.length + 1;
  shots = Array(n).fill(null); $('#shots').innerHTML = shots.map((_, i) => `<button type="button" data-act="shpick" data-i="${i}" aria-pressed="true" aria-label="${i + 1}. kare" class="${tall ? 'tall' : ''}"><img alt="" hidden></button>`).join(''); markShots();
  try {
    for (let i = 0; i < n; i++) {
      const blob = await X.draw(x, i, x.src.url ? x.src : svg, x.fsrc.url ? x.fsrc : svg, svg, crestSrc(), tall); if (run !== shotRun) return;
      shots[i] = { blob, url: URL.createObjectURL(blob), name: `roportaj-${i + 1}.png`, on: true }; const im = document.querySelectorAll('#shots img')[i]; if (im) { im.src = shots[i].url; im.hidden = false; } markShots();
    }
  } catch { if (run === shotRun) toast('Kareler hazırlanamadı, pencereyi kapatıp tekrar dene.'); }
}
/* maç postu: her maçın yazdıkların sayfa açık kaldığı sürece durur */
const albums = {}; let AL = null, alT;
function album(m) {
  const a = albums[m.id] ||= { style: 'smyrna', tall: false, ed: {}, extra: 1, n: {} }, ph = photosOf(m), V = L.tally(m, D.votes, 'mvp').filter(x => P(x[0])), best = V.length ? L.winners(V) : [], as = scorers(m, 'assists'), g = Object.entries(m.goals || {}).filter(x => +x[1] && P(x[0])).sort((x, y) => y[1] - x[1]).slice(0, 9);
  const mk = (key, k, title, text, more) => ({ key, k, title, text, on: true, ...more, ...a.ed[key] }), sg = (k, i) => H.SUG[k][(F.hash(m.id) + i) % H.SUG[k].length];
  a.m = m; a.rows = g.map(([id, n]) => [short(P(id)), `${n} gol`]);
  a.slides = [mk('kapak', 'kapak', F.after(m), m.summary && m.summary.length < 120 ? m.summary : sg('kapak', 0)[1], { asset: ph[0]?.asset }),
    ...ph.slice(1, 9).map((x, i) => mk('f' + x.id, 'foto', ...sg('foto', i), { asset: x.asset })),
    ...(g.length ? [mk('gol', 'gol', 'Golleri atanlar', as ? `Asistler: ${as}` : '')] : []),
    ...(best.length ? [mk('mvp', 'mvp', best.map(nm).join(', '), H.SUG.mvp[0][1], { who: best[0] })] : []),
    ...Array.from({ length: a.extra }, (_, i) => mk('y' + i, 'yazi', ...(i || !(m.summary?.length >= 120) ? sg('yazi', i) : ['Maçın özeti', m.summary.slice(0, 280)])))];
  return a;
}
const alUrl = id => (id && store.photoUrl(id) ? [{ url: store.photoUrl(id) }] : null);
function alInfo() {
  const e = $('#al-rail'); if (!e) return; const i = Math.min(at(e), AL.slides.length - 1), s = AL.slides[i]; dots(e); if (AL.i === i) return; AL.i = i;
  $('#al-t').value = s.title; $('#al-x').value = s.text; $('#al-on').checked = s.on; $('#al-no').textContent = `${i + 1}. karenin yazıları`;
}
async function drawAlbum(only) {
  const a = AL; if (only == null) dropShots(); const run = shotRun, list = a.slides.map((s, i) => i).filter(i => only == null || i === only); if (only == null) shots = Array(a.slides.length).fill(null);
  if (only != null && shots[only]) { URL.revokeObjectURL(shots[only].url); shots[only] = null; } markShots();
  try {
    for (const i of list) {
      const s = a.slides[i], was = s.v = (s.v || 0) + 1, blob = await H.draw({ slide: { ...s }, style: a.style, tall: a.tall, crest: crestSrc(), group: groupName(), when: `${dt(a.m.date)}${a.m.place ? ', ' + a.m.place : ''}`, a: sideInfo(a.m, 'a'), b: sideInfo(a.m, 'b'), sa: a.m.sa, sb: a.m.sb, rows: a.rows, photo: s.k === 'mvp' ? P(s.who) && faceSrc(P(s.who)) : alUrl(s.asset), back: alUrl(s.asset || photosOf(a.m)[0]?.asset) });
      if (run !== shotRun || AL !== a) return; if (s.v !== was) continue;
      shots[i] = { blob, url: URL.createObjectURL(blob), name: `mac-postu-${i + 1}.png`, on: s.on }; const im = document.querySelectorAll('#al-rail img')[i]; if (im) { im.src = shots[i].url; im.hidden = false; } markShots();
    }
  } catch { if (run === shotRun) toast('Post hazırlanamadı, pencereyi kapatıp tekrar dene.'); }
}
function openAlbum(id, i = 0) {
  AL = album(M(id)); AL.i = -1; show('album', id); const e = $('#al-rail'); if (i) e.scrollLeft = i * e.clientWidth; alInfo(); drawAlbum();
}
// Kutulardaki yazıyı kareye işler
function alEdit(now) {
  const s = AL.slides[AL.i]; if (!s) return; s.title = $('#al-t').value; s.text = $('#al-x').value; s.on = $('#al-on').checked; AL.ed[s.key] = { title: s.title, text: s.text, on: s.on };
  const i = AL.i, a = AL; s.v = (s.v || 0) + 1; if (shots[i]) { URL.revokeObjectURL(shots[i].url); shots[i] = null; markShots(); } a.wait ||= new Set(); a.wait.add(i); clearTimeout(alT);
  alT = setTimeout(() => { const w = [...a.wait]; a.wait.clear(); if (AL === a && $('#al-rail')) w.forEach(drawAlbum); }, now ? 0 : 350);
}
let postSig = '', postT;
function paintPost() {
  clearTimeout(postT); const e = $('#po-img'); if (!e) return; const m = M(PO.m); if (!m) return;
  const sig = JSON.stringify([PO, PO.file?.url, m, D.team, D.players]); if (sig === postSig && img) { e.src = img.url; e.hidden = false; return; }
  postT = setTimeout(async () => {
    try { const b = await matchImg(m, { style: PO.style, tall: PO.tall, head: PO.head ?? heads(m), sub: PO.sub ?? subs0(m), photo: PO.file || (PO.photo && { url: store.photoUrl(PO.photo) }) }); const t = $('#po-img'); if (!t) return; if (JSON.stringify([PO, PO.file?.url, m, D.team, D.players]) !== sig) return paintPost(); setImg(t, b, 'mac-postu.png'); postSig = sig; }
    catch { toast('Post hazırlanamadı, tekrar dene.'); }
  }, 180);
}
/* hafta, ay ve yılın oyuncusu */
const AW = { hafta: 'Haftanın oyuncusu', ay: 'Ayın oyuncusu', yil: 'Yılın oyuncusu' }, num = n => String(n).replace('.', ',');
function perName(k, p) {
  if (k === 'yil') return p; if (k === 'ay') return fmt(p + '-15T12:00', { month: 'long', year: 'numeric' });
  const a = new Date(p + 'T12:00'), b = new Date(a); b.setDate(b.getDate() + 6); const o = { day: 'numeric', month: 'long' }; return `${fmt(a, o)} – ${fmt(b, o)}`;
}
const award = (k, p) => L.award(D.players, D.matches, D.votes, k, p);
const going = (k, p) => k !== 'hafta' && p === L.period(iso(new Date()), k); // dönem bitmediyse sıralama değişebilir
function awards() {
  const ps = [...new Set(dones().map(m => L.period(m.date, awK)))]; if (!ps.length) return '';
  const p = ps.includes(awP) ? awP : ps[0], a = award(awK, p), W = a.win, live = going(awK, p), top = a.list[0], u = a.by === 'v' ? 'oy' : 'puan', s = W[0];
  return `<section class="aw"><h2>Ödüller</h2><div class="row between"><div class="row" role="group" aria-label="Dönem">${Object.entries({ hafta: 'Hafta', ay: 'Ay', yil: 'Yıl' }).map(([k, t]) => `<button class="tag" data-act="awk" data-k="${k}" id="aw-${k}" aria-pressed="${k === awK}">${t}</button>`).join('')}</div>
    <select id="aw-p" aria-label="Dönem seç">${ps.map(x => `<option value="${x}" ${x === p ? 'selected' : ''}>${perName(awK, x)}</option>`).join('')}</select></div>
    ${s ? `<div class="podium"><div class="cup">${W.slice(0, 2).map(x => pic(P(x.id))).join('')}<em>${live ? 'Şimdilik önde' : AW[awK]}</em></div><div><p>${AW[awK]}, ${perName(awK, p)}</p><h3>${esc(plural(W.map(x => x.id), 2))}</h3><p>${W.length > 1 ? `${num(top[a.by])} ${u} ile berabere` : [`${s.m} maç`, s.w && `${s.w} galibiyet`, s.g && `${s.g} gol`, s.as && `${s.as} asist`].filter(Boolean).join(', ')}</p>
      ${a.list.slice(0, 5).map(x => `<div class="bar"><span>${esc(nm(x.id))}</span><span><u style="width:${x[a.by] / top[a.by] * 100}%"></u></span><b>${num(x[a.by])}</b></div>`).join('')}
      <div class="row" style="margin-top:16px"><button class="btn hot" data-act="awsend" data-p="${p}">WhatsApp’tan duyur</button></div></div></div>` : '<p class="soft">Bu dönemde puan alan yok.</p>'}
    <p class="soft">${a.by === 'v' ? 'Haftanın oyuncusunu maç sonu oyları belirler.' : `${awK === 'hafta' ? 'Bu hafta oy verilmediği için puana bakıldı. ' : ''}Puan: galibiyet 3, beraberlik 1, gol 2, asist 1, haftanın oyuncusu seçilmek 5, maç puanı ortalamasının yarısı.`}</p></section>`;
}
// Birkaç kişi eksikse maçı gelen sayıya uydurmayı öner
function short7(m, a) { const n = a.main.length; return n < a.cap && n >= a.cap - 3 && n >= 8 ? `<button class="btn" data-act="resize" data-a="${Math.ceil(n / 2)}" data-b="${Math.floor(n / 2)}">${vs(Math.ceil(n / 2), Math.floor(n / 2))} oynayalım</button>` : ''; }
const versus = m => poster(null, [m.na, m.nb], m);
/* röportaj */
const talksOf = m => D.talks.filter(t => t.match === m.id && P(t.player)).sort((a, b) => a.at - b.at);
function talkCtx(m, p) {
  const pos = m.line?.[p], t = pos && L.team(pos), df = t ? (t === 'a' ? m.sa - m.sb : m.sb - m.sa) : 0, has = f => L.winners(L.tally(m, D.votes, f)).includes(p);
  return { g: +(m.goals?.[p] || 0), as: +(m.assists?.[p] || 0), pos: L.grp(P(p).pos), win: t ? Math.sign(df) : m.sa === m.sb ? 0 : NaN, yen: t === 'a' ? m.sb : t === 'b' ? m.sa : Math.max(m.sa, m.sb), mvp: has('mvp'), flop: has('flop') };
}
const photosOf = m => D.photos.filter(p => p.match === m.id && store?.photoUrl(p.asset)).sort((a, b) => a.at - b.at);
const shot = (id, pid) => `<img class="av ph" src="${esc(store.photoUrl(id))}" alt="" data-pid="${esc(pid)}" draggable="false">`;
function postData(m, t) {
  const p = P(t.player), pos = m.line?.[t.player], bg = t.bg && D.photos.some(x => x.asset === t.bg && x.match === m.id) && t.bg;
  return { id: t.id, name: p.name, pos: L.POS[p.pos], col: kit(m, pos ? L.team(pos) : 'a')[3], kit: kit(m, pos ? L.team(pos) : 'a')[1], group: groupName(), crest: crest(), na: m.na, nb: m.nb, sa: m.sa, sb: m.sb, date: dt(m.date), qa: t.qa || [], img: bg ? shot(bg, p.id) : pic(p), face: pic(p), fsrc: { url: store.photoUrl(p.photo || '') }, src: { url: store.photoUrl(bg || p.photo || '') } };
}
function talkBox(m) {
  const l = talksOf(m);
  return `<div class="talks"><h3>Maç sonu röportajları</h3>${l.length ? `<div class="posts">${l.map(t => { const n = (t.qa || []).length + 1; return `<div class="post" data-t="${esc(t.id)}">${X.html(postData(m, t))}<div class="dots"><button class="arr" data-act="slide" data-s="-1" aria-label="Önceki kare">‹</button><span>${Array.from({ length: n }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</span><button class="arr" data-act="slide" data-s="1" aria-label="Sonraki kare">›</button></div><div class="row">${saver || SITE || canSend() ? `<button class="btn hot" data-act="postsend" data-id="${esc(t.id)}">Postu paylaş</button>` : ''}<button class="btn" data-act="share" data-k="talk:${esc(t.player)}" data-id="${esc(m.id)}">Yazıyı gönder</button>${t.player === me().id || cap() ? `<button class="btn" data-act="talk" data-id="${esc(m.id)}" data-p="${esc(t.player)}">Düzenle</button>` : ''}</div></div>`; }).join('')}</div>` : '<p>Mikrofon boşta, muhabir üşüyor. İlk demeci kim verecek?</p>'}<div><button class="btn hot" data-act="talk" data-id="${esc(m.id)}">Röportaj yap</button></div></div>`;
}
function gallery(m) {
  const l = photosOf(m), add = store.addPhoto ? `<button class="btn" data-act="addph" data-id="${esc(m.id)}">Maç fotoğrafı ekle</button>` : '';
  return l.length ? `<div class="gal n${Math.min(l.length, 5)}">${l.map((x, i) => `<button data-act="photo" data-id="${esc(x.id)}" aria-label="${i + 1}. maç fotoğrafını büyüt"><img src="${esc(store.photoUrl(x.asset))}" alt="" loading="lazy"></button>`).join('')}</div>${add && `<div>${add}</div>`}` : add && `<div class="nogal"><p>Maçtan kare var mı? Takım fotoğrafı, sevinç, kaçan gol, hepsi olur.</p>${add}</div>`;
}
function lastBox(m) { return m ? `<div class="wrap"><section><h2>Son maç</h2>${resBox(m, true)}</section></div>` : ''; }
function scorers(m, k) { return Object.entries(m[k] || {}).filter(x => x[1] > 0 && P(x[0])).sort((a, b) => b[1] - a[1]).map(([p, n]) => nm(p) + (n > 1 ? ` (${n})` : '')).join(', '); }
function resBox(m, full) {
  const head = `<div class="mast"><p>${esc(dt(m.date))}${m.place ? ', ' + esc(m.place) : ''}</p><h3 class="mansh">${esc(F.after(m))}</h3><p class="sc" ${tint(m)}><span><i class="sw"></i>${esc(m.na)}</span><b>${+m.sa}–${+m.sb}</b><span><i class="sw w"></i>${esc(m.nb)}</span></p></div>`;
  const c = k => D[k].filter(x => x.match === m.id).length, dup = twins(m).some(o => o.status === 'done') ? `<div class="warn row between"><b>Bu gün için iki sonuç var. Bunda ${c('votes')} oy, ${c('photos')} fotoğraf, ${c('talks')} röportaj duruyor. ${cap() ? 'Fazla olanı sil.' : 'Fazla olanı kaptan silebilir.'}</b>${cap() ? `<button class="btn" data-act="ask" data-k="delmatch" data-id="${esc(m.id)}">Bu sonucu sil</button>` : ''}</div>` : '';
  if (!full) return `<article class="res">${head}${dup}<div><button class="btn" data-act="openres" data-id="${esc(m.id)}">Ayrıntıları aç</button></div></article>`;
  const V1 = L.tally(m, D.votes, 'mvp').filter(x => P(x[0])), V2 = L.tally(m, D.votes, 'flop').filter(x => P(x[0])), n = D.votes.filter(v => v.match === m.id).length, mine = me() && D.votes.some(v => v.match === m.id && v.voter === me().id);
  const bars = (t, g) => t.slice(0, 5).map(([p, c]) => `<div class="bar ${g}"><span>${esc(nm(p))}</span><span><u style="width:${c / t[0][1] * 100}%"></u></span><b>${c}</b></div>`).join('');
  const g = scorers(m, 'goals'), as = scorers(m, 'assists'), W = V1.length ? L.winners(V1) : [];
  return `<article class="res">${head}${dup}${gallery(m)}${m.summary ? `<p class="txt">${esc(m.summary)}</p>` : ''}${g ? `<p><b>Goller:</b> ${esc(g)}</p>` : ''}${as ? `<p><b>Asistler:</b> ${esc(as)}</p>` : ''}
    <div class="cols">${V1.length ? `<div class="award"><div class="who">${pic(P(W[0]))}</div><div><h3>Haftanın oyuncusu: ${esc(W.map(nm).join(', '))}</h3>${bars(V1, '')}</div></div>` : '<p class="soft">Haftanın oyuncusu için henüz oy yok.</p>'}${V2.length ? `<div class="award flop"><div class="who">${pic(P(L.winners(V2)[0]))}<em>Kazma</em></div><div><h3>Haftanın kazması: ${esc(L.winners(V2).map(nm).join(', '))}</h3>${bars(V2, 'g')}</div></div>` : ''}</div>
    <div class="row"><button class="btn hot" data-act="vote" data-id="${esc(m.id)}">${mine ? 'Oyunu değiştir' : 'Oy ver'}</button><button class="btn" data-act="album" data-id="${esc(m.id)}">Maç postu yap</button><button class="btn" data-act="share" data-k="result" data-id="${esc(m.id)}">WhatsApp’a gönder</button><button class="btn" data-act="result" data-id="${esc(m.id)}">Düzenle</button><span class="soft">${n} kişi oy verdi</span></div>${talkBox(m)}</article>`;
}
function selbar(m, ids) {
  const p = P(sel), on = ids.has(sel), t = on && L.team(m.line[sel]);
  return `<div class="selbar row between"><b>${esc(p.name)} seçili</b><div class="row">${on ? `<button class="btn" data-act="cross">${esc(t === 'a' ? m.nb : m.na)} tarafına geçir</button><button class="btn" data-act="off">Sahadan al</button>` : `<button class="btn" data-act="put" data-s="a">${esc(m.na)}</button><button class="btn" data-act="put" data-s="b">${esc(m.nb)}</button>`}</div></div>`;
}

const groupName = () => D.team?.name || 'Halı Saha';
const tab = () => (TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'mac');
const at = e => Math.round(e.scrollLeft / e.clientWidth);
const dots = e => e.closest('.post').querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i === at(e)));
view.addEventListener('scroll', e => { if (e.target.classList?.contains('rail')) dots(e.target); }, true);
function render() {
  if (dragging || !store) return;
  if (got.size < COLLS.length + 1) return;
  if (!D.team) return freshC.has('team') && leave('Bu takım artık yok.');
  if (!demo) { const k = D.locks.find(l => l.id === sess?.pid); if (!me() || !k || reg(k) !== sess.h) return freshC.has('locks') && freshC.has('players') && leave('Oturumun kapandı. Adını seçip yeniden giriş yap.'); }
  F.style = D.team.kind || 'karma';
  PW = L.powers(D.players, D.matches, D.votes);
  const t = tab(), f = document.activeElement, key = view.contains(f) && (f.id ? '#' + CSS.escape(f.id) : f.dataset.chip ? `[data-chip="${CSS.escape(f.dataset.chip)}"]` : f.dataset.id ? `[data-act="${f.dataset.act}"][data-id="${CSS.escape(f.dataset.id)}"]` : f.dataset.act && `[data-act="${f.dataset.act}"]`);
  $('#nav').innerHTML = Object.entries(TABS).map(([k, v]) => `<a href="#${k}" ${k === t ? 'aria-current="page"' : ''}>${v}</a>`).join('');
  $('#brand').innerHTML = `${crest()}<span>${esc(groupName())}</span>`;
  $('#me').hidden = false; $('#me').textContent = me().name;
  $('#note').innerHTML = demo ? 'Örnek verilerle geziyorsun, hiçbir şey kaydedilmez. <button data-act="undemo">Örnekten çık</button>' : failed ? 'Sunucuya ulaşılamıyor, gördüklerin güncel olmayabilir.' : '';
  const sx = $('#strip')?.scrollLeft, rails = [...view.querySelectorAll('.rail')].map(e => [e.id, e.scrollLeft]); view.innerHTML = V[t]();
  rails.forEach(([i, x]) => { const e = document.getElementById(i); if (e && x) { e.scrollLeft = x; dots(e); } });
  const sp = $('#strip'); if (sp) { sp.scrollLeft = sx || 0; const c = sp.querySelector('.cur'); if (c && (c.offsetLeft < sp.scrollLeft || c.offsetLeft + c.offsetWidth > sp.scrollLeft + sp.clientWidth)) sp.scrollLeft = c.offsetLeft - sp.clientWidth / 2 + c.offsetWidth / 2; }
  if (key) { const c = f.selectionStart, n = view.querySelector(key); n?.focus({ preventScroll: true }); if (c != null && n?.type === 'text') n.setSelectionRange(c, c); }
  if (t === 'post') paintPost();
  restore();
}
addEventListener('keydown', e => { if (tab() === 'oyuncular' && !dlg.open && $('#strip') && !e.altKey && !e.metaKey && !e.ctrlKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); A.step({ s: e.key === 'ArrowLeft' ? -1 : 1 }); } });
addEventListener('hashchange', () => { sel = null; PO.done = ''; render(); scrollTo(0, 0); });
let wide = null; new ResizeObserver(() => { const w = view.clientWidth >= 760; if (w !== wide) { wide = w; render(); } }).observe(view);
let phase = ''; // maç saati gelince bütün sekmeler birlikte yenilensin
setInterval(() => { const e = $('#left'); if (e) e.textContent = left(e.dataset.d); const p = D.matches.filter(m => new Date(m.date) <= Date.now()).length + '/' + D.matches.length; if (phase && p !== phase && !dragging) render(); phase = p; }, 3e4);

/* kadro işlemleri */
async function setLine(m, patch, keep = true) {
  if (keep) { undo.push({ m: m.id, line: structuredClone(m.line || {}) }); undo = undo.slice(-20); }
  await save('update', 'matches/' + m.id, { line: patch });
}
const whole = (m, line) => ({ ...Object.fromEntries(Object.keys(m.line || {}).map(k => [k, null])), ...line });
const xy = o => ({ x: o.x, y: o.y });
function swap(m, a, b) {
  const l = m.line || {}, A = l[a], B = l[b]; sel = null;
  if (!A && !B) { sel = b; return render(); }
  setLine(m, { [a]: B ? xy(B) : null, [b]: A ? xy(A) : null });
}
function chipTap(id) {
  if (!sel) sel = id; else if (sel === id) sel = null; else return swap(cur(), sel, id);
  render();
}
const spot = (e, r) => { const px = (e.clientX - r.left) / r.width * 100, py = (e.clientY - r.top) / r.height * 100, c = (v, m) => Math.round(Math.max(m, Math.min(100 - m, v)) * 10) / 10; return $('#pitch').classList.contains('land') ? { x: c(py, 10), y: c(100 - px, 5) } : { x: c(px, 9), y: c(py, 6) }; };
let dr = null, quiet = false;
view.addEventListener('pointerdown', e => {
  const c = e.target.closest('[data-chip]'); if (!c || e.button) return;
  if (e.pointerType === 'touch' && !c.classList.contains('chip')) return; // yedeklerde dokunma kaydırmayı bozmasın
  dr = { id: c.dataset.chip, el: c, x: e.clientX, y: e.clientY, pid: e.pointerId };
});
addEventListener('pointermove', e => {
  if (!dr || e.pointerId !== dr.pid) return;
  if (!dr.g) {
    if (Math.hypot(e.clientX - dr.x, e.clientY - dr.y) < 7) return;
    dragging = true; dr.g = dr.el.cloneNode(true); dr.g.className = 'pc ghost ' + (dr.el.classList.contains('a') ? 'a' : dr.el.classList.contains('b') ? 'b' : ''); dr.g.removeAttribute('style'); document.body.append(dr.g); dr.el.classList.add('drag');
  }
  dr.g.style.left = e.clientX + 'px'; dr.g.style.top = e.clientY + 'px';
});
const end = (e, ok) => {
  if (!dr || e.pointerId !== dr.pid) return; const d = dr; dr = null; if (!d.g) return;
  d.g.remove(); d.el.classList.remove('drag'); dragging = false; quiet = true; setTimeout(() => (quiet = false), 50);
  const m = cur(), pitch = $('#pitch'); if (!ok || !m || !pitch) return render();
  const r = pitch.getBoundingClientRect(), hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-chip]')?.dataset.chip; sel = null;
  if (hit && hit !== d.id) return (m.line?.[d.id] || m.line?.[hit]) ? swap(m, d.id, hit) : render();
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) setLine(m, { [d.id]: spot(e, r) });
  else if (m.line?.[d.id]) setLine(m, { [d.id]: null }); else render();
};
addEventListener('pointerup', e => end(e, true)); addEventListener('pointercancel', e => end(e, false));

/* pencereler: açılınca bir kez çizilir, canlı veri formu bozmaz */
const fld = (id, label, html, small = '') => `<label class="f" for="${id}">${label}${html}${small ? `<small>${small}</small>` : ''}</label>`;
const inp = (id, v = '', x = '') => `<input id="${id}" value="${esc(v)}" ${x}>`;
const foot = (ok, extra = '') => `<div class="row"><button class="btn hot">${ok}</button><button type="button" class="btn" data-act="close">Vazgeç</button>${extra}</div>`;
const val = id => $('#' + id).value.trim();
let dstate = null;
const PINHELP = '4–6 rakam. Banka kartı gibi önemli yerlerde kullandığın bir PIN’i seçme.';
const pinF = (id, t, h) => fld(id, t, `<input type="password" id="${id}" required inputmode="numeric" pattern="[0-9]{4,6}" minlength="4" maxlength="6" autocomplete="off" title="4–6 rakam">`, h);
const REM = '<label class="ck"><input type="checkbox" id="l-rem" checked><span>Beni hatırla</span></label>';
const pinOk = (a, b) => { if (!/^\d{4,6}$/.test(val(a))) { toast('PIN 4–6 rakam olmalı.'); return false; } if (val(a) !== val(b)) { toast('İki PIN aynı değil.'); return false; } return true; };
const logoF = now => `<div class="f"><span>Logo</span><div class="logo"><span id="c-prev">${now}</span>${(store || real)?.addPhoto ? '<label class="btn" for="c-logo">Logo seç</label><input type="file" id="c-logo" accept="image/*">' : '<small>Logo yüklemek için Editör yetkisi gerekiyor.</small>'}</div><small>Arka planı saydam bir PNG en iyi durur. Seçmezsen baş harflerden arma yapılır.</small></div>`;
const kindF = k => fld('c-kind', 'Takım türü', `<select id="c-kind">${[['kadin', 'Kadın takımı'], ['erkek', 'Erkek takımı'], ['karma', 'Karma takım']].map(([v, t]) => `<option value="${v}" ${v === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`, 'Karikatür yüzleri ve unvanları buna göre seçilir.');
const TN = (k) => (COL[k] || COL.turuncu)[0] + ' Takım';
const teamF = (m, sz) => ['a', 'b'].map((s, i) => { const c = COL[m?.['c' + s]] ? m['c' + s] : ['turuncu', 'mavi'][i]; return `<div class="szs ${sz ? 'z' : ''}">` + fld('m-n' + s, `${i + 1}. takım`, inp('m-n' + s, m?.['n' + s] || TN(c), 'maxlength="18" required')) + fld('m-c' + s, 'Renk', `<span class="cw" style="--c:${COL[c][1]}"><select id="m-c${s}" data-was="${c}">${Object.entries(COL).map(([k, [t]]) => `<option value="${k}" ${k === c ? 'selected' : ''}>${t}</option>`).join('')}</select></span>`) + (sz ? fld('m-size' + s, 'Kişi', `<select id="m-size${s}">${[4, 5, 6, 7, 8, 9, 10, 11].map(n => `<option ${n === sz[i] ? 'selected' : ''}>${n}</option>`).join('')}</select>`) : '') + '</div>'; }).join('');
const sides = () => ({ na: val('m-na'), nb: val('m-nb'), ca: val('m-ca'), cb: val('m-cb') });
const sidesOk = () => { const x = sides(), t = !x.na || !x.nb ? 'İki takıma da ad yaz.' : x.na.toLocaleLowerCase('tr') === x.nb.toLocaleLowerCase('tr') ? 'İki takımın adı farklı olmalı.' : x.ca === x.cb ? 'İki takıma farklı renk seç.' : ''; if (t) toast(t); return !t; };
const OWN = 'Maç hakkında düşüncelerin neler?';
const dirtyM = m => D.rsvp.some(r => r.match === m.id) || D.games.some(r => r.match === m.id) || Object.values(m.line || {}).some(Boolean);
const W = {
  join: () => ['Takıma gir', fld('j-code', 'Takım kodu', inp('j-code', '', 'required maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Örneğin K7M2QX"'), 'Kodu kaptan ya da takımdan biri verir.') + foot('Devam'), async () => {
    const c = T.clean(val('j-code')); if (c.length !== 6) { toast('Takım kodu 6 karakter olmalı.'); return false; }
    await openTeam(() => real.findTeam(c), true); return false;
  }],
  login: (id, k) => {
    const g = gateT, l = g.players, who = k || '', lock = g.locks.find(x => x.id === who), isNew = who === 'yeni';
    return [g.team.name, `<div class="club">${crest(g.team)}<b>${lock ? 'Tekrar hoş geldin' : 'Takıma kaydol'}</b></div>` +
      fld('l-who', 'Adın', `<select id="l-who" required><option value="">Adını seç</option>${l.map(p => `<option value="${esc(p.id)}" ${p.id === who ? 'selected' : ''}>${esc(p.name)}${g.locks.some(x => x.id === p.id) ? '' : ' (kayıt olmamış)'}</option>`).join('')}<option value="yeni" ${isNew ? 'selected' : ''}>Listede yokum, yeni isim</option></select>`) +
      (!who ? '' : (isNew ? fld('l-name', 'Takımda görünecek adın', inp('l-name', '', 'required maxlength="30" autocomplete="name"')) : '') + (lock ? pinF('l-pin', 'PIN') : pinF('l-pin', 'Kendine PIN belirle', PINHELP) + pinF('l-pin2', 'PIN’i tekrar yaz')) + REM) +
      `<div class="row">${who ? `<button class="btn hot">${lock ? 'Giriş yap' : 'Kaydol ve gir'}</button>` : ''}<button type="button" class="btn" data-act="close">Vazgeç</button></div>` + (lock ? '<p class="soft">PIN’ini unuttuysan kaptan sıfırlayabilir.</p>' : ''), async () => {
        const pin = val('l-pin'), rem = $('#l-rem').checked, tid = g.team.id;
        if (lock) { let h; try { h = await real.acct.check(tid, who, lock, pin, rem); } catch (e) { toast(saveErr(e)); return false; } if (!h) { toast('PIN yanlış, tekrar dene.'); $('#l-pin').value = ''; $('#l-pin').focus(); return false; } enter(tid, who, h, rem, g.team); return true; }
        if (!pinOk('l-pin', 'l-pin2')) return false;
        let pid = who, name = isNew && val('l-name');
        if (isNew) { if (l.some(p => p.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'))) { toast('Bu isim zaten var. Listeden seç ya da soyadının ilk harfini ekle.'); return false; } pid = uid(); }
        try {
          const had = !isNew && await real.get(`teams/${tid}/locks/${pid}`); if (had && reg(had)) { toast('Bu isimle az önce biri kaydoldu.'); const t = await real.get('teams/' + tid); await openTeam(() => ({ code: g.team.code, ...t })); return false; }
          const h = await real.acct.reg(tid, pid, pin, rem, g.team.code);
          if (isNew) await real.set(`teams/${tid}/players/${pid}`, { name, pos: 'OS', power: 70, no: null }); enter(tid, pid, h, rem, g.team);
        } catch (e) { toast(saveErr(e)); return false; }
        toast('Kaydın tamam. Kartını Oyuncular bölümünden düzenleyebilirsin.'); return true;
      }];
  },
  create: () => {
    const l = legacy?.players.filter(p => !p.gone) || []; logoBlob = null;
    const bt = legacy?.team; if (bt?.logoBlob) logoBlob = bt.logoBlob;
    return ['Takım kur', (SITE ? `<div class="f"><span>Yedek dosyan varsa</span><div class="logo"><label class="btn" for="c-bak">${bt ? 'Yedek yüklendi, değiştir' : 'Yedekten yükle'}</label><input type="file" id="c-bak" class="hid" accept=".json,application/json"></div></div>` : '') + fld('c-name', 'Takımın adı', inp('c-name', bt?.name || '', 'required maxlength="30" autocomplete="off"')) + logoF(bt?.logoBlob ? `<img class="crest" src="${URL.createObjectURL(bt.logoBlob)}" alt="Yedekteki logo">` : '') + kindF(bt?.kind || 'karma') +
      (l.length ? `<label class="ck"><input type="checkbox" id="c-move" checked><span>Daha önce girdiğim ${l.length} oyuncu ve ${legacy.matches.length} maç bu takıma taşınsın</span></label>` + fld('c-who', 'Sen hangisisin?', `<select id="c-who"><option value="">Listede yokum, adımı yazacağım</option>${l.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>`) : '') +
      fld('c-me', 'Senin adın', inp('c-me', '', 'maxlength="30" autocomplete="name"' + (l.length ? '' : ' required')), l.length ? 'Yukarıdan adını seçtiysen boş bırak.' : 'Takımın kaptanı olursun.') +
      pinF('l-pin', 'Kendine PIN belirle', PINHELP) + pinF('l-pin2', 'PIN’i tekrar yaz') + REM + foot('Takımı kur'), async () => {
        const move = $('#c-move')?.checked, pick = move && val('c-who'), name = val('c-me'); if (!pick && !name) { toast('Adını seç ya da yaz.'); return false; } if (!pinOk('l-pin', 'l-pin2')) return false;
        const tid = uid(), at = 'teams/' + tid, pid = pick || uid();
        try {
          const h = await real.acct.reg(tid, pid, val('l-pin'), $('#l-rem').checked), team = { name: val('c-name'), kind: val('c-kind'), captain: pid, at: Date.now(), logo: logoBlob ? await real.addPhoto(logoBlob) : null, code: T.code() };
          await real.addTeam(tid, team); // kurallar kaptanı takım belgesinden tanır
          if (move) { toast('Eski kayıtlar taşınıyor.'); await bringIn(at, pid); }
          if (!pick) await real.set(`${at}/players/${pid}`, { name, pos: 'OS', power: 70, no: null });
          if (move && !SITE) await real.set('meta/legacy', { moved: tid }).catch(() => {});
          enter(tid, pid, h, $('#l-rem').checked, { ...team, id: tid });
        } catch (e) { toast(e?.code === 'quota_or_state' || e?.code === 'unsupported_type' ? 'Logo yüklenemedi. Başka bir görsel dene.' : saveErr(e)); return false; }
        toast('Takım kuruldu. Kodu gruba gönder, herkes kaydolsun.'); location.hash = 'mac'; return true;
      }];
  },
  me: () => [me().name, `<p>${esc(groupName())} takımında${cap() ? ' kaptan olarak' : ''} giriş yaptın.</p><div class="stackf"><button type="button" class="btn hot" data-act="player" data-id="${esc(me().id)}">Kartımı düzenle</button>${demo ? '' : '<button type="button" class="btn" data-act="newpin">PIN değiştir</button><button type="button" class="btn" data-act="logout">Çıkış yap ya da takım değiştir</button>'}<button type="button" class="btn" data-act="close">Kapat</button></div>`, null],
  newpin: () => ['PIN değiştir', pinF('l-old', 'Şimdiki PIN') + pinF('l-pin', 'Yeni PIN', PINHELP) + pinF('l-pin2', 'Yeni PIN’i tekrar yaz') + foot('Kaydet'), async () => {
    if (!pinOk('l-pin', 'l-pin2')) return false; const was = sess.h; let h;
    try { h = await real.acct.change(sess.tid, sess.pid, D.locks.find(x => x.id === sess.pid), val('l-old'), val('l-pin')); } catch (e) { sess.h = was; toast(saveErr(e)); return false; }
    if (!h) { toast('Şimdiki PIN yanlış.'); return false; } sess.h = h;
    (ss.get() ? ss : { set: v => ls.set(KEY, v) }).set(JSON.stringify(sess)); toast('PIN değişti. Diğer cihazlarda yeniden giriş yapman gerekir.'); return true;
  }],
  team: () => {
    logoBlob = null; const reg = active().filter(p => D.locks.some(l => l.id === p.id)), no = active().filter(p => !reg.includes(p));
    return [groupName(), `<div class="code"><span>Takım kodu</span><b>${esc(D.team.code)}</b><button type="button" class="btn hot" data-act="invite">Davet gönder</button>${SITE && cap() && !demo ? '<button type="button" class="btn" data-act="ask" data-k="kod">Kodu değiştir</button>' : ''}</div>` +
      (cap() ? fld('c-name', 'Takımın adı', inp('c-name', D.team.name, 'required maxlength="30"')) + logoF(crest()) + kindF(D.team.kind) : `<div class="club">${crest()}</div>`) +
      `<div><h3>Kayıtlı oyuncular (${reg.length})</h3>${reg.map(p => `<div class="mem"><span>${esc(p.name)}${p.id === D.team.captain ? ' <b>Kaptan</b>' : ''}</span>${cap() && p.id !== me().id ? `<button type="button" class="btn" data-act="unlock" data-id="${esc(p.id)}">PIN sıfırla</button>` : ''}</div>`).join('') || '<p class="soft">Henüz kimse yok.</p>'}${no.length ? `<p class="soft">Kayıt olmayanlar: ${esc(no.map(p => p.name).join(', '))}</p>` : ''}</div>` +
      (cap() ? foot('Kaydet', !SITE && !demo && saver ? '<button type="button" class="btn" data-act="backup">Siteye taşımak için yedek al</button>' : '') : '<p class="soft">Takım bilgilerini kaptan değiştirir.</p><div><button type="button" class="btn" data-act="close">Kapat</button></div>'), cap() ? async () => {
        const old = D.team.logo; let logo = old || null; try { if (logoBlob) logo = await store.addPhoto(logoBlob); await store.setTeam({ name: val('c-name'), kind: val('c-kind'), logo }); } catch (e) { toast(logoBlob ? upErr(e) : saveErr(e)); return false; }
        if (old && old !== logo) store.dropPhoto(old); return true;
      } : null];
  },
  player: (id, k) => {
    const p = P(id) || { power: 70, pos: 'OS', id: k || uid(), look: 0, name: '' }, at = L.attrs(p); crop = null;
    return [id ? 'Oyuncuyu düzenle' : 'Yeni oyuncu', `<div class="edit"><div class="prev"><div id="p-card" data-id="${esc(p.id)}">${big(p, L.overall(at, p.pos))}</div>
      ${store.addPhoto ? `<div class="row ph-b"><label class="btn hot" for="p-file">Fotoğraf seç</label><input type="file" id="p-file" accept="image/*"><button type="button" class="btn" data-act="nophoto" id="p-del" ${p.photo ? '' : 'hidden'}>Fotoğrafı kaldır</button></div>
      <div id="p-zoomw" hidden>${fld('p-zoom', 'Yakınlaştır', '<input type="range" id="p-zoom" min="1" max="4" step="0.02" value="1">', 'Fotoğrafı kartın üstünde sürükleyerek ortala.')}</div>` : '<p class="soft">Fotoğraf eklemek için Editör yetkisi gerekiyor.</p>'}
      <button type="button" class="btn" data-act="look" id="p-lk" ${p.photo ? 'hidden' : ''}>Karikatürü değiştir</button><input type="hidden" id="p-look" value="${+p.look || 0}"><input type="hidden" id="p-ph" value="${esc(p.photo || '')}"></div>
      <div class="stackf">` + fld('p-name', 'Ad', inp('p-name', p.name, 'maxlength="30" required autocomplete="off"')) +
      `<div class="two">${fld('p-pos', 'Mevki', `<select id="p-pos">${['KL', 'DF', 'OS', 'FV'].map(g => `<optgroup label="${L.GRP[g]}">${L.IN[g].map(k => `<option value="${k}" ${k === p.pos ? 'selected' : ''}>${posT(k)}</option>`).join('')}</optgroup>`).join('')}</select>`)}${fld('p-no', 'Forma no', inp('p-no', p.no, 'type="number" min="0" max="99" inputmode="numeric"'))}</div>` +
      `<details class="alt" id="p-alt" ${L.alts(p).length ? 'open' : ''}><summary>Alternatif mevkiler: <b id="p-altt">${esc(L.altText(p) || 'yok')}</b></summary><p class="soft">Gerektiğinde oynayabileceği yerlere dokun. Otomatik kadro önce asıl mevkiye, orası doluysa bunlara bakar.</p>
        <div class="row"><button type="button" class="tag" data-act="altall" id="p-every" aria-pressed="${L.every(p)}">Her yerde oynar</button></div>
        ${['DF', 'OS', 'FV', 'KL'].map(g => `<div role="group" aria-label="${L.GRP[g]}"><small>${L.GRP[g]}</small><div class="row">${L.IN[g].map(k => `<button type="button" class="tag" data-act="alt" data-k="${k}" ${k === p.pos ? 'hidden' : ''} aria-pressed="${L.alts(p).includes(k)}">${posT(k)}</button>`).join('')}</div></div>`).join('')}</details>` +
      `<div class="at all"><label for="p-power">Genel güç</label><input type="range" id="p-power" min="30" max="99" value="${L.overall(at, p.pos)}"><output id="p-out">${L.overall(at, p.pos)}</output></div>` +
      at.map((v, i) => `<div class="at"><label for="p-a${i}" id="p-l${i}">${(L.ATT[L.grp(p.pos)] || L.ATT._)[i]}</label><input type="range" id="p-a${i}" min="20" max="99" value="${v}"><output id="p-o${i}">${v}</output></div>`).join('') +
      '<p class="soft">Genel güç, mevkiye göre özelliklerden hesaplanır. Hepsini birden oynatmak için onu kaydır.</p>' +
      `<div class="row"><button class="btn hot">Kaydet</button>${id ? '' : '<button class="btn" data-next="1">Kaydet ve yenisini ekle</button>'}<button type="button" class="btn" data-act="close">Vazgeç</button>${id && cap() && id !== me().id ? `<button type="button" class="btn bad" data-act="ask" data-k="goner" data-id="${esc(id)}">Gruptan çıkar</button>` : ''}</div></div></div>`,
      async () => {
        const d = draft(), old = P(p.id)?.photo; let photo = val('p-ph') || null;
        if (crop) {
          try { photo = await store.addPhoto(await new Promise((y, n) => crop.cv.toBlob(b => (b ? y(b) : n()), 'image/jpeg', .86))); }
          catch (e) { toast(upErr(e)); return false; }
        }
        const ok = await save(P(p.id) ? 'update' : 'set', 'players/' + p.id, { name: d.name, pos: d.pos, alt: d.alt, no: d.no === '' ? null : +d.no, look: d.look, at: d.at, power: L.overall(d.at, d.pos), photo });
        if (ok) { star = p.id; filt = ''; if (old && old !== photo) store.dropPhoto(old); toast(`${d.name} kadroda.`); } else if (crop && photo) store.dropPhoto(photo);
        return ok;
      }];
  },
  bulk: () => ['Oyuncuları toplu ekle', fld('b-list', 'Her satıra bir isim', '<textarea id="b-list" required rows="9" placeholder="Ahmet&#10;Mehmet, DF, 75&#10;Ali, KL"></textarea>', 'İstersen virgülle mevki (KL, STP, SĞB, MO, SNT gibi) ve 30–99 arası güç ekle. Yazmazsan orta saha ve 70 olur.') + foot('Ekle'), async () => {
    const have = new Set(active().map(p => p.name.toLocaleLowerCase('tr'))), rows = val('b-list').split('\n').map(s => s.split(/[,;\t]/).map(x => x.trim())).filter(r => r[0]); let n = 0, skip = 0;
    for (const [name, ...r] of rows) {
      const key = name.toLocaleLowerCase('tr'); if (have.has(key)) { skip++; continue; } have.add(key);
      const pos = r.map(L.code).find(Boolean) || 'OS', pw = r.map(Number).find(x => x >= 1 && x <= 99) || 70;
      if (!await save('set', 'players/' + uid(), { name: name.slice(0, 30), pos, power: Math.round(pw), no: null })) return false; n++;
    }
    toast(`${n} oyuncu eklendi.${skip ? ` ${skip} isim zaten vardı.` : ''}`); return true;
  }],
  names: id => { const m = M(id); return ['Takım adları', teamF(m) + '<p class="soft">Sonraki maçlar da bu adlarla açılır.</p>' + foot('Kaydet'), async () => sidesOk() && save('update', 'matches/' + id, sides())]; },
  // k: iki tarafın elleri ve ekran ("a|b|ekran"); seçimler ekranda hiç görünmez
  tkm: (id, k) => {
    const m = M(id), [a, b, scr] = k.split('|'), r = L.rps(a, b), N = { a: m.na, b: m.nb }, end = a.length === b.length && a.length, s = scr === 'b' ? 'b' : 'a';
    const quit = '<button type="button" class="btn" data-act="close">Vazgeç</button>';
    if (scr === 'son') { const x = a.at(-1), y = b.at(-1); return [r.win ? 'Sonuç' : 'Berabere!', `<div class="duel" ${tint(m)}>${[['a', x], ['b', y]].map(([q, h]) => `<div class="${q} ${!r.win ? '' : r.win === q ? 'won' : 'lost'}">${F.hand(h)}<b>${esc(N[q])}</b><span>${RPS[h]}</span></div>`).join('')}</div><p>${r.win ? `<b>${SAY[r[r.win]]}.</b> Maça ${esc(N[r.win])} başlıyor.` : 'İkiniz de aynısını seçtiniz. Bir el daha!'}</p><div class="row">${r.win ? '<button type="button" class="btn hot" data-act="close">Tamam</button>' : `<button type="button" class="btn hot" data-act="tkgo" data-k="a">Tekrar oyna</button>${quit}`}</div>`, null]; }
    if (scr === 'ver') return ['Telefonu ver', `<p><b>${esc(N.a)} seçti.</b> Telefonu ${esc(N.b)} oyuncusuna ver.</p><div class="row"><button type="button" class="btn hot big" data-act="tkgo" data-k="b">Telefon bende</button>${quit}</div>`, null];
    return [`${N[s]} seçiyor`, `<p>${esc(N[s === 'a' ? 'b' : 'a'])} ekrana bakmasın.</p><div class="${s}" ${tint(m)}>${hands('tkhand')}</div><div>${quit}</div>`, null];
  },
  match: id => {
    const nid = id || uid(); // kimlik form açılırken belli olur, tekrar denemek ikinci maç oluşturmaz
    const m = M(id), last = m || opens().at(-1) || dones()[0], d = m ? new Date(m.date) : last ? new Date(last.date) : new Date();
    if (!m) { if (last) do d.setDate(d.getDate() + 7); while (d < Date.now()); else { d.setDate(d.getDate() + 1); d.setHours(21, 0); } }
    const s = iso(d);
    return [m ? 'Maçı düzenle' : 'Yeni maç', `<div class="two">${fld('m-day', 'Gün', inp('m-day', s.slice(0, 10), 'type="date" required'))}${fld('m-hour', 'Saat', inp('m-hour', s.slice(11), 'type="time" required'))}</div>` + (m && new Date(m.date) <= Date.now() ? '<label class="ck"><input type="checkbox" id="m-late"><span>Bu maç oynanmadı, ertelendi</span></label>' : '') + (m && dirtyM(m) ? `<label class="ck" id="m-clr" data-d="${s.slice(0, 10)}" hidden><input type="checkbox" id="m-new" checked><span>Gün değişti: gelenler, kadro ve taş kâğıt makas sıfırlansın</span></label>` : '') +
      fld('m-place', 'Saha', inp('m-place', last?.place, 'maxlength="60" placeholder="Saha adı veya semt"')) +
teamF(last, m ? L.sizes(m) : last ? L.sizes(last).map((_, i, s) => Math.max(...s)) : [7, 7]) + `<p class="soft">Sayılar farklı olabilir, örneğin 7’ye 6. İki takım dolunca sonradan gelenler yedeğe düşer.</p>` +
      fld('m-note', 'Not', inp('m-note', m?.note, 'maxlength="140" placeholder="İsteğe bağlı"')) + foot('Kaydet', m ? `<button type="button" class="btn" data-act="result" data-id="${esc(id)}">Sonucu gir</button><button type="button" class="btn bad" data-act="ask" data-k="delmatch" data-id="${esc(id)}">Maçı sil</button>` : ''),
      async () => { if (!sidesOk()) return false; const x = { ...sides(), date: val('m-day') + 'T' + val('m-hour'), place: val('m-place'), size: +val('m-sizea'), sizeB: +val('m-sizeb'), note: val('m-note') }; if (!m) { x.status = 'open'; x.line = {}; }
        const tw = (!m || x.date.slice(0, 10) !== m.date.slice(0, 10)) && twins({ id: nid, date: x.date })[0]; if (tw) { toast(`${day(x.date)} için zaten bir maç var${tw.status === 'done' ? `, sonucu ${+tw.sa}–${+tw.sb}` : ''}. Başka bir gün seç.`); return false; }
        if (m && new Date(m.date) <= Date.now() && new Date(x.date) > Date.now() && !$('#m-late')?.checked) { toast(`${day(m.date)} maçının sonucu girilmemiş. Oynandıysa önce sonucunu gir, kayıtlarda kalsın. Oynanmadıysa “ertelendi” kutusunu işaretle.`); return false; }
        const clr = m && $('#m-clr') && !$('#m-clr').hidden && $('#m-new').checked;
        if (clr) { x.line = Object.fromEntries(Object.keys(m.line || {}).map(k => [k, null])); x.reminded = null; }
        const ok = await save(m ? 'update' : 'set', 'matches/' + nid, x); if (!ok) return false; curId = nid;
        if (clr) { undo = undo.filter(u => u.m !== nid); for (const c of ['rsvp', 'games']) for (const r of D[c].filter(r => r.match === nid)) if (!await save('del', c + '/' + r.id)) return false; toast('Maç yeni güne alındı. Herkes yeniden cevap versin.'); }
        return true; }];
  },
  status: id => { const m = cur(), s = att(m).by[id]?.s; return [nm(id), `<p class="soft">${esc(day(m.date))} maçı için durumu</p><div class="stackf">${[['yes', 'Geliyor'], ['maybe', 'Belki'], ['no', 'Gelemiyor'], ['', 'Cevap yok']].map(([k, t]) => `<button type="button" class="btn ${(s || '') === k ? 'hot' : ''}" data-act="setst" data-id="${esc(id)}" data-s="${k}">${t}</button>`).join('')}</div>`, null]; },
  result: id => {
    const m = M(id), l = L.line(m), ps = played(m), side = s => l.filter(o => P(o.id) && L.team(o) === s).map(o => o.id), n0 = (k, p) => +(m[k]?.[p] || 0);
    const rows = ids => ids.map(p => `<div class="pl"><span>${esc(nm(p))}</span><input type="number" min="0" max="30" inputmode="numeric" id="go-${esc(p)}" aria-label="${esc(nm(p))} gol" value="${n0('goals', p) || ''}" placeholder="0"><input type="number" min="0" max="30" inputmode="numeric" id="as-${esc(p)}" aria-label="${esc(nm(p))} asist" value="${n0('assists', p) || ''}" placeholder="0"></div>`).join('');
    const h = t => `<div class="pl soft"><b>${esc(t)}</b><span>Gol</span><span>Asist</span></div>`;
    const was = m.status; return [`Maç sonu, ${fmt(m.date, { day: 'numeric', month: 'long' })}`, `<div class="two">${fld('sa', esc(m.na), inp('sa', m.sa ?? '', 'type="number" min="0" max="99" inputmode="numeric" required'))}${fld('sb', esc(m.nb), inp('sb', m.sb ?? '', 'type="number" min="0" max="99" inputmode="numeric" required'))}</div>` +
      fld('sum', 'Maç özeti', `<textarea id="sum" maxlength="3000" placeholder="Maçın hikâyesi, unutulmaz anlar, tartışmalı pozisyonlar">${esc(m.summary)}</textarea>`) +
      (l.length ? h(m.na) + rows(side('a')) + h(m.nb) + rows(side('b')) : `<p class="soft">Kadro kurulmadığı için bu maç galibiyet istatistiğine girmez. İstersen önce Kadro bölümünde takımları kur.</p>` + (ps.length ? h('Oyuncu') + rows(ps) : '')) +
      foot('Kaydet', m.status === 'done' && cap() ? `<button type="button" class="btn bad" data-act="ask" data-k="delmatch" data-id="${esc(id)}">Maçı sil</button>` : ''),
      async () => {
        const g = pre => Object.fromEntries(ps.map(p => [p, +($('#' + CSS.escape(pre + p))?.value || 0)])), G1 = g('go-'), A1 = g('as-'), sum = (o, l) => l.reduce((t, p) => t + (o[p] || 0), 0);
        if (was !== 'done' && M(id)?.status === 'done') { toast(`Sen yazarken başkası bu maçın sonucunu girdi: ${+M(id).sa}–${+M(id).sb}. Değiştirmek için Gazete’de Düzenle’ye dokun.`); return true; }
        for (const [t, n, ids] of l.length ? [[m.na, +val('sa'), side('a')], [m.nb, +val('sb'), side('b')]] : [['İki takım', +val('sa') + +val('sb'), ps]]) {
          if (sum(G1, ids) > n) { toast(`${t} ${n} gol attı ama oyunculara ${sum(G1, ids)} gol yazılmış.`); return false; }
          if (sum(A1, ids) > n) { toast(`${t} ${n} gol attı ama ${sum(A1, ids)} asist yazılmış.`); return false; }
        }
        const ok = await save('update', 'matches/' + id, { sa: +val('sa'), sb: +val('sb'), summary: val('sum'), goals: G1, assists: A1, status: 'done' });
        if (ok) { location.hash = 'sonuclar'; toast('Sonuç kaydedildi, oylama açık.'); } return ok;
      }];
  },
  vote: id => {
    const m = M(id), v = D.votes.find(x => x.match === id && x.voter === me().id) || {}, ps = played(m).filter(p => p !== me().id).sort((a, b) => nm(a).localeCompare(nm(b), 'tr'));
    const s = (i, w, x = '') => `<select id="${i}" ${x}><option value="">Seç</option>${ps.map(p => `<option value="${esc(p)}" ${p === w ? 'selected' : ''}>${esc(nm(p))}</option>`).join('')}</select>`;
    return [`Oy ver: ${me().name}`, fld('v-mvp', 'Haftanın oyuncusu', s('v-mvp', v.mvp, 'required')) + fld('v-flop', 'Haftanın kazması', s('v-flop', v.flop), 'İsteğe bağlı, dostça.') +
      `<div><h3>Oyunculara puan ver</h3><p class="soft">1–10 arası, istediğini boş bırak. En az iki kişi puanlayınca oyuncunun gücüne yansır.</p></div>` +
      ps.map(p => `<div class="pl one"><label for="ra-${esc(p)}">${esc(nm(p))}</label><select id="ra-${esc(p)}"><option value="">–</option>${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(n => `<option ${v.ratings?.[p] === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`).join('') + foot('Oyumu kaydet'),
      () => val('v-flop') && val('v-flop') === val('v-mvp') ? (toast('Aynı kişi hem haftanın oyuncusu hem kazması olamaz.'), false) : save('set', `votes/${id}~${me().id}`, { match: id, voter: me().id, mvp: val('v-mvp'), flop: val('v-flop'), ratings: Object.fromEntries(ps.map(p => [p, +$('#' + CSS.escape('ra-' + p)).value]).filter(x => x[1])) }).then(ok => (ok && toast('Oyun kaydedildi.'), ok))];
  },
  talk: (id, k) => {
    const m = M(id), ps = played(m).filter(x => cap() || x === me().id).sort((a, b) => nm(a).localeCompare(nm(b), 'tr')), [p, n] = k.split('|'), old = D.talks.find(t => t.match === id && t.player === p), all = old?.qa || [], own = all.find(x => x.q === OWN)?.a || '', rest = all.filter(x => x.q !== OWN), qa = +n === 0 && rest.length ? rest : F.interview(talkCtx(m, p), id + p + n), on = !(+n === 0 && old && !rest.length);
    return ['Maç sonu mikrofonu', fld('t-who', 'Mikrofon kimde?', `<select id="t-who">${ps.map(x => `<option value="${esc(x)}" ${x === p ? 'selected' : ''}>${esc(nm(x))}</option>`).join('')}</select>`, 'Serbestçe yaz, hazır soruları cevapla ya da ikisini birden yap.') +
      `<div class="f"><span>Gönderideki fotoğraf</span><div class="bgs">${[['', pic(P(p)), 'Oyuncu kartı'], ...photosOf(m).map((x, i) => [x.asset, shot(x.asset, p), `${i + 1}. maç fotoğrafı`])].map(([v, h, t]) => `<button type="button" data-act="bgsel" data-v="${esc(v)}" aria-pressed="${v === (old?.bg || '')}" aria-label="${t}">${h}</button>`).join('')}</div><small>Kendiliğinden oyuncu kartındaki fotoğraf gelir. Maç fotoğraflarından birini de seçebilirsin.</small></div><input type="hidden" id="t-bg" value="${esc(old?.bg || '')}">` + fld('t-own', OWN, `<textarea id="t-own" rows="5" maxlength="600" placeholder="Aklına ne gelirse kendi cümlelerinle yaz">${esc(own)}</textarea>`, 'Boş bırakırsan gönderide görünmez.') + `<div class="row between"><h3>Muhabirin soruları</h3><button type="button" class="btn" data-act="retalk">Başka sorular sor</button></div><p class="soft">Cevaplar taslak, dilediğin gibi değiştir. İşaretini kaldırdığın soru gönderiye girmez.</p>` +
      qa.map((x, i) => `<div class="qf"><label class="ck"><input type="checkbox" id="t-c${i}" ${on ? 'checked' : ''}><span id="t-q${i}">${esc(x.q)}</span></label><textarea id="t-${i}" rows="3" maxlength="600" aria-labelledby="t-q${i}">${esc(x.a)}</textarea></div>`).join('') + foot('Gazeteye bas', old ? `<button type="button" class="btn bad" data-act="deltalk" data-id="${esc(old.id)}">Röportajı sil</button>` : ''),
      () => {
        const out = [{ q: OWN, a: val('t-own') }, ...qa.map((x, i) => ({ q: x.q, a: $('#t-c' + i).checked ? val('t-' + i) : '' }))].filter(x => x.a);
        if (!out.length) { toast('En az bir şey söyle, muhabir boş dönmesin.'); return false; }
        return save('set', `talks/${id}~${p}`, { match: id, player: p, at: old?.at || Date.now(), bg: val('t-bg'), qa: out }).then(ok => (ok && toast('Röportaj baskıda.'), ok));
      }];
  },
  album: () => ['Maç postu', `<div class="f"><span>Tasarım</span><div class="row">${H.STYLES.map(([v, t]) => `<button type="button" class="btn seg" data-act="alset" data-k="style" data-v="${v}" aria-pressed="${AL.style === v}">${t}</button>`).join('')}</div></div>
    <div class="f"><span>Boyut</span><div class="row"><button type="button" class="btn seg" data-act="alset" data-k="tall" data-v="" aria-pressed="${!AL.tall}">Gönderi</button><button type="button" class="btn seg" data-act="alset" data-k="tall" data-v="1" aria-pressed="${AL.tall}">Hikâye</button></div></div>
    <div class="post"><div class="rail ${AL.tall ? 'tall' : ''}" id="al-rail" tabindex="0" role="group" aria-label="Postun kareleri, kaydırılabilir">${AL.slides.map((s, i) => `<section class="sl"><img alt="${i + 1}. kare" hidden></section>`).join('')}</div>
    <div class="dots"><button type="button" class="arr" data-act="slide" data-s="-1" aria-label="Önceki kare">‹</button><span>${AL.slides.map(() => '<i></i>').join('')}</span><button type="button" class="arr" data-act="slide" data-s="1" aria-label="Sonraki kare">›</button></div></div>
    <h3 id="al-no"></h3>${fld('al-t', 'Başlık', '<input id="al-t" maxlength="80" autocomplete="off">')}${fld('al-x', 'Açıklama', '<textarea id="al-x" rows="3" maxlength="280"></textarea>')}
    <label class="ck"><input type="checkbox" id="al-on"><span>Bu kare posta girsin</span></label>
    <div class="row"><button type="button" class="btn" data-act="alsug">Başka yazı öner</button>${AL.extra < 4 ? '<button type="button" class="btn" data-act="aladd">Yazı karesi ekle</button>' : ''}</div>
    <div class="row">${canSend() ? '<button type="button" class="btn hot" data-act="shsend" data-l="Paylaş" disabled>Hazırlanıyor</button>' : ''}${saver || SITE ? `<button type="button" class="btn ${canSend() ? '' : 'hot'}" data-act="shsave" data-l="İndir" disabled>Hazırlanıyor</button>` : ''}<button type="button" class="btn" data-act="close">Kapat</button></div>`],
  post: () => ['Postu paylaş', `<div class="row"><button type="button" class="btn seg" data-act="shtall" data-v="0" aria-pressed="true">Gönderi</button><button type="button" class="btn seg" data-act="shtall" data-v="1" aria-pressed="false">Hikâye</button></div>
    <p class="soft">İstemediğin karenin işaretini dokunarak kaldır.</p><div id="shots"></div>
    <div class="row">${canSend() ? '<button type="button" class="btn hot" data-act="shsend" data-l="Paylaş" disabled>Hazırlanıyor</button>' : ''}${saver || SITE ? `<button type="button" class="btn ${canSend() ? '' : 'hot'}" data-act="shsave" data-l="İndir" disabled>Hazırlanıyor</button>` : ''}<button type="button" class="btn" data-act="close">Kapat</button></div>`],
  share: (id, k) => [k === 'invite' ? 'Takıma davet et' : 'WhatsApp’a gönder', (SHOT[k] ? `<div class="shot small"><img id="w-img" alt="Mesajla gidecek fotoğraf" hidden></div><div class="row">${imgBtns()}</div>` : '') + fld('w-txt', SHOT[k] ? 'Mesaj' : 'Göndermeden önce düzenleyebilirsin', `<textarea id="w-txt" rows="${SHOT[k] ? 7 : 12}">${esc(msg(k, M(id)))}</textarea>`, SHOT[k] ? (canSend() ? '“Fotoğrafı gönder” fotoğrafla mesajı birlikte paylaşır.' : 'WhatsApp bağlantısı fotoğraf taşıyamıyor: fotoğrafı indirip gruba ekle, mesajı ayrıca gönder.') : '') + `<div class="row"><a class="btn ${SHOT[k] ? '' : 'hot'}" id="w-go" target="_blank" rel="noopener" data-act="wago" data-id="${esc(id)}" data-k="${k}">${SHOT[k] ? 'Yalnız mesajı aç' : 'WhatsApp’ta aç'}</a><button type="button" class="btn" data-act="copy">Mesajı kopyala</button><button type="button" class="btn" data-act="close">Kapat</button></div>`, null],
  photo: id => {
    const x = D.photos.find(p => p.id === id), l = photosOf(M(x.match)), i = l.indexOf(x);
    return [`Fotoğraf ${i + 1}/${l.length}`, `<img class="full" src="${esc(store.photoUrl(x.asset))}" alt="Maç fotoğrafı">${P(x.by) ? `<p class="soft">Ekleyen: ${esc(nm(x.by))}</p>` : ''}<div class="row">${l.length > 1 ? [['Önceki', -1], ['Sonraki', 1]].map(([t, d]) => `<button type="button" class="btn" data-act="photo" data-id="${esc(l[(i + d + l.length) % l.length].id)}">${t}</button>`).join('') : ''}<button type="button" class="btn" data-act="close">Kapat</button>${store.addPhoto ? `<button type="button" class="btn bad" data-act="ask" data-k="delphoto" data-id="${esc(id)}">Sil</button>` : ''}</div>`, null];
  },
  ask: (id, k) => k === 'delphoto' ? ['Fotoğraf silinsin mi?', '<p>Herkes için silinir ve geri alınamaz.</p>' + foot('Fotoğrafı sil'), async () => { const x = D.photos.find(p => p.id === id); const ok = !x || await save('del', 'photos/' + id); if (ok && x) store.dropPhoto(x.asset); return ok; }]
    : k === 'kod' ? ['Takım kodu değişsin mi?', '<p>Eski kod çalışmaz olur. Kayıtlı oyuncular etkilenmez, yeni katılacaklara yeni kodu göndermen gerekir.</p>' + foot('Kodu değiştir'), rotate]
    : k === 'goner' ? [`${nm(id)} gruptan çıkarılsın mı?`, '<p>Eski maçlardaki istatistikleri kalır, yeni maçlarda görünmez.</p>' + (SITE && !demo ? '<label class="ck"><input type="checkbox" id="g-kod" checked><span>Takım kodunu da değiştir, eski kodla geri giremesin</span></label>' : '') + foot('Çıkar'), async () => { const kod = $('#g-kod')?.checked; return (await save('update', 'players/' + id, { gone: true })) && (kod ? rotate() : true); }]
    : ['Maç silinsin mi?', '<p>Kadro, cevaplar, özet, oylar, röportajlar ve fotoğraflar da silinir. Geri alınamaz.</p>' + foot('Maçı sil'), async () => {
      for (const c of ['rsvp', 'votes', 'talks', 'photos', 'games']) for (const x of D[c].filter(x => x.match === id)) { if (!await save('del', c + '/' + x.id)) return false; if (c === 'photos') store.dropPhoto(x.asset); }
      return save('del', 'matches/' + id); }],
};
function msg(k, m) {
  const url = demo ? '' : APP_URL; if (k.startsWith('aw:')) {
    const [, t, p] = k.split(':'), a = award(t, p), u = a.by === 'v' ? 'oy' : 'puan';
    return [`🏆 *${AW[t]}${going(t, p) ? ' yarışı' : ''}*`, perName(t, p), '', `${going(t, p) ? 'Şimdilik önde' : 'Kazanan'}: *${a.win.map(x => nm(x.id)).join(', ')}*`, '', ...a.list.slice(0, 3).map((x, i) => `${i + 1}. ${nm(x.id)}, ${num(x[a.by])} ${u}`), url && '\n' + url].filter(x => x !== false && x !== undefined).join('\n');
  }
  if (k !== 'invite' && !m) return '';
  const a = m && att(m), names = l => l.map(p => p.name).join(', '), w = m && `${day(m.date)}, saat ${hour(m.date)}${m.place ? '\nSaha: ' + m.place : ''}`;
  if (k === 'invite') return `⚽ *${groupName()}* halı saha uygulamasına katıl\n${url}\n\nTakım kodu: *${D.team.code}*\nKodu gir, adını seç, kendine bir PIN belirle.`;
  if (k === 'remind') return [`⚽ *${today(m.date) ? 'Bugün maç var!' : 'Maç hatırlatması'}*`, w, '', `Gelenler (${a.main.length}/${a.cap}): ${names(a.main) || 'henüz yok'}`, a.reserve.length && `Yedekler: ${names(a.reserve)}`, a.maybe.length && `Belki: ${names(a.maybe)}`, a.none.length && `Cevap bekleniyor: ${names(a.none)}`, a.main.length < a.cap && `${a.cap - a.main.length} kişi eksik.`, url && `\nCevabını buradan ver: ${url}\nTakım kodu: ${D.team.code}`].filter(x => x || x === '').join('\n');
  if (k === 'line') { const T = s => L.line(m).filter(o => P(o.id) && L.team(o) === s).sort((x, y) => (s === 'a' ? y.y - x.y : x.y - y.y)).map(o => `• ${nm(o.id)}, ${L.POS[L.role(P(o.id), o)]}`).join('\n'); return `⚽ *Kadro belli oldu*\n${w}\n\n*${m.na}*\n${T('a')}\n\n*${m.nb}*\n${T('b')}${rps(m).win ? `\n\nİlk vuruş: ${rps(m).win === 'a' ? m.na : m.nb}` : ''}${url ? '\n\n' + url : ''}`; }
  if (k.startsWith('talk:')) { const t = talksOf(m).find(t => t.player === k.slice(5)); return `🎤 *Maç sonu: ${nm(k.slice(5))}*\n${m.na} ${m.sa}–${m.sb} ${m.nb}\n\n${(t?.qa || []).map(x => `*${x.q}*\n${x.a}`).join('\n\n')}${url ? '\n\n' + url : ''}`; }
  const V1 = L.tally(m, D.votes, 'mvp'), g = scorers(m, 'goals');
  return [`🗞️ *${F.after(m).toLocaleUpperCase('tr')}*`, `${m.na} ${m.sa}–${m.sb} ${m.nb}`, dt(m.date), g && `Goller: ${g}`, m.summary && '\n' + m.summary, V1.length && `\nHaftanın oyuncusu: ${L.winners(V1).map(nm).join(', ')}`, url && `\nOy vermek için: ${url}`].filter(Boolean).join('\n');
}
/* oyuncu düzenleyici: canlı kart ve fotoğraf kırpma */
const altBtns = () => [...document.querySelectorAll('#p-alt [data-k]')];
const draft = () => ({ alt: altBtns().filter(b => b.dataset.k !== val('p-pos') && b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.k), id: $('#p-card').dataset.id, name: val('p-name'), pos: val('p-pos'), no: val('p-no'), look: +val('p-look'), photo: crop ? null : val('p-ph') || null, at: [0, 1, 2, 3, 4, 5].map(i => +val('p-a' + i)) });
function repaint() {
  const d = draft(), n = L.overall(d.at, d.pos), lab = L.ATT[L.grp(d.pos)] || L.ATT._;
  $('#p-card').innerHTML = big(d, n); $('#p-power').value = n; $('#p-out').textContent = n;
  d.at.forEach((v, i) => { $('#p-o' + i).textContent = v; $('#p-l' + i).textContent = lab[i]; });
  altBtns().forEach(b => (b.hidden = b.dataset.k === d.pos)); $('#p-altt').textContent = L.altText(d) || 'yok'; $('#p-every').setAttribute('aria-pressed', L.every(d));
  if (crop) $('#p-card .slot').replaceChildren(crop.cv);
  if (store.addPhoto) { $('#p-zoomw').hidden = !crop; $('#p-del').hidden = !crop && !d.photo; } $('#p-lk').hidden = !!crop || !!d.photo;
}
function paintCrop() {
  const { cv, im, w, h } = crop, k = Math.max(cv.width / w, cv.height / h) * crop.z, W = w * k, H = h * k;
  crop.x = Math.min(0, Math.max(cv.width - W, crop.x)); crop.y = Math.min(0, Math.max(cv.height - H, crop.y));
  cv.getContext('2d').drawImage(im, crop.x, crop.y, W, H);
}
const upErr = e => (e?.code === 'quota_or_state' ? 'Fotoğraf alanı dolu. Eski fotoğraflardan birini kaldır.' : e?.code === 'not_granted' || e?.code === 'capability_disabled' ? 'Bu hesapla fotoğraf yüklenemiyor.' : 'Fotoğraf yüklenemedi, tekrar dene.');
// Maç fotoğrafları: küçültülür, sırayla yüklenir
async function shrink(f) {
  const url = URL.createObjectURL(f), im = new Image(); im.src = url;
  try { await im.decode(); const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); return await new Promise((y, n) => cv.toBlob(b => (b ? y(b) : n()), 'image/jpeg', .85)); }
  finally { URL.revokeObjectURL(url); }
}
$('#mfile').addEventListener('change', async e => {
  const fs = [...e.target.files], id = upFor, st = store; e.target.value = ''; let ok = 0, bad = 0;
  for (const [i, f] of fs.entries()) {
    toast(`Yükleniyor: ${i + 1}/${fs.length}`); let b; try { b = await shrink(f); } catch { bad++; continue; }
    let asset; try { asset = await st.addPhoto(b); } catch (x) { return toast(upErr(x)); }
    if (st !== store || !M(id)) return st.dropPhoto(asset);
    if (!await save('set', 'photos/' + uid(), { match: id, asset, by: me()?.id || '', at: Date.now() })) return st.dropPhoto(asset);
    ok++;
  }
  if (fs.length) toast([ok && `${ok} fotoğraf eklendi.`, bad && `${bad} dosya açılamadı, JPG veya PNG seç.`].filter(Boolean).join(' '));
});
async function pickPhoto(f) {
  if (!f) return; const url = URL.createObjectURL(f), im = new Image(), host = $('#p-card'); im.src = url;
  try { await im.decode(); } catch { URL.revokeObjectURL(url); return toast('Bu fotoğraf açılamadı. JPG veya PNG seç.'); }
  if ($('#p-card') !== host) return URL.revokeObjectURL(url);
  const cv = document.createElement('canvas'); cv.width = 480; cv.height = 560; cv.className = 'av ph crop';
  const w = im.naturalWidth, h = im.naturalHeight, k = Math.max(480 / w, 560 / h);
  crop = { cv, im, w, h, z: 1, x: (480 - w * k) / 2, y: (560 - h * k) / 4 }; $('#p-zoom').value = 1; cv.getContext('2d').imageSmoothingQuality = 'high';
  let g = null;
  cv.addEventListener('pointerdown', e => { g = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!g) return; const s = 480 / cv.getBoundingClientRect().width; crop.x += (e.clientX - g[0]) * s; crop.y += (e.clientY - g[1]) * s; g = [e.clientX, e.clientY]; paintCrop(); });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => (g = null));
  paintCrop(); repaint();
}
dlg.addEventListener('change', e => { if (e.target.id === 'p-file') { pickPhoto(e.target.files[0]); e.target.value = ''; } });
dlg.addEventListener('input', e => {
  const i = e.target.id; if (!$('#p-card') || i === 'p-file') return;
  if (i === 'p-zoom') { if (!crop) return; const z = +e.target.value, q = z / crop.z; crop.x = 240 - (240 - crop.x) * q; crop.y = 280 - (280 - crop.y) * q; crop.z = z; return paintCrop(); }
  if (i === 'p-power') { const d = draft(), t = +e.target.value; L.fit(d.at, d.pos, t).forEach((v, k) => ($('#p-a' + k).value = v)); }
  repaint();
});
let onok = null;
const SHOT = { line: lineupImg, remind: m => matchImg(m), result: m => matchImg(m) };
function show(name, id, k) {
  const [t, html, ok] = W[name](id, k); onok = ok; dlg.className = name === 'player' ? 'con' : ''; dstate = { name, id, k };
  dlg.innerHTML = `<form id="dform"><h2 id="dlgT">${esc(t)}</h2>${html}</form>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; walink();
  if (name === 'share' && SHOT[k] && M(id)) { if (img) URL.revokeObjectURL(img.url); img = null; postSig = ''; const was = dstate; SHOT[k](M(id)).then(b => { const e = $('#w-img'); if (e && dstate === was) setImg(e, b, k === 'line' ? 'kadro.png' : 'mac.png'); }, () => toast('Fotoğraf hazırlanamadı, mesajı yine de gönderebilirsin.')); }
}
const close = () => dlg.close();
dlg.addEventListener('close', () => { if (dlg.open) return; dstate = null; dlg.innerHTML = ''; dropShots(); if (crop) { URL.revokeObjectURL(crop.im.src); crop = null; } });
const walink = () => { const g = $('#w-go'); if (g) g.href = 'https://wa.me/?text=' + encodeURIComponent($('#w-txt').value); };
const bgmark = () => dlg.querySelectorAll('.bgs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === $('#t-bg').value));
dlg.addEventListener('scroll', e => { if (e.target.id === 'al-rail') alInfo(); }, true);
dlg.addEventListener('input', e => { if (e.target.id.startsWith('al-')) return alEdit(e.target.id === 'al-on'); if (e.target.id === 't-bg') bgmark(); walink(); });
dlg.addEventListener('change', async e => {
  if (e.target.id === 'm-day' && $('#m-clr')) $('#m-clr').hidden = e.target.value === $('#m-clr').dataset.d;
  if (e.target.id === 'c-bak') { const f = e.target.files[0]; if (!f) return; try { legacy = await readBackup(f); show('create'); } catch { toast('Bu dosya bir takım yedeği değil.'); } }
  if (e.target.id === 'l-who') show('login', dstate.id, e.target.value);
  if (e.target.id === 'c-logo') { const f = e.target.files[0]; if (!f) return; try { const b = await T.png(f); if (!$('#c-prev')) return; logoBlob = b; $('#c-prev').innerHTML = `<img class="crest" src="${URL.createObjectURL(b)}" alt="Seçilen logo">`; } catch { toast('Bu görsel açılamadı. PNG veya JPG seç.'); } }
});
dlg.addEventListener('change', e => {
  const s = /^m-c([ab])$/.exec(e.target.id)?.[1]; if (!s) return; const n = $('#m-n' + s), t = e.target;
  if (n.value.trim() === TN(t.dataset.was)) n.value = TN(t.value); // adı elle yazılmadıysa rengi izler
  t.dataset.was = t.value; t.parentElement.style.setProperty('--c', COL[t.value][1]);
});
view.addEventListener('input', e => { const k = { 'po-head': 'head', 'po-sub': 'sub' }[e.target.id]; if (k) { PO[k] = e.target.value; paintPost(); } });
view.addEventListener('change', async e => {
  if (e.target.id === 'po-m') { const v = e.target.value; if (M(v).status === 'done') PO.done = v; else { PO.done = ''; curId = v; sel = null; } render(); }
  if (e.target.id === 'po-file') { const f = e.target.files[0]; if (!f) return; try { const b = await shrink(f); if (PO.file) URL.revokeObjectURL(PO.file.url); PO.file = { url: URL.createObjectURL(b) }; render(); } catch { toast('Bu fotoğraf açılamadı. JPG veya PNG seç.'); } }
});
view.addEventListener('change', e => { if (e.target.id === 'aw-p') { awP = e.target.value; render(); } });
dlg.addEventListener('change', e => { if (e.target.id === 't-who') show('talk', dstate.id, e.target.value + '|0'); });
dlg.addEventListener('submit', async e => {
  e.preventDefault(); if (!onok) return; const b = dlg.querySelector('button.hot:not([type=button])'), was = dstate, next = e.submitter?.dataset.next; b.disabled = true;
  const ok = await onok(); if (dstate === was) { if (ok) { close(); render(); if (next) A.player({}); } else b.disabled = false; }
});

/* eylemler */
const setRsvp = (id, s) => { const m = cur(), key = `rsvp/${m.id}~${id}`, was = att(m).by[id]?.s; if ((was || '') === s) return; return s ? save('set', key, { match: m.id, player: id, s, at: Date.now() }) : save('del', key); };
const A = {
  close, group: () => D.team && show('team'), who: () => me() && show('me'), bulk: () => show('bulk'), player: d => show('player', d.id, d.id ? undefined : uid()), match: d => { const w = !d.id && ahead(); return w ? toast(`Önce ${day(w.date)} maçı oynansın, sıradakini sonra açarsın.`) : show('match', d.id); }, status: d => (cap() || d.id === me().id ? show('status', d.id) : toast('Herkes kendi cevabını verir. Başkası adına yalnızca kaptan girebilir.')),
  result: d => { const m = M(d.id); return m.status !== 'done' && new Date(m.date) > Date.now() ? toast(`Maç daha oynanmadı. Sonucu ${day(m.date)}, ${hour(m.date)} sonrasında girebilirsin.`) : show('result', d.id); }, ask: d => show('ask', d.id, d.k), vote: d => show('vote', d.id), share: d => show('share', d.id || cur().id, d.k),
  talk: d => {
    const all = played(M(d.id)), mine = me().id; if (!all.length) return toast('Bu maçta oynayan oyuncu görünmüyor. Önce sonucu düzenle.');
    if (!cap() && !all.includes(mine)) return toast('Bu maçta oynamadın, mikrofon oynayanlarda.');
    const free = all.filter(p => !D.talks.some(t => t.match === d.id && t.player === p)); show('talk', d.id, (d.p || (all.includes(mine) && (!cap() || free.includes(mine)) ? mine : free[0] || all[0])) + '|0');
  },
  addph: d => { upFor = d.id; $('#mfile').click(); }, photo: d => show('photo', d.id),
  resize: async d => { if (await save('update', 'matches/' + cur().id, { size: +d.a, sizeB: +d.b })) toast(`Maç ${vs(d.a, d.b)} oldu. Biri daha gelirse Maçı düzenle’den değiştir.`); },
  bgsel: d => { $('#t-bg').value = d.v; bgmark(); },
  slide: (d, b) => { const e = b.closest('.post').querySelector('.rail'); e.scrollTo({ left: (at(e) + +d.s) * e.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
  album: d => openAlbum(d.id),
  alset: d => { AL[d.k] = d.k === 'tall' ? !!d.v : d.v; document.querySelectorAll(`[data-act=alset][data-k=${d.k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v)); const e = $('#al-rail'), i = at(e); e.classList.toggle('tall', AL.tall); e.scrollLeft = i * e.clientWidth; drawAlbum(); },
  alsug: () => { const s = AL.slides[AL.i], l = H.SUG[s.k], n = AL.n[s.key] = (AL.n[s.key] ?? l.findIndex(x => x[1] === s.text)) + 1, [t, x] = l[n % l.length]; if (t) $('#al-t').value = t; $('#al-x').value = x; alEdit(true); },
  aladd: () => { AL.extra++; openAlbum(AL.m.id, AL.slides.length); },
  postsend: d => { show('post', d.id); drawShots(d.id, false); },
  shtall: d => { document.querySelectorAll('[data-act=shtall]').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === d.v)); drawShots(dstate.id, d.v === '1'); },
  shpick: d => { const s = shots[+d.i]; if (s) { s.on = !s.on; markShots(); } },
  shsend: async () => {
    const f = shots.filter(s => s?.on).map(s => new File([s.blob], s.name, { type: 'image/png' }));
    try { await navigator.share({ files: f }); } catch (e) { if (e?.name !== 'AbortError') toast('Paylaşım açılamadı. İndirip galeriden paylaşabilirsin.'); }
  },
  shsave: async (d, b) => {
    b.disabled = true; const l = shots.filter(s => s?.on);
    try { for (const s of l) if (SITE) { const a = document.createElement('a'); a.href = s.url; a.download = s.name; a.click(); await new Promise(r => setTimeout(r, 400)); } else await saver.save({ filename: s.name, data: s.blob }); toast(l.length > 1 ? `${l.length} kare indirildi.` : 'Kare indirildi.'); }
    catch (e) { if (e?.code !== 'declined') toast('İndirilemedi. Kareye basılı tutup kaydet.'); }
    b.disabled = false; markShots();
  },
  retalk: () => { const [p, n] = dstate.k.split('|'); const own = $('#t-own').value, bg = val('t-bg'); show('talk', dstate.id, p + '|' + (+n + 1)); $('#t-own').value = own; $('#t-bg').value = bg; bgmark(); },
  deltalk: async d => { if (await save('del', 'talks/' + d.id)) { close(); toast('Röportaj silindi.'); } },
  nophoto: () => { crop = null; $('#p-ph').value = ''; repaint(); },
  star: d => { flip = star !== d.id; star = d.id; render(); }, filt: d => { filt = d.k; star = null; render(); },
  step: d => { const l = roster(), i = l.findIndex(p => p.id === star); star = l[(Math.max(i, 0) + +d.s + l.length) % l.length].id; flip = true; render(); },
  alt: (d, b) => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); repaint(); },
  altall: () => { const on = !L.every(draft()); altBtns().forEach(b => b.dataset.k !== 'KL' && b.setAttribute('aria-pressed', on)); repaint(); },
  look: () => { $('#p-look').value = +val('p-look') + 1; repaint(); },
  logout: () => { close(); leave(); }, join: () => show('join'), create: async (d, b) => {
    b.disabled = true; legacy = null;
    try { if (await real.isOwner() && !(await real.get('meta/legacy'))) { const l = {}; for (const c of ['players', 'matches', 'rsvp', 'votes', 'talks', 'photos']) l[c] = await real.list(c); if (l.players.some(p => !p.gone)) legacy = l; } } catch {}
    b.disabled = false; show('create');
  },
  recent: async (d, b) => { b.disabled = true; await openTeam(async () => { const t = await real.get('teams/' + d.id); return t && { code: recents().find(x => x.tid === d.id)?.code, ...t }; }); b.disabled = false; },
  unlock: async d => { if (!cap()) return; let ok = true; try { await real.acct.reset(sess.tid, d.id, D.locks.find(l => l.id === d.id)); } catch (e) { ok = false; toast(saveErr(e)); } if (ok) { toast(`${nm(d.id)} yeni PIN belirleyebilir.`); setTimeout(() => dstate?.name === 'team' && show('team'), 60); } },
  backup: async (d, b) => {
    b.disabled = true; try { const [f, miss] = await backup(); await saver.save({ filename: 'takim-yedegi.json', data: f }); toast(miss ? `Yedek indi, ${miss} fotoğraf alınamadı.` : 'Yedek indi. Yeni sitede Yeni takım kur, Yedekten yükle de.'); }
    catch (e) { if (e?.code !== 'declined') toast('Yedek indirilemedi, tekrar dene.'); } b.disabled = false;
  },
  invite: () => show('share', '', 'invite'),
  names: d => show('names', d.id), awk: d => { awK = d.k; awP = ''; render(); }, awsend: d => show('share', '', `aw:${awK}:${d.p}`),
  poset: d => { if (d.k === 'tall') PO.tall = d.v === 'true'; else PO[d.k] = d.v; if (d.k === 'photo') PO.file = null; if (d.v === 'foto' && !PO.photo && !PO.file) PO.photo = photosOf(M(PO.m))[0]?.asset || ''; render(); },
  imgsend: async () => { if (!img) return toast('Görsel hazırlanıyor, bir saniye.'); const t = $('#w-txt')?.value; try { await navigator.share({ files: [fileOf()], ...(t ? { text: t } : {}) }); } catch (e) { if (e?.name !== 'AbortError') toast('Paylaşım açılamadı. Fotoğrafı indirip gruba ekle.'); } },
  imgsave: async () => {
    if (!img) return toast('Görsel hazırlanıyor, bir saniye.');
    if (SITE) { const a = document.createElement('a'); a.href = img.url; a.download = img.name; a.click(); return; }
    try { await saver.save({ filename: img.name, data: img.blob }); toast('Fotoğraf indirildi. WhatsApp grubunda ekleyebilirsin.'); } catch (e) { if (e?.code !== 'declined') toast('İndirilemedi. Görsele basılı tutup kaydet.'); }
  },
  tkjoin: (d, b) => { const m = cur(); if (game(m, d.s) || sideOf(m)) return render(); b.disabled = true; return save('set', `games/${m.id}~${d.s}`, { match: m.id, side: d.s, player: me().id, picks: '', at: Date.now() }); },
  tkpick: (d, b) => { const m = cur(), s = sideOf(m), g = s && game(m, s); if (!g || g.picks.length !== rps(m).n) return render(); b.parentElement.querySelectorAll('button').forEach(x => (x.disabled = true)); return save('update', 'games/' + g.id, { picks: g.picks + d.k }); },
  tkone: () => show('tkm', cur().id, '||a'),
  tkgo: d => { const [a, b] = dstate.k.split('|'); show('tkm', dstate.id, `${a}|${b}|${d.k}`); },
  tkhand: async d => {
    const m = M(dstate.id); let [x, y, scr] = dstate.k.split('|'); if (scr === 'a') return show('tkm', m.id, `${x + d.k}|${y}|ver`);
    y += d.k; if (!L.rps(x, y).win) return show('tkm', m.id, `${x}|${y}|son`);
    dlg.querySelectorAll('button').forEach(q => (q.disabled = true));
    if (rps(m).win) { close(); return toast('Bu sırada oyun başka telefonda bitti.'); }
    for (const [s, picks] of [['a', x], ['b', y]]) if (!await save('set', `games/${m.id}~${s}`, { match: m.id, side: s, player: null, picks, at: Date.now() })) return close();
    show('tkm', m.id, `${x}|${y}|son`);
  },
  // Rakip gelmediyse uygulama onun yerine oynar
  tkbot: async (d, b) => {
    const m = cur(), s = sideOf(m), o = s === 'a' ? 'b' : 'a', g = game(m, s); if (!g || game(m, o)) return render(); b.disabled = true;
    const n = Math.max(1, g.picks.length), r = crypto.getRandomValues(new Uint8Array(8)); let picks = ''; for (let i = 0; i < 8; i++) picks += 'tkm'[r[i] % 3];
    if (await save('set', `games/${m.id}~${o}`, { match: m.id, side: o, player: null, bot: true, picks, at: Date.now() })) toast(`${o === 'a' ? m.na : m.nb} adına uygulama oynuyor.`);
  },
  tkreset: async () => { const m = cur(); for (const s of ['a', 'b']) if (game(m, s) && !await save('del', `games/${m.id}~${s}`)) return; },
  pick: d => { curId = d.id; sel = null; render(); },
  rsvp: async d => { if (await setRsvp(me().id, d.s)) toast(d.s === 'yes' ? F.pick(['Yazıldın. Dönüş yok.', 'Tamamdır, kramponu hazırla.', 'Muhabirler seni bekliyor.'], Date.now()) : 'Cevabın kaydedildi.'); },
  setst: d => { close(); setRsvp(d.id, d.s); },
  sort: d => { sortBy = d.k; render(); }, openres: d => { open = d.id; render(); },
  auto: () => {
    const m = cur(), a = att(m), few = a.main.length < 2, src = few ? [...a.main, ...a.maybe, ...a.none].slice(0, a.cap) : a.main;
    if (src.length < 2) return toast('Kadro kurmak için en az iki oyuncu gerekli.');
    const on = L.line(m), k = L.key(...['a', 'b'].map(s => on.filter(o => L.team(o) === s))), [x, y] = L.split(src, PW, k, L.forA(m, src.length)); sel = null;
    setLine(m, whole(m, { ...L.place(x, 'a'), ...L.place(y, 'b') }));
    const nk = [[x, m.na], [y, m.nb]].filter(([t]) => !L.roles(t).some(o => o.g === 'KL')).map(t => t[1]);
    toast(nk.length ? `Kadro mevkilere göre kuruldu. ${nk.length > 1 ? 'İki takımda da' : nk[0] + ' tarafında'} kaleci yok, kaleye geçecek kişiyi sen sürükle.` : few ? 'Henüz yeterli gelen yok, cevap vermeyenler de katıldı.' : x.length !== y.length ? `${vs(x.length, y.length)} kuruldu. Eksik takımın ortalaması biraz yüksek tutuldu.` : 'Kadro kuruldu. İtirazı olan kartı sürüklesin.');
  },
  undo: () => { const m = cur(), i = undo.findLastIndex(u => u.m === m.id); if (i < 0) return; const [u] = undo.splice(i, 1); sel = null; setLine(m, whole(m, u.line), false).then(render); },
  clear: () => { sel = null; setLine(cur(), whole(cur(), {})); },
  cross: () => { const m = cur(), id = sel, p = m.line[id]; sel = null; setLine(m, { [id]: L.free(m, P(id), L.team(p) === 'a' ? 'b' : 'a') }); },
  off: () => { const id = sel; sel = null; setLine(cur(), { [id]: null }); },
  put: d => { const m = cur(), id = sel; sel = null; setLine(m, { [id]: L.free(m, P(id), d.s) }); },
  swapin: d => { const m = cur(); setLine(m, { [d.id]: null, [d.in]: xy(m.line[d.id]) }); },
  copy: async () => { try { await navigator.clipboard.writeText($('#w-txt').value); toast('Mesaj kopyalandı, gruba yapıştır.'); } catch { $('#w-txt').select(); toast('Kopyalanamadı. Metin seçili, elle kopyala.'); } },
  wago: d => { if (d.k === 'remind') save('update', 'matches/' + d.id, { reminded: iso(new Date()).slice(0, 10) }); },
  demo: () => { demo = true; attach(memoryStore(sampleData())); }, undemo: () => { demo = false; boot(); }, newpin: () => show('newpin'),
};
document.addEventListener('click', e => {
  if (quiet) { quiet = false; return; }
  const c = e.target.closest('[data-chip]'); if (c) return chipTap(c.dataset.chip);
  const b = e.target.closest('[data-act]'); if (b) { if (b.tagName !== 'A') e.preventDefault(); return A[b.dataset.act](b.dataset, b); }
  const p = e.target.closest('#pitch'); if (p && sel) { const id = sel; sel = null; setLine(cur(), { [id]: spot(e, p.getBoundingClientRect()) }); }
});

/* bağlantı */
let timer;
function attach(s) {
  subs.forEach(u => u?.()); subs = []; got = new Set(); store = s; failed = false; undo = []; sel = null; curId = null; clearTimeout(timer);
  const fresh = (freshC = new Set()); let q = 0; D.team = null;
  timer = setTimeout(() => { failed = true; if (got.size < COLLS.length + 1) view.innerHTML = '<p class="wrap wait">Verilere şu an ulaşılamıyor. Bağlantı gelince sayfa kendiliğinden açılır.</p>'; else render(); }, 10000);
  const bad = () => { clearTimeout(timer); failed = true; if (got.size < COLLS.length + 1) view.innerHTML = '<p class="wrap wait">Verilere erişilemedi. Sayfayı yeniden aç.</p>'; else render(); };
  const on = (c, rows, cached) => {
    if (store !== s) return; D[c] = c === 'matches' ? rows.map(norm) : c === 'locks' ? rows.filter(reg) : rows;
    if (!cached || (c === 'team' ? rows : rows.length)) got.add(c);
    if (!cached) { fresh.add(c); if (fresh.size === COLLS.length + 1) { clearTimeout(timer); failed = false; } }
    if (!q) q = setTimeout(() => { q = 0; if (store === s) render(); }, 0);
  };
  subs.push(s.watchTeam((x, cached) => on('team', x, cached), bad)); COLLS.forEach(c => subs.push(s.watch(c, (rows, cached) => on(c, rows, cached), bad)));
}
/* takım kapısı */
function gate() {
  subs.forEach(u => u?.()); subs = []; clearTimeout(timer); store = null; D.team = null; gateT = null;
  $('#note').textContent = ''; $('#nav').innerHTML = ''; $('#brand').innerHTML = '<img class="crest" src="logo.png" alt=""><span>Halı Saha</span>'; $('#me').hidden = true; const l = recents();
  view.innerHTML = `<div class="front gate"><div class="wrap duo"><div class="lead"><h1>Takımını kur, kodu gruba at</h1><p class="when">Her takım kendi oyuncularını, maçlarını ve gazetesini görür.</p>
    ${l.length ? `<div class="recs">${l.map(x => `<button class="btn" data-act="recent" data-id="${esc(x.tid)}">${crest(x)}<span>${esc(x.name)}</span></button>`).join('')}</div>` : ''}
    <div class="row"><button class="btn hot big" data-act="join">Takım koduyla gir</button><button class="btn big" data-act="create">Yeni takım kur</button></div><div><button class="btn" data-act="demo">Önce örnekle gez</button></div></div>
    <img class="gatelogo" src="logo.png" alt="Smyrna Fem FC logosu"></div></div>`;
  restore();
}
const rotate = async () => { try { const c = await real.newCode(sess.tid, D.team.code); toast(`Yeni takım kodu: ${c}`); return true; } catch (e) { toast(e?.code === 'permission-denied' ? 'Kod değiştirilemedi. Firebase’deki güvenlik kurallarının güncellenmesi gerekiyor.' : saveErr(e)); return false; } };
/* yedek: Claude sayfasındaki takımı bağımsız siteye taşır */
const KEEP = ['players', 'matches', 'rsvp', 'votes', 'talks', 'photos', 'games'];
const b64 = b => new Promise((y, n) => { const f = new FileReader(); f.onload = () => y(f.result); f.onerror = n; f.readAsDataURL(b); });
const unb64 = u => { const [h, d] = u.split(','), t = /^data:(image\/(?:png|jpeg|webp));base64$/.exec(h)?.[1]; if (!t) throw new Error('görsel'); return new Blob([Uint8Array.from(atob(d), c => c.charCodeAt(0))], { type: t }); };
async function backup() {
  const o = { tur: 'halisaha-yedek', v: 1, team: { name: D.team.name, kind: D.team.kind || 'karma', logo: D.team.logo || null }, blobs: {} }; let miss = 0;
  KEEP.forEach(c => (o[c] = D[c]));
  for (const id of new Set([D.team.logo, ...D.players.map(p => p.photo), ...D.photos.map(p => p.asset)].filter(Boolean))) try { const x = await fetch(store.photoUrl(id)); if (!x.ok) throw 0; o.blobs[id] = await b64(await x.blob()); } catch { miss++; }
  return [new Blob([JSON.stringify(o)], { type: 'application/json' }), miss];
}
async function readBackup(f) {
  const o = JSON.parse(await f.text()); if (o.tur !== 'halisaha-yedek' || KEEP.some(c => !Array.isArray(o[c]))) throw new Error('yedek');
  if (o.team.logo && o.blobs[o.team.logo]) o.team.logoBlob = unb64(o.blobs[o.team.logo]); return o;
}
async function bringIn(at, pid) {
  const ids = {}, img = async id => { if (!id || !legacy.blobs) return id || null; if (!(id in ids)) ids[id] = legacy.blobs[id] ? await real.addPhoto(unb64(legacy.blobs[id])) : null; return ids[id]; };
  for (const c of KEEP) for (const { id, ...d } of legacy[c] || []) {
    if (!/^[\w~-]+$/.test(id) || (SITE && c === 'votes' && d.voter !== pid)) continue; // sitede herkes yalnız kendi oyunu yazabilir
    if (SITE && c === 'games') d.player = null;
    if (c === 'players') d.photo = await img(d.photo); if (c === 'photos' && !(d.asset = await img(d.asset))) continue; if (c === 'talks' && d.bg) d.bg = (await img(d.bg)) || '';
    await real.set(`${at}/${c}/${id}`, d);
  }
}
async function openTeam(find) {
  try {
    const team = await find(); if (!team) return toast('Bu kodla bir takım bulunamadı. Kodu kontrol et.');
    const [players, locks] = await Promise.all(['players', 'locks'].map(c => real.list(`teams/${team.id}/${c}`)));
    gateT = { team, players: players.filter(p => !p.gone).sort((a, b) => a.name.localeCompare(b.name, 'tr')), locks: locks.filter(reg) };
    const was = recents().find(x => x.tid === team.id)?.pid; show('login', team.id, gateT.players.some(p => p.id === was) ? was : '');
  } catch { toast('Takıma ulaşılamadı. Bağlantını kontrol edip tekrar dene.'); }
}
function enter(tid, pid, h, rem, team) {
  sess = { tid, pid, h }; const v = JSON.stringify(sess); if (rem) { ls.set(KEY, v); ss.set(''); } else { ls.set(KEY, ''); ss.set(v); }
  ls.set('hs-teams', JSON.stringify([{ tid, name: team.name, logo: team.logo || null, pid, code: team.code || null }, ...recents().filter(x => x.tid !== tid)].slice(0, 5)));
  view.innerHTML = '<p class="wrap wait">Soyunma odası açılıyor…</p>'; attach(real.scope(tid));
}
function leave(why) { sess = null; real?.signOut?.(); ss.set(''); ls.set(KEY, ''); if (dlg.open) close(); gate(); if (why) toast(why); }
const reg = l => l.hash || l.uid;
const boot = () => (!real ? noDb() : sess && (!real.uid || real.uid() === sess.h) ? attach(real.scope(sess.tid)) : gate());
function noDb() { store = null; $('#me').hidden = true; $('#brand').textContent = 'Halı Saha'; $('#note').textContent = ''; $('#nav').innerHTML = ''; view.innerHTML = '<div class="front"><div class="wrap"><h1>' + (SITE ? 'Sunucuya bağlanılamadı' : 'Takımını görmek için Claude’a giriş yap') + '</h1><p class="when" style="max-width:40ch">' + (SITE ? 'İnternetini kontrol edip sayfayı yenile.' : 'Kadro ve maç bilgileri yalnızca giriş yapanlara açılır.') + ' Beklerken uygulamayı örnek verilerle gezebilirsin.</p><div class="row"><button class="btn hot big" data-act="demo">Örnekle gez</button></div></div></div>'; }

/* yeni sürüm gelirse açık formu koru */
let saved = null;
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ curId, sortBy, demo, dlg: dstate && { ...dstate, v: [...dlg.querySelectorAll('input,select,textarea')].filter(i => i.id && i.type !== 'file' && i.type !== 'password').map(i => [i.id, i.type === 'checkbox' ? i.checked : i.value]) } }));
function restore() { const s = saved; if (!s) return; saved = null; try { show(s.name, s.id, s.k); s.v.forEach(([i, v]) => { const e = document.getElementById(i); if (e) { if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }); } catch { close(); } }
async function start(d = {}) {
  curId = d?.curId || null; sortBy = d?.sortBy || 'g'; saved = d?.dlg || null; if (d?.demo) A.demo();
  let t = setTimeout(() => { if (!store && !real) noDb(); }, 12000);
  Promise.resolve(window.claude?.use?.('downloads')).then(x => { saver = x || null; if (x) render(); }, () => {});
  real = await (SITE ? window.siteStore(() => render()) : claudeStore()).catch(() => null); clearTimeout(t);
  if (demo) return; boot();
  if (d?.curId) curId = d.curId;
}
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
