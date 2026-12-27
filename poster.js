// Paylaşım görselleri: saha üstünde kadro ve maç günü / sonuç postu.
const G = {
  T: '"Anton",Impact,sans-serif', A: '"Archivo",sans-serif',
  fonts: () => Promise.all(['60px Anton', '800 60px Archivo', '600 40px Archivo'].map(f => document.fonts.load(f, 'AİŞĞÇ'))).catch(() => {}),
  up: s => String(s ?? '').toLocaleUpperCase('tr'),
  canvas(w, h) { const v = document.createElement('canvas'); v.width = w; v.height = h; const c = v.getContext('2d'); c.textBaseline = 'middle'; return [v, c]; },
  out: v => new Promise((y, n) => v.toBlob(b => (b ? y(b) : n(new Error('png'))), 'image/png')),
  // Yazıyı kutuya sığana kadar küçültür
  text(c, t, x, y, w, size, fill, align = 'center', font = s => s + 'px ' + G.T) { let s = size; do c.font = font(s); while (c.measureText(t).width > w && --s > 12); c.fillStyle = fill; c.textAlign = align; c.fillText(t, x, y); return s; },
  async first(list, kit) { for (const s of list) try { return await X.image(s, kit); } catch {} return null; },
  logo(c, im, x, y, s) { if (!im) return; const k = Math.min(s / im.width, s / im.height); c.drawImage(im, x - im.width * k / 2, y - im.height * k / 2, im.width * k, im.height * k); },
  // Logodaki kanatlardan esinlenen zemin
  bg(c, W, H) {
    c.fillStyle = '#00286b'; c.fillRect(0, 0, W, H);
    for (const [x, y, r, k] of [[W, 0, W * .95, '#5a27a8'], [0, H, W, '#0b6fc6']]) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, k); g.addColorStop(1, k + '00'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  },
  wings(c, W, y, s) {
    const cs = ['#ff8126', '#7a2fc0', '#ff6a1a', '#4a3fd6', '#ff8126'];
    for (const d of [-1, 1]) cs.forEach((k, i) => {
      c.save(); c.translate(W / 2, y); c.scale(d * s, s); c.translate(290, i * 66 - 170); c.rotate(-.42 + i * .13); c.fillStyle = k; c.globalAlpha = .95;
      c.beginPath(); c.moveTo(0, 40); c.bezierCurveTo(70, 34, 160, 10, 235 - i * 22, -62 + i * 6); c.bezierCurveTo(215 - i * 20, 26, 120, 66, 0, 40); c.fill(); c.restore();
    });
  },
  face(c, im, x, y, r, ring, back) {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = back; c.fill(); c.clip(); X.cover(c, im, x - r, y - r, r * 2, r * 2, .1); c.restore();
    c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = r * .13; c.strokeStyle = ring; c.stroke();
  },
  async lineup(o) {
    await G.fonts(); const W = 1080, H = 1350, [v, c] = G.canvas(W, H), up = G.up, X0 = 40, Y0 = 250, PW = 1000, PH = 970;
    G.bg(c, W, H); const lg = await G.first(o.crest, '#ff8126'); G.logo(c, lg, 120, 98, 150);
    G.text(c, up(o.title), 215, 72, 820, 82, '#fff', 'left'); G.text(c, up(o.when), 215, 144, 820, 38, '#ff9a50', 'left');
    const bar = (y, n, bg, ink, cnt) => { c.fillStyle = bg; c.fillRect(X0, y, PW, 56); G.text(c, up(n), X0 + 24, y + 29, 720, 38, ink, 'left'); G.text(c, cnt, X0 + PW - 24, y + 29, 230, 30, ink, 'right', s => `800 ${s}px ${G.A}`); };
    const cnt = s => o.men.filter(m => m.t === s).length + ' oyuncu'; bar(Y0 - 56, o.b.name, o.b.bg, o.b.ink, cnt('b')); bar(Y0 + PH, o.a.name, o.a.bg, o.a.ink, cnt('a'));
    for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#1c7d42' : '#17703a'; c.fillRect(X0, Y0 + i * PH / 10, PW, PH / 10 + 1); }
    c.strokeStyle = '#ffffffb0'; c.lineWidth = 5; const mx = W / 2, my = Y0 + PH / 2;
    c.strokeRect(X0 + 14, Y0 + 14, PW - 28, PH - 28); c.beginPath(); c.moveTo(X0 + 14, my); c.lineTo(X0 + PW - 14, my); c.moveTo(mx + 110, my); c.arc(mx, my, 110, 0, 7); c.stroke();
    c.strokeRect(mx - 230, Y0 + 14, 460, 130); c.strokeRect(mx - 230, Y0 + PH - 144, 460, 130);
    const r = o.men.length > 16 ? 40 : 47, ims = await Promise.all(o.men.map(m => G.first(m.src, m.t === 'a' ? o.a.bg : o.b.bg)));
    for (const names of [false, true]) o.men.forEach((m, i) => { // önce yüzler, sonra isimler
      const t = m.t === 'a' ? o.a : o.b, x = Math.max(X0 + 95, Math.min(X0 + PW - 95, X0 + m.x / 100 * PW)), y = Math.max(Y0 + r + 8, Math.min(Y0 + PH - r - 42, Y0 + m.y / 100 * PH - 14));
      if (!names) return ims[i] && G.face(c, ims[i], x, y, r, t.bg, '#dff1ff');
      let s = 29; const n = up(m.name); do c.font = s + 'px ' + G.T; while (c.measureText(n).width > 164 && --s > 15);
      const w = c.measureText(n).width + 24; c.fillStyle = t.bg; c.fillRect(x - w / 2, y + r - 6, w, 40); c.lineWidth = 2; c.strokeStyle = '#00123a'; c.strokeRect(x - w / 2, y + r - 6, w, 40); c.fillStyle = t.ink; c.textAlign = 'center'; c.fillText(n, x, y + r + 15);
    });
    G.text(c, o.foot, W / 2, 1314, 1000, 32, '#fff', 'center', s => `800 ${s}px ${G.A}`);
    return G.out(v);
  },
  // o.style: logo | duello | foto,  o.tall: hikâye boyu
  async match(o) {
    await G.fonts(); const W = 1080, H = o.tall ? 1920 : 1350, [v, c] = G.canvas(W, H), up = G.up, dy = o.tall ? 150 : 0;
    G.bg(c, W, H); const lg = await G.first(o.crest, '#ff8126'), ph = o.style === 'foto' && o.photo ? await G.first([o.photo]) : null;
    const top = 70 + dy, mid = o.tall ? 640 : 365;
    if (ph) {
      X.cover(c, ph, 0, 0, W, H, .3); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#00123acc'); g.addColorStop(.25, '#00123a22'); g.addColorStop(.48, '#00123a55'); g.addColorStop(.72, '#00123ae6'); g.addColorStop(1, '#00123a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      G.logo(c, lg, W / 2, top + 95, 230);
    } else if (o.style === 'duello') {
      const h = o.tall ? 640 : 470, y = mid - h / 2 + 30, ims = await Promise.all(o.shirts.map((f, i) => G.first([f], i ? o.b.bg : o.a.bg)));
      ims.forEach((im, i) => {
        const x = i ? 550 : 60, t = i ? o.b : o.a, q = x + 235, cy = y + h / 2 - 36; c.fillStyle = '#fff'; c.fillRect(x, y, 470, h); c.globalAlpha = .4; c.fillStyle = t.bg; c.fillRect(x, y, 470, h); c.globalAlpha = 1;
        if (im) c.drawImage(im, q - 195, cy - 219, 390, 439); // forma, sırt numarasıyla
        c.font = '165px ' + G.T; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 15; c.strokeStyle = '#00123a'; c.strokeText(i ? '7' : '10', q, cy + 28); c.fillStyle = '#fff'; c.fillText(i ? '7' : '10', q, cy + 28);
        c.fillStyle = t.bg; c.fillRect(x, y + h - 12, 470, 12);
      });
      G.logo(c, lg, W / 2, y + h - 95, 190);
    } else { G.wings(c, W, mid + 20, o.tall ? 1.05 : .98); G.logo(c, lg, W / 2, mid, 540); }
    const b = H - (o.tall ? 330 : 90), hy = b - 450;
    G.text(c, up(o.head), W / 2, hy, 980, 190, '#fff');
    if (o.sub) G.text(c, o.sub, W / 2, hy + 130, 960, 40, '#ffb066', 'center', s => `800 ${s}px ${G.A}`);
    const ty = hy + 185, side = (x, t) => { c.fillStyle = t.bg; c.fillRect(x, ty, 400, 96); G.text(c, up(t.name), x + 200, ty + 50, 370, 52, t.ink); }; side(60, o.a); side(620, o.b);
    G.text(c, o.score || 'VS', W / 2, ty + 50, 150, o.score ? 84 : 74, '#fff');
    c.fillStyle = '#ff8126'; c.fillRect(60, ty + 128, 960, 6);
    const cells = [['TARİH', o.date], ['SAAT', o.hour], ['SAHA', o.place]].filter(x => x[1]), w = 960 / cells.length;
    cells.forEach(([k, t], i) => { const x = 60 + w * i + w / 2; G.text(c, k, x, ty + 168, w - 20, 26, '#a9c8f5', 'center', s => `800 ${s}px ${G.A}`); G.text(c, up(t), x, ty + 222, w - 24, 52, '#fff'); });
    G.text(c, up(o.group), W / 2, b + 34, 900, 36, '#ff9a50');
    return G.out(v);
  },
};
