// Veri katmanı. Uygulama yalnızca şu dört işlemi kullanır: watch, set, update, del.
// Bağımsız siteye geçerken aynı arayüzle bir Firebase sürümü yazmak yeterli.
const COLLS = ['players', 'matches', 'rsvp', 'votes', 'talks', 'photos', 'locks', 'games'];

async function claudeStore() {
  const db = await window.claude?.use?.('db');
  if (!db) return null;
  const chain = {}; // aynı belgeye aynı anda tek yazma
  const q = (path, fn) => {
    const run = (chain[path] || Promise.resolve()).catch(() => {}).then(fn).catch(async e => {
      if (e?.code !== 'unavailable') throw e;
      await new Promise(r => setTimeout(r, 400 + Math.random() * 600)); return fn();
    });
    return (chain[path] = run);
  };
  const files = await window.claude.use('assets').catch(() => null); // yalnızca düzenleme yetkisi olanlarda gelir
  const rows = s => s.docs.map(d => ({ ...d.data(), id: d.id }));
  const base = {
    photoUrl: id => (/^[\w-]{8,80}$/.test(id) ? '/_blob/' + id : ''),
    addPhoto: files && (b => files.upload(b, { type: b.type || 'image/jpeg' }).then(x => x.id)),
    dropPhoto: id => files?.delete(id).catch(() => {}),
    set: (p, d) => q(p, () => db.doc(p).set(d)),
    update: (p, d) => q(p, () => db.doc(p).update(d)),
    del: p => q(p, () => db.doc(p).delete()),
    list: c => db.collection(c).get().then(rows),
    get: p => db.doc(p).get().then(s => (s.exists ? { ...s.data(), id: s.id } : null)),
    findTeam: code => db.collection('teams').where('code', '==', code).get().then(s => rows(s)[0] || null),
    addTeam: (tid, d) => base.set('teams/' + tid, d),
    // Kayıt ve giriş: burada PIN özeti kilit belgesinde durur; bağımsız sitede yerini Firebase Auth alır
    acct: {
      async reg(tid, pid, pin) { const k = await T.lock(pin); await base.set(`teams/${tid}/locks/${pid}`, k); return k.hash; },
      check: async (tid, pid, k, pin) => ((await T.hash(pin, k.salt)) === k.hash ? k.hash : null),
      async change(tid, pid, k, old, pin) { return (await T.hash(old, k.salt)) === k.hash ? base.acct.reg(tid, pid, pin) : null; },
      reset: (tid, pid) => base.del(`teams/${tid}/locks/${pid}`),
    },
    isOwner: async () => (await (await window.claude.use('user'))?.isOwner()) ?? false,
  };
  // Her takımın verisi kendi yolunun altında durur: teams/<takım>/...
  base.scope = tid => {
    const at = 'teams/' + tid;
    return { ...base,
      watch: (c, next, err) => db.collection(at + '/' + c).onSnapshot(s => next(rows(s), s.metadata.fromCache), err),
      watchTeam: (next, err) => db.doc(at).onSnapshot(s => next(s.exists ? { ...s.data(), id: tid } : null, s.metadata.fromCache), err),
      setTeam: d => base.update(at, d),
      set: (p, d) => base.set(at + '/' + p, d), update: (p, d) => base.update(at + '/' + p, d), del: p => base.del(at + '/' + p),
    };
  };
  return base;
}

// Örnek mod: yalnızca bellekte, hiçbir şey kaydedilmez
function memoryStore(seed) {
  const D = structuredClone(seed), subs = {};
  const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge({ ...(a[k] || {}) }, b[k]) : b[k]; return a; };
  const emit = c => subs[c]?.(Object.entries(D[c] || {}).map(([id, d]) => ({ ...structuredClone(d), id })), false);
  const at = (p, f) => { const [c, id] = p.split('/'); f((D[c] ||= {}), id); emit(c); return Promise.resolve(); };
  const team = { id: 'ornek', name: 'Örnek Spor', code: 'ORNEK2', kind: 'erkek', captain: 'p5' }; let tn;
  return {
    watchTeam(next) { tn = next; next({ ...team }, false); return () => (tn = null); }, setTeam: async d => { Object.assign(team, d); tn?.({ ...team }, false); },
    photoUrl: id => (String(id).startsWith('blob:') ? id : ''), addPhoto: async b => URL.createObjectURL(b), dropPhoto() {},
    watch(c, next) { subs[c] = next; emit(c); return () => delete subs[c]; },
    set: (p, d) => at(p, (c, id) => (c[id] = structuredClone(d))),
    update: (p, d) => at(p, (c, id) => (c[id] = merge({ ...c[id] }, d))),
    del: p => at(p, (c, id) => delete c[id]),
  };
}

function sampleData() {
  const raw = 'Emre KL 74,Burak DF 78,Serkan DF 70,Oğuz DF 66,Murat DF 73,Kaan OS 84,Tolga OS 76,Yiğit OS 69,Barış OS 80,Cem OS 65,Deniz FV 86,Umut FV 77,Hakan FV 71,Selim KL 68,Volkan DF 62,İlker FV 64';
  const players = {}, matches = {}, rsvp = {}, votes = {}, day = n => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(21, 0, 0, 0); return iso(d); };
  raw.split(',').forEach((s, i) => { const [name, pos, power] = s.split(' '); players['p' + i] = { name, pos, power: +power, no: i + 1 }; });
  const list = Object.entries(players).map(([id, p]) => ({ ...p, id })), pw = Object.fromEntries(list.map(p => [p.id, p.power]));
  const base = { place: 'Yıldız Halı Saha', size: 7, na: 'Turuncu Takım', nb: 'Mavi Takım', ca: 'turuncu', cb: 'mavi' };
  [[-21, 6, 4, 'Son on dakikada iki gol yedik ama Kaan orta sahayı bırakmadı.'], [-14, 5, 5, 'Beraberlik golü son düdükle geldi. Rövanş şart.'], [-7, 8, 6, 'Deniz durdurulamadı. Maçın son çeyreğinde kimse geri koşmadı, zaten herkes forvetti.']].forEach(([n, sa, sb, note], k) => {
    const [a, b] = L.split(list.slice(0, 14), pw), id = 'm' + k, goals = {}, assists = {};
    const deal = (t, g) => { const f = t.filter(p => p.pos === 'FV' || p.pos === 'OS'); for (let i = 0; i < g; i++) { const s = f[i % f.length].id, h = f[(i + 1) % f.length].id; goals[s] = (goals[s] || 0) + 1; if (i % 3) assists[h] = (assists[h] || 0) + 1; } };
    deal(a, sa); deal(b, sb);
    matches[id] = { ...base, date: day(n), status: 'done', line: { ...L.place(a, 'a', pw), ...L.place(b, 'b', pw) }, sa, sb, goals, assists, summary: note };
    list.slice(0, 9).forEach((v, i) => { const ratings = {}; list.slice(0, 14).forEach((p, j) => { if (p.id !== v.id) ratings[p.id] = Math.max(3, Math.min(10, Math.round(p.power / 11 + ((i * 7 + j * 3 + k) % 4) - 1.5))); });
      votes[id + '~' + v.id] = { match: id, voter: v.id, mvp: ['p10', 'p5', 'p10', 'p0', 'p5'][(i + k) % 5] === v.id ? 'p8' : ['p10', 'p5', 'p10', 'p0', 'p5'][(i + k) % 5], flop: ['p9', 'p3', 'p9', 'p12'][i % 4] === v.id ? 'p7' : ['p9', 'p3', 'p9', 'p12'][i % 4], ratings }; });
  });
  matches.m9 = { ...base, date: day(2), status: 'open' };
  list.slice(0, 15).forEach((p, i) => { if (i !== 7) rsvp['m9~' + p.id] = { match: 'm9', player: p.id, s: i === 11 ? 'no' : i === 12 ? 'maybe' : 'yes', at: i }; });
  return { players, matches, rsvp, votes, locks: {}, talks: {
    'm2~p10': { match: 'm2', player: 'p10', at: 1, qa: [{ q: 'Galibiyetin sırrı neydi?', a: 'Maç öncesi hiçbir şey konuşmadık. Taktik buydu.' }, { q: 'Kondisyonun nasıl?', a: 'İlk beş dakika Avrupa seviyesindeyim. Sonrasını sormayın.' }] } } };
}
function iso(d) { const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; }
