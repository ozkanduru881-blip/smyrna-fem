// Maç postu: birden çok karelik, yazıları değiştirilebilen kaydırmalı gönderi (canvas, 1080×1350 ya da 1080×1920).
const H = {
  STYLES: [['smyrna', 'Renkli'], ['gazete', 'Gazete'], ['polaroid', 'Polaroid'], ['foto', 'Fotoğraf önde']],
  INK: {
    smyrna: { ink: '#fff', sub: '#d6e4ff', kick: '#ffb066', line: '#ff8126' }, gazete: { ink: '#00123a', sub: '#33415f', kick: '#0b5fae', line: '#00123a' },
    polaroid: { ink: '#00123a', sub: '#00123a', kick: '#fff', line: '#00123a' }, foto: { ink: '#fff', sub: '#f1f5ff', kick: '#ffb066', line: '#ff8126' },
  },
  // Kare türüne göre hazır yazılar: [başlık, açıklama]
  SUG: {
    kapak: [['Maç bitti, tartışma başladı', 'Skor belli, bahaneler yolda.'], ['Bu maç çok konuşulur', 'Grupta susturma açma, kaçırırsın.'], ['Işıklar söndü, skor kaldı', 'Yarın merdiven inerken hatırlarız.'], ['Halı saha böyle gece gördü', 'Tekrarı haftaya, aynı ekip aynı heyecan.']],
    foto: [['Kadro tam, keyif tam', 'Maç biter, muhabbet bitmez.'], ['Sahada rakip, kenarda ekip', 'Formalar farklı, takım aynı.'], ['Üçüncü yarı başladı', 'En iyi oynadığımız bölüm burası.'], ['Skoru unut, bu kareye bak', 'Yıllar sonra bunu hatırlayacağız.'], ['Koşan da burada, yürüyen de', 'Herkesin emeği var, bazılarının az.'], ['İyi ki bu ekip', 'Top bahane, buluşmak şahane.']],
    gol: [['Golleri atanlar', ''], ['Tabelayı değiştirenler', 'Kaleciler bu kareyi geçebilir.'], ['Ağları havalandıranlar', 'Topu bulan vurdu, vuran yazıldı.']],
    mvp: [['', 'Oylar sayıldı, itiraz süresi doldu.'], ['', 'Bu hafta çayları kendisi ısmarlıyor.'], ['', 'Takım seçti, bize alkışlamak düştü.']],
    yazi: [['Haftaya yine buradayız', 'Kramponunu kap gel, yerin hazır.'], ['Maçın özeti', 'Çok koştuk, az pas verdik, bol güldük.'], ['Teşekkürler ekip', 'Gelen, oynayan, kenarda bağıran herkese.'], ['Yorumlara yaz', 'Sence maçın kırılma anı neresiydi?']],
  },
  font: s => s + 'px ' + G.T, body: s => `600 ${s}px ${G.A}`,
  // Yazıyı en çok n satıra sığana kadar küçültür
  fit(c, t, w, size, n, font) { let s = size, l; do { c.font = font(s); l = X.wrap(c, t, w); } while (l.length > n && (s -= 2) > 26); return { s, l }; },
  lines(c, f, x, y, font, fill, lh, align = 'center') { c.font = font(f.s); c.fillStyle = fill; c.textAlign = align; f.l.forEach((t, i) => c.fillText(t, x, y + f.s * lh * (i + .5))); },
  // Küçültüp büyüterek bulanıklaştırır (Safari'de canvas filtresi yok)
  blur(c, im, W, HH) {
    let a = G.canvas(9, 12)[0]; X.cover(a.getContext('2d'), im, 0, 0, 9, 12, .5);
    for (const k of [2, 5, 14, 40]) { const b = G.canvas(9 * k, 12 * k)[0], q = b.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, b.width, b.height); a = b; }
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; X.cover(c, a, 0, 0, W, HH, .5);
  },
  // o: {slide, style, tall, crest, group, when, a, b, sa, sb, photo, back, rows}
  async draw(o) {
    await G.fonts(); const W = 1080, HH = o.tall ? 1920 : 1350, [v, c] = G.canvas(W, HH), up = G.up, T = H.INK[o.style], st = o.style, s = o.slide, kind = s.k, P = 64, w = W - P * 2;
    const [lg, im, back] = await Promise.all([G.first(o.crest, '#ff8126'), o.photo ? G.first(o.photo, '#ff8126') : null, st === 'foto' && o.back ? G.first(o.back) : null]);
    const full = st === 'foto' && kind !== 'mvp' && im && im.width / im.height < .92; // dik fotoğraf kareyi doldurur
    if (st === 'gazete') { c.fillStyle = '#fbfcfe'; c.fillRect(0, 0, W, HH); }
    else if (st === 'polaroid') {
      c.fillStyle = '#ff8126'; c.fillRect(0, 0, W, HH);
      [['#7a2fc0', .16], ['#0b6fc6', .3]].forEach(([k, q]) => { c.fillStyle = k; c.beginPath(); c.moveTo(0, HH * (1 - q)); c.lineTo(W, HH * (1 - q - .2)); c.lineTo(W, HH * (1 - q - .06)); c.lineTo(0, HH * (1 - q + .14)); c.fill(); });
    } else if (st === 'foto' && (back || im)) { full ? X.cover(c, im, 0, 0, W, HH, .3) : H.blur(c, back || im, W, HH); c.fillStyle = full ? '#00123a2e' : '#00123a9e'; c.fillRect(0, 0, W, HH); }
    else { G.bg(c, W, HH); c.fillStyle = '#ff8126'; c.fillRect(0, HH - 14, W, 14); }

    let top = o.tall ? 230 : 48; const end = o.tall ? HH - 270 : HH - 58, tc = st === 'polaroid' ? '#00123a' : T.ink;
    if (st === 'gazete') {
      G.text(c, up(o.group) + ' GAZETESİ', W / 2, top + 48, w - 260, 84, T.ink); G.logo(c, lg, P + 52, top + 48, 104);
      c.fillStyle = T.ink; c.fillRect(P, top + 112, w, 7); c.fillRect(P, top + 166, w, 2); G.text(c, o.when, W / 2, top + 143, w, 28, T.sub, 'center', H.body); top += 196;
    } else {
      if (full) { const g = c.createLinearGradient(0, 0, 0, top + 220); g.addColorStop(0, '#00123ad0'); g.addColorStop(1, '#00123a00'); c.fillStyle = g; c.fillRect(0, 0, W, top + 220); }
      G.logo(c, lg, P + 54, top + 54, 108); G.text(c, up(o.group), P + 130, top + 34, 780, 46, tc, 'left'); G.text(c, o.when, P + 130, top + 80, 780, 29, tc, 'left', H.body); top += 138;
    }

    // Yazı blokları ölçülür, kalan yer fotoğrafın olur
    const bl = [], add = (h, d, gap = 24) => bl.push({ h, d, gap }), talk = kind === 'yazi', noPic = !im;
    const pic = im && !full ? { pic: 1, gap: 30 } : null, title = s.title.trim() && H.fit(c, up(s.title.trim()), w, kind === 'kapak' ? (noPic ? 170 : 116) : talk ? 150 : kind === 'mvp' ? 130 : 92, kind === 'kapak' || talk ? 4 : 2, H.font);
    const text = s.text.trim() && H.fit(c, s.text.trim(), w - (st === 'gazete' ? 0 : 30), talk ? 56 : 40, talk ? 11 : 6, H.body), box = st === 'polaroid';
    const tTitle = title && (() => add(title.l.length * title.s * 1.17, y => H.lines(c, title, W / 2, y, H.font, T.ink, 1.17)));
    const tText = text && (() => add(text.l.length * text.s * 1.32, y => H.lines(c, text, W / 2, y, H.body, T.sub, 1.32), 18));
    const chip = (x, y, t) => { c.fillStyle = t.bg; c.fillRect(x, y, 330, 92); G.text(c, up(t.name), x + 165, y + 48, 300, 50, t.ink); };
    const score = () => add(108, y => { chip(P, y + 8, o.a); chip(W - P - 330, y + 8, o.b); G.text(c, `${+o.sa}–${+o.sb}`, W / 2, y + 56, 270, 116, T.ink); }, 30);
    if (kind === 'kapak') { if (st === 'gazete') { tTitle && tTitle(); pic && bl.push(pic); score(); tText && tText(); } else { pic && bl.push(pic); tTitle && tTitle(); score(); tText && tText(); } }
    else if (kind === 'gol') {
      tTitle && tTitle(); const n = o.rows.length, h = Math.min(150, (n > 6 ? 760 : 700) / n);
      add(n * h, y => o.rows.forEach(([a, b], i) => { const cy = y + h * (i + .5); c.fillStyle = T.line; c.fillRect(P, y + h * (i + 1) - 3, w, 3); G.text(c, up(a), P + 6, cy, 700, h * .62, T.ink, 'left'); G.text(c, b, W - P - 6, cy, 230, Math.min(44, h * .45), T.sub, 'right', z => `800 ${z}px ${G.A}`); }), 30); tText && tText();
    } else { if (kind === 'mvp') add(56, y => { c.font = H.font(44); const q = c.measureText(up('Haftanın oyuncusu')).width + 48; c.fillStyle = '#0b6fc6'; c.fillRect(W / 2 - q / 2, y, q, 62); G.text(c, up('Haftanın oyuncusu'), W / 2, y + 32, 800, 44, '#fff'); }, 34); pic && bl.push(pic); tTitle && tTitle(); tText && tText(); }

    bl.forEach((b, i) => { if (bl[i - 1]?.pic) b.gap = 50; }); // büyük İ ve Ü noktaları fotoğrafa değmesin
    const sum = l => l.reduce((a, b, i) => a + (b.pic ? 0 : b.h) + (i ? b.gap : 0), 0), pad = box ? 40 : 0;
    if (pic) { // geniş fotoğraf yanlardan hiç kesilmez, çok dik olan üstten alttan biraz kesilir
      const pw = kind === 'mvp' ? 560 : st === 'gazete' ? w : box ? w - 60 : W, mh = Math.max(300, end - top - sum(bl) - pad * 2 - (box ? 50 : 0)), r = im.width / im.height; let q = pw, h = q / r; if (h > mh) { h = mh; q = Math.min(pw, h * r / .8); }
      pic.h = h + (box ? 90 : 0); pic.d = y => {
        if (!box) { if (kind === 'mvp') { c.fillStyle = '#ff8126'; c.fillRect(W / 2 - q / 2 - 10, y - 10, q + 20, h + 20); c.fillStyle = '#d6e4ff'; c.fillRect(W / 2 - q / 2, y, q, h); } return X.cover(c, im, W / 2 - q / 2, y, q, h, .25); }
        c.save(); c.translate(W / 2, y + (h + 90) / 2); c.rotate(-.035); c.shadowColor = '#00123a80'; c.shadowBlur = 34; c.shadowOffsetY = 14; c.fillStyle = '#fff'; c.fillRect(-q / 2 - 24, -h / 2 - 34, q + 48, h + 92); c.shadowColor = '#0000'; if (kind === 'mvp') { c.fillStyle = '#d6e4ff'; c.fillRect(-q / 2, -h / 2 - 10, q, h); } X.cover(c, im, -q / 2, -h / 2 - 10, q, h, .25);
        c.fillStyle = '#ffe3a8d0'; c.rotate(.06); c.fillRect(-95, -h / 2 - 62, 190, 50); c.restore();
      };
    }
    let all = sum(bl) + (pic ? pic.h : 0), y = full ? end - all : top + Math.max(0, (end - top - all) / 2);
    if (full) { const g = c.createLinearGradient(0, y - 200, 0, y + 60); g.addColorStop(0, '#00123a00'); g.addColorStop(1, '#00123ae0'); c.fillStyle = g; c.fillRect(0, y - 200, W, HH - y + 200); }
    if (box) { // renkli zeminde yazılar beyaz kâğıtta durur
      const k = bl.findIndex(b => b.pic), from = k + 1, h = sum(bl.slice(from)); let y0 = y; for (let i = 0; i < from; i++) y0 += bl[i].h + (i ? bl[i].gap : 0); if (k >= 0) y0 += 40;
      const rest = bl.slice(from); if (rest.length) { const py = Math.max(top, y0 - 46); c.fillStyle = '#fff'; c.fillRect(P - 26, py, w + 52, Math.min(h + 86, HH - py - 20)); rest[0].gap = k >= 0 ? 50 : 0; }
    }
    bl.forEach((b, i) => { if (i) y += b.gap; b.d(y); y += b.h; });
    return G.out(v);
  },
};
