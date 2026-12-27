// Instagram tarzı röportaj gönderisi: ekrandaki kareler (HTML) ve indirilen görsel (canvas, 1080×1350).
const X = {
  esc: s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'),
  // Uzun cevap küçülür; sayı, kare genişliğinin yüzdesi
  size: t => (t.length < 70 ? 9 : t.length < 130 ? 7.4 : t.length < 230 ? 5.8 : t.length < 380 ? 4.6 : 3.7),

  // d: {id, name, pos, team, group, na, nb, sa, sb, date, img (html), qa}
  html(d) {
    const e = X.esc, by = `<footer>${d.face}<span><b>${e(d.name)}</b>${e(d.pos)}</span></footer>`;
    return `<div class="rail" id="rail-${e(d.id)}" tabindex="0" role="group" aria-label="${e(d.name)} röportajı, kaydırılabilir kareler">
      <section class="sl cover" style="--tc:${d.col};--kit:${d.kit}">${d.img}<header>${d.crest}<b>${e(d.group)}</b><span>Maç sonu</span></header><div class="cap"><i>Mikrofon</i><h4>${e(d.name)}</h4><p>${e(d.na)} <b>${+d.sa}–${+d.sb}</b> ${e(d.nb)}</p><small>${e(d.date)}</small></div></section>
      ${d.qa.map(x => `<section class="sl say" style="--tc:${d.col};--kit:${d.kit}"><div class="bg">${d.img}</div><h5>${e(x.q)}</h5><blockquote style="font-size:${X.size(x.a)}cqw">${e(x.a)}</blockquote>${by}</section>`).join('')}</div>`;
  },

  wrap(c, text, w) {
    const out = [];
    for (const para of String(text).split('\n')) {
      let l = '';
      for (let word of para.split(/\s+/)) {
        if (l && c.measureText(l + ' ' + word).width > w) { out.push(l); l = ''; }
        while (c.measureText(word).width > w) { let i = word.length - 1; while (i > 1 && c.measureText(word.slice(0, i)).width > w) i--; out.push(word.slice(0, i)); word = word.slice(i); }
        l = l ? l + ' ' + word : word;
      }
      out.push(l);
    }
    return out;
  },
  cover(c, im, x, y, w, h, top = .25) {
    const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k;
    c.drawImage(im, (im.width - sw) / 2, (im.height - sh) * top, sw, sh, x, y, w, h);
  },
  // src: {url} ya da {svg}
  async image(src, kit) {
    if (src.url) { const r = await fetch(src.url); if (!r.ok) throw new Error('foto'); return createImageBitmap(await r.blob()); }
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src.svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1215" ').replace(/var\(--kit,[^)]*\)/g, kit));
    await im.decode(); return im;
  },
  async draw(d, i, src, face, fallback, crest, tall) {
    // Hikâyede üstte ve altta uygulamanın düğmeleri durur, yazılar o alanın dışında kalır
    const W = 1080, H = tall ? 1920 : 1350, dy = tall ? 210 : 0, B = tall ? 1670 : 1350, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = W; cv.height = H;
    await Promise.all(['60px Anton', '800 60px Archivo', '600 40px Archivo'].map(f => document.fonts.load(f, 'AİŞĞÇ'))).catch(() => {});
    const { col, kit } = d;
    let im, drawn = !src.url; try { im = await X.image(src, kit); } catch { im = await X.image(fallback, kit); drawn = true; }
    const up = s => String(s).toLocaleUpperCase('tr'), F = (f, fill) => { c.font = f; c.fillStyle = fill; }, A = '"Archivo",sans-serif', T = '"Anton",Impact,sans-serif';
    const fit = (t, max, w, f) => { let s = max; do c.font = f(s); while (c.measureText(t).width > w && (s -= 4) > 24); return s; };
    c.textBaseline = 'alphabetic';
    let ck = null; for (const q of crest) if (!ck) try { ck = await X.image(q, kit); } catch {}
    const logo = s => { if (ck) { const k = Math.min(s / ck.width, s / ck.height); c.drawImage(ck, W - 54 - ck.width * k, 54 + dy, ck.width * k, ck.height * k); } };
    if (i === 0) {
      const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1f8fe8'); sky.addColorStop(1, '#5236d8'); c.fillStyle = drawn ? sky : '#00123a'; c.fillRect(0, 0, W, H);
      drawn ? c.drawImage(im, 90, 130 + dy * 1.4, 900, 1012) : X.cover(c, im, 0, 0, W, H);
      const g = c.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, '#0000'); g.addColorStop(.55, '#000c'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      logo(200);
      F('46px ' + T, '#fff'); const gn = up(d.group), gw = Math.min(700, c.measureText(gn).width); c.fillStyle = '#00123a'; c.fillRect(54, 54 + dy, gw + 48, 78); F('46px ' + T, '#ff8126'); c.fillText(gn, 78, 112 + dy, 700);
      const ms = up('Maç sonu'); c.font = '46px ' + T; const mw = c.measureText(ms).width; c.fillStyle = col; c.fillRect(54, 132 + dy, mw + 48, 78); F('46px ' + T, '#fff'); c.fillText(ms, 78, 190 + dy);
      const nm = up(d.name), s = fit(nm, 190, W - 108, s => s + 'px ' + T); F(s + 'px ' + T, '#fff'); c.fillText(nm, 54, B - 185);
      const sc = `${up(d.na)}  ${+d.sa}–${+d.sb}  ${up(d.nb)}`, z = fit(sc, 56, W - 108, s => s + 'px ' + T); F(z + 'px ' + T, '#ffb066'); c.fillText(sc, 54, B - 105);
      F('600 32px ' + A, '#fff'); c.fillText(d.date, 54, B - 50);
    } else {
      const x = d.qa[i - 1]; c.fillStyle = col; c.fillRect(0, 0, W, H);
      c.save(); c.globalAlpha = .3; c.globalCompositeOperation = 'luminosity'; drawn ? c.drawImage(im, 180, H - 1100, 1000, 1125) : X.cover(c, im, 0, 0, W, H); c.restore();
      F('330px ' + T, '#ffb066'); c.fillText('“', 40, 330 + dy); logo(150);
      F('800 40px ' + A, '#00123a'); const q = X.wrap(c, x.q, W - 170); let y = 290 + dy;
      const qw = Math.max(...q.map(l => c.measureText(l).width)); c.fillStyle = '#ffb066'; c.fillRect(54, y - 14, qw + 52, q.length * 52 + 28); c.fillStyle = '#00123a'; q.forEach(l => { c.fillText(l, 80, y + 36); y += 52; }); y += 60;
      let s = X.size(x.a) * 10.8, L; do { c.font = `800 ${s}px ${A}`; L = X.wrap(c, x.a, W - 108); } while (L.length * s * 1.2 > B - 220 - y && (s *= .93) > 20);
      F(`800 ${s}px ${A}`, '#fff'); L.forEach(l => { y += s * 1.2; c.fillText(l, 54, y - s * .2); });
      c.save(); c.beginPath(); c.arc(114, B - 110, 58, 0, 7); c.fillStyle = '#ffb066'; c.fill(); c.clip(); let fc; try { fc = await X.image(face, kit); } catch { fc = await X.image(fallback, kit); } X.cover(c, fc, 56, B - 168, 116, 116, .1); c.restore();
      F('48px ' + T, '#fff'); c.fillText(up(d.name), 200, B - 110, 820); F('600 32px ' + A, '#fff'); c.fillText(`${d.pos}, ${d.group}`, 200, B - 66, 820);
    }
    return new Promise((y, n) => { try { cv.toBlob(b => (b ? y(b) : n(new Error('png'))), 'image/png'); } catch (e) { n(e); } });
  },
};
