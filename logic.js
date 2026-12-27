// Saf hesaplar: ekran ve veritabanı bilmez.
const L = {
  POS: { KL: 'Kaleci', DF: 'Defans', OS: 'Orta saha', FV: 'Forvet' },
  ROW: { KL: 94, DF: 81, OS: 68, FV: 56 }, // A takımının (alt yarı) dizilişi; B aynadaki hali
  // Altı özellik; kalecinin özellikleri farklıdır
  ATT: { KL: ['Atlayış', 'Elle kontrol', 'Degaj', 'Refleks', 'Hız', 'Yer tutma'], _: ['Hız', 'Şut', 'Pas', 'Çalım', 'Defans', 'Fizik'] },
  ABB: { KL: ['ATL', 'ELL', 'DEG', 'REF', 'HIZ', 'YER'], _: ['HIZ', 'ŞUT', 'PAS', 'ÇAL', 'DEF', 'FİZ'] },
  WGT: { KL: [.2, .2, .08, .25, .05, .22], DF: [.12, .03, .12, .08, .42, .23], OS: [.12, .14, .3, .24, .1, .1], FV: [.2, .38, .1, .22, .02, .08] },
  TYP: { KL: [0, 0, -6, 3, -12, 2], DF: [-2, -14, -4, -7, 5, 4], OS: [0, -4, 4, 3, -8, -3], FV: [4, 4, -6, 3, -28, -2] },
  overall: (at, pos) => Math.round(at.reduce((s, v, i) => s + v * L.WGT[pos][i], 0)),
  // Özellikleri, genel güç hedefe ulaşana kadar birlikte kaydırır
  fit(at, pos, target) {
    at = [...at];
    for (let k = 0; k < 40 && L.overall(at, pos) !== target; k++) { const d = target - L.overall(at, pos); at = at.map(v => Math.max(20, Math.min(99, v + d))); }
    return at;
  },
  attrs(p) {
    if (Array.isArray(p.at) && p.at.length === 6) return p.at.map(v => Math.max(1, Math.min(99, +v || 50)));
    const c = [...String(p.id)].reduce((a, x) => (a * 31 + x.charCodeAt(0)) % 9973, 7);
    return L.fit(L.TYP[p.pos].map((o, i) => Math.max(20, Math.min(99, p.power + o + ((c >> i) % 9) - 4))), p.pos, p.power);
  },
  sizes: m => [m.size, m.sizeB || m.size], // takım kişi sayıları farklı olabilir (7’ye 6)
  cap: m => m.size + (m.sizeB || m.size),
  // Gelen kişi sayısına göre kırmızı takıma düşen kişi
  forA(m, n) { const [a, b] = L.sizes(m); return n >= a + b ? a : Math.max(1, Math.min(a, n - 1, Math.max(n - b, Math.round(n * a / (a + b))))); },
  team: p => (p.y >= 50 ? 'a' : 'b'),
  line: m => Object.entries(m.line || {}).filter(([, v]) => v).map(([id, v]) => ({ id, x: v.x, y: v.y })),

  // Geliş sırasına göre: kapasite kadar asil, sonrası yedek
  attendance(m, rsvp, players) {
    const mine = rsvp.filter(r => r.match === m.id), by = {};
    mine.forEach(r => (by[r.player] = r));
    const active = players.filter(p => !p.gone), pick = s => active.filter(p => by[p.id]?.s === s);
    const yes = pick('yes').sort((a, b) => by[a.id].at - by[b.id].at), cap = L.cap(m);
    return { by, cap, main: yes.slice(0, cap), reserve: yes.slice(cap), maybe: pick('maybe'), no: pick('no'), none: active.filter(p => !by[p.id]) };
  },

  // Maç puanı, o maçın ortalamasından ne kadar sapmışsa güç o yönde oynar (son 10 maç, en çok ±15)
  powers(players, matches, votes) {
    const done = matches.filter(m => m.status === 'done').sort((a, b) => (a.date < b.date ? 1 : -1)), log = {};
    for (const m of done) {
      const got = {};
      votes.filter(v => v.match === m.id).forEach(v => Object.entries(v.ratings || {}).forEach(([p, n]) => n && (got[p] ||= []).push(n)));
      const avg = Object.entries(got).filter(([, a]) => a.length >= 2).map(([p, a]) => [p, a.reduce((x, y) => x + y) / a.length]);
      if (avg.length < 2) continue;
      const mean = avg.reduce((s, [, n]) => s + n, 0) / avg.length;
      avg.forEach(([p, n]) => (log[p] ||= []).push(n - mean));
    }
    return Object.fromEntries(players.map(p => {
      const d = (log[p.id] || []).slice(0, 10).reduce((a, b) => a + b, 0) * 1.5;
      return [p.id, Math.round(Math.max(1, Math.min(99, p.power + Math.max(-15, Math.min(15, d)))))];
    }));
  },

  // Rastgele başlangıç + takas araması; yakın kalitedeki çözümlerden birini döndürür
  split(list, pw, avoid, half = Math.ceil(list.length / 2)) {
    const n = list.length, nb = n - half;
    const cost = set => {
      let s = [0, 0], c = { KL: [0, 0], DF: [0, 0], OS: [0, 0], FV: [0, 0] };
      list.forEach((p, i) => { const t = set[i]; s[t] += pw[p.id]; c[p.pos][t]++; });
      // eksik taraf, kişi başı 3 puan daha yüksek ortalamayla dengelenir
      const d = Math.abs(s[0] / half - s[1] / nb + 3 * (half - nb)) * Math.min(half, nb);
      return d + Object.entries(c).reduce((t, [k, [a, b]]) => t + Math.max(0, Math.abs(a - b) - ((a + b) % 2)) * (k === 'KL' ? 40 : 7), 0);
    };
    const found = new Map();
    for (let r = 0; r < 80; r++) {
      const set = list.map((_, i) => (i < half ? 0 : 1));
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [set[i], set[j]] = [set[j], set[i]]; }
      let best = cost(set), go = true;
      while (go) {
        go = false;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (set[i] !== set[j]) {
          [set[i], set[j]] = [set[j], set[i]];
          const c = cost(set);
          if (c < best - 1e-9) { best = c; go = true; } else [set[i], set[j]] = [set[j], set[i]];
        }
      }
      found.set(L.key(list.filter((_, i) => !set[i]), list.filter((_, i) => set[i])), { set: [...set], c: best });
    }
    const all = [...found].sort((x, y) => x[1].c - y[1].c), lim = all[0][1].c + 4;
    const ok = all.filter(([k, v]) => v.c <= lim && k !== avoid), use = ok.length ? ok : all.slice(0, 1);
    const { set } = use[Math.floor(Math.random() * use.length)][1];
    return [list.filter((_, i) => !set[i]), list.filter((_, i) => set[i])];
  },
  key: (a, b) => [a, b].map(t => t.map(p => p.id).sort().join()).sort().join('|'),

  // Takımı mevkilere göre sahaya yerleştirir
  place(team, side, pw) {
    const rows = { KL: [], DF: [], OS: [], FV: [] };
    team.forEach(p => rows[p.pos].push(p));
    if (!rows.KL.length && team.length > 1) { // kaleci yoksa en düşük güçlü oyuncu geçer
      const p = [...team].sort((x, y) => pw[x.id] - pw[y.id])[0];
      rows[p.pos].splice(rows[p.pos].indexOf(p), 1); rows.KL.push(p);
    }
    while (rows.KL.length > 1) rows.DF.push(rows.KL.pop());
    const o = ['DF', 'OS', 'FV'];
    for (let k = 0; k < 12; k++) {
      const big = o.find(r => rows[r].length > (r === 'FV' ? 3 : 4)); if (!big) break;
      rows[o.filter(r => r !== big).sort((x, y) => rows[x].length - rows[y].length)[0]].push(rows[big].pop());
    }
    const out = {};
    Object.entries(rows).forEach(([r, ps]) => ps.forEach((p, i) => {
      const y = L.ROW[r]; out[p.id] = { x: Math.round((i + 1) * 100 / (ps.length + 1)), y: side === 'a' ? y : 100 - y };
    }));
    return out;
  },
  // Bir takımda, oyuncunun mevkisine yakın boş nokta
  free(m, p, side) {
    const on = L.line(m); let best, bs = -1e9;
    Object.entries(L.ROW).forEach(([r, y]) => [50, 25, 75, 12, 88].forEach(x => {
      if (r === 'KL' && x !== 50) return;
      const Y = side === 'a' ? y : 100 - y, near = Math.min(99, ...on.map(o => Math.hypot(o.x - x, (o.y - Y) * 1.8)));
      const s = Math.min(near, 22) * 3 - (r === p.pos ? 0 : 12) - (r === 'KL' && p.pos !== 'KL' ? 20 : 0);
      if (s > bs) { bs = s; best = { x, y: Y }; }
    }));
    return best;
  },

  tally(match, votes, field) {
    const c = {}; votes.filter(v => v.match === match.id && v[field]).forEach(v => (c[v[field]] = (c[v[field]] || 0) + 1));
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  },
  winners: t => t.filter(x => x[1] === t[0][1]).map(x => x[0]),

  // Taş kâğıt makas: ilk berabere bitmeyen el kazananı belirler
  rps(a, b) {
    let n = 0; for (; n < Math.min(a.length, b.length); n++) if (a[n] !== b[n]) return { n, win: { t: 'm', k: 't', m: 'k' }[a[n]] === b[n] ? 'a' : 'b', a: a[n], b: b[n] };
    return { n, win: null, tie: n ? a[n - 1] : null };
  },

  // Ödül dönemleri: hafta (pazartesi başlar), ay, yıl
  period(date, k) {
    if (k === 'yil') return date.slice(0, 4); if (k === 'ay') return date.slice(0, 7);
    const d = new Date(date.slice(0, 10) + 'T00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10);
  },
  // Galibiyet 3, beraberlik 1, gol 2, asist 1, haftanın oyuncusu 5, maç puanı ortalamasının yarısı
  award(players, matches, votes, k, key) {
    const ms = matches.filter(m => m.status === 'done' && L.period(m.date, k) === key), S = {};
    ms.forEach(m => L.stats(players, [m], votes).list.forEach(s => {
      const t = (S[s.id] ||= { id: s.id, pts: 0, m: 0, g: 0, as: 0, w: 0, mvp: 0, v: 0 }); t.pts += s.w * 3 + s.d + s.g * 2 + s.as + s.mvp * 5 + s.rate / 2;
      for (const f of ['m', 'g', 'as', 'w', 'mvp']) t[f] += s[f];
      t.v += votes.filter(v => v.match === m.id && v.mvp === s.id).length;
    }));
    const l = Object.values(S).map(s => ({ ...s, pts: Math.round(s.pts * 10) / 10 })).filter(s => s.pts > 0 || s.v), by = k === 'hafta' && l.some(s => s.v) ? 'v' : 'pts';
    l.sort((a, b) => b[by] - a[by] || b.pts - a.pts);
    return { list: l.filter(s => s[by] > 0), by, n: ms.length, win: l.filter(s => s[by] === l[0][by]) };
  },

  stats(players, matches, votes) {
    const S = {}, duo = {};
    players.forEach(p => (S[p.id] = { id: p.id, m: 0, w: 0, d: 0, g: 0, as: 0, mvp: 0, flop: 0, r: [] }));
    matches.filter(m => m.status === 'done').forEach(m => {
      const on = L.line(m).filter(o => S[o.id]), win = m.sa === m.sb ? null : m.sa > m.sb ? 'a' : 'b';
      on.forEach(o => { const s = S[o.id]; s.m++; if (!win) s.d++; else if (L.team(o) === win) s.w++; });
      for (const [k, f] of [['goals', 'g'], ['assists', 'as']]) Object.entries(m[k] || {}).forEach(([p, n]) => S[p] && (S[p][f] += n || 0));
      for (const f of ['mvp', 'flop']) L.winners(L.tally(m, votes, f)).forEach(p => S[p] && S[p][f]++);
      votes.filter(v => v.match === m.id).forEach(v => Object.entries(v.ratings || {}).forEach(([p, n]) => n && S[p] && S[p].r.push(n)));
      on.forEach((x, i) => on.slice(i + 1).forEach(y => {
        if (L.team(x) !== L.team(y)) return;
        const d = (duo[[x.id, y.id].sort().join('~')] ||= { m: 0, w: 0 }); d.m++; if (L.team(x) === win) d.w++;
      }));
    });
    const list = Object.values(S).map(s => ({ ...s, rate: s.r.length ? s.r.reduce((a, b) => a + b) / s.r.length : 0, wr: s.m ? s.w / s.m : 0 }));
    const pair = Object.entries(duo).filter(([, d]) => d.m >= 3 && d.w).sort((a, b) => b[1].w / b[1].m - a[1].w / a[1].m || b[1].w - a[1].w)[0];
    return { list, pair: pair && { ids: pair[0].split('~'), ...pair[1] } };
  },
};
if (typeof module !== 'undefined') module.exports = L;
