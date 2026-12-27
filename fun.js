// Eğlence bölümü: karikatür yüzler, manşetler, bahaneler ve röportajlar.
const F = {
  hash: s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; },
  pick: (list, seed) => list[F.hash(seed) % list.length],

  style: 'karma', // takım türü: kadin, erkek, karma
  // Kimlikten üretilen yüz; p.look değişince tip değişir
  avatar(p) {
    const s = p.id + '/' + (+p.look || 0), g = (k, n) => F.hash(s + k) % n;
    const skin = ['#f6cfa8', '#eab98c', '#d79f6d', '#b97a4b', '#8a5630', '#f3c6a0'][g('s', 6)], hair = ['#1d1512', '#3a2417', '#5e3a1e', '#1d1512', '#a5691f', '#8b8b88'][g('h', 6)], soft = F.style === 'kadin' || (F.style === 'karma' && g('x', 2)), hs = soft ? g('st', 8) + 10 : g('st', 9), K = 'stroke="#111" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    const P2 = d => `<path d="${d}" fill="${hair}" ${K}/>`, fringe = P2('M15 28Q12 8 32 8T49 28Q45 17 34 17Q28 24 15 28Z'), part = P2('M15 29Q11 8 32 8T49 29Q44 20 32 14Q20 20 15 29Z'), band = '<path d="M15 21Q32 11 49 21" fill="none" stroke="#ff8126" stroke-width="5"/>';
    const long = P2('M12 28Q8 60 17 64H47Q56 60 52 28Q50 8 32 8T12 28Z');
    // [arka saç, ön saç]
    const S = { 7: [P2('M12 30Q8 58 18 62H46Q56 58 52 30Z')], 8: [`<circle cx="32" cy="22" r="22" fill="${hair}" ${K}/>`],
      10: [long, part], 11: [long, fringe], 12: [P2('M44 12Q64 8 60 34Q58 48 52 50Q55 30 44 22Z'), fringe + band],
      13: [`<circle cx="32" cy="7" r="7.5" fill="${hair}" ${K}/>`, part], 14: [P2('M12 24Q8 46 14 50H50Q56 46 52 24Z'), P2('M14 30Q11 8 32 8T50 30V24Q32 18 14 24Z')],
      15: [P2('M46 26q10 6 6 14q6 6 1 12q3 8-4 10q-6-4-3-10q-5-6 0-12z') + P2('M18 26q-10 6-6 14q-6 6-1 12q-3 8 4 10q6-4 3-10q5-6 0-12z'), part],
      16: [`<path d="M32 2q10-3 14 5q10 1 9 11q7 6 2 14q4 9-4 13q-2 8-9 7H20q-8 1-9-7q-8-4-4-13q-5-8 2-14q-1-10 9-11q4-8 14-5Z" fill="${hair}" ${K}/>`, P2('M15 28q-1-7 5-9q4-6 11-3q7-4 12 2q6 3 6 10q-8-9-17-7q-9-2-17 7Z')],
      17: [P2('M44 14Q62 14 57 40Q55 50 50 52Q54 32 44 24Z'), P2('M15 27Q13 8 32 8T49 27Q40 15 32 16T15 27Z')] }[hs] || [];
    const back = S[0] || '';
    const top = [
      `<path d="M15 28Q13 9 32 9T49 28Q44 19 32 20T15 28Z" fill="${hair}" ${K}/>`,
      `<path d="M15 27Q12 8 34 8Q52 9 49 28Q46 17 36 18Q24 24 15 27Z" fill="${hair}" ${K}/>`,
      `<path d="M27 16L25 3L31 8L34 1L37 8L42 4L39 17Z" fill="${hair}" ${K}/>`,
      `<path d="M15 27l-1-9 6 2 1-10 7 5 5-10 5 9 8-4-1 9 6 1-3 8Q41 18 32 19T15 27Z" fill="${hair}" ${K}/>`,
      `<path d="M23 13q9-5 18 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7" stroke-linecap="round"/>`,
      `<path d="M14 26Q12 8 32 8T50 26Z" fill="#0b6fc6" ${K}/><path d="M12 26H52" stroke="#111" stroke-width="5" stroke-linecap="round"/>`,
      `<path d="M15 25q-5-7 2-10q1-8 9-6q6-6 12 0q9-2 9 6q7 4 2 10Q42 18 32 19T15 25Z" fill="${hair}" ${K}/>`,
      `<path d="M15 28Q13 9 32 9T49 28Q44 19 32 20T15 28Z" fill="${hair}" ${K}/>`,
      `<path d="M15 22Q32 14 49 22V27Q32 19 15 27Z" fill="#ff8126" ${K}/>`][hs] || S[1] || '';
    const eyes = [
      '<circle cx="25" cy="31" r="2.6"/><circle cx="39" cy="31" r="2.6"/>',
      '<path d="M21 32q4-5 8 0M35 32q4-5 8 0" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round"/>',
      '<circle cx="25" cy="31" r="5" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="39" cy="31" r="5" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="27" cy="31" r="2"/><circle cx="37" cy="31" r="2"/>',
      '<path d="M18 28H46V31Q44 37 38 36Q34 35 32 31Q30 35 26 36Q20 37 18 31Z"/>',
      '<circle cx="25" cy="31" r="2.6"/><path d="M35 31h8" stroke="#111" stroke-width="2.6" stroke-linecap="round"/>'][g('e', 5)];
    const brow = g('e', 5) === 3 ? '' : ['<path d="M20 25l9 2M44 25l-9 2"', '<path d="M20 26q5-4 9-1M44 26q-5-4-9-1"', '<path d="M20 25h24"'][g('b', 3)] + ' fill="none" stroke="#111" stroke-width="2.8" stroke-linecap="round"/>';
    const mouth = ['<path d="M25 43q7 7 14 0" fill="none"/>', '<path d="M24 42H40Q39 51 32 51T24 42Z" fill="#fff"/>', '<path d="M27 46h10" fill="none"/>', '<circle cx="32" cy="46" r="4" fill="#7a1020"/>', '<path d="M25 47q9 1 13-5" fill="none"/>'][g('m', 5)].replace('/>', ` ${K}/>`);
    const fz = soft ? 3 : g('f', 6), beard = fz === 1 ? `<path d="M15 34Q17 41 24 40Q32 37 40 40Q47 41 49 34Q50 56 32 57T15 34Z" fill="${hair}" ${K}/>` : '';
    const stache = fz === 0 || fz === 5 ? `<path d="M32 39Q26 36 20 42Q27 45 32 41Q37 45 44 42Q38 36 32 39Z" fill="${hair}" ${K}/>` : '';
    return `<svg class="av" viewBox="0 0 64 72" aria-hidden="true">${back}<path d="M4 74Q5 59 22 57H42Q59 59 60 74Z" fill="var(--kit,#ff8126)" ${K}/><path d="M25 50V58Q32 65 39 58V50Z" fill="${skin}" ${K}/><circle cx="14" cy="33" r="4.5" fill="${skin}" ${K}/><circle cx="50" cy="33" r="4.5" fill="${skin}" ${K}/><path d="M15 26Q15 10 32 10T49 26V36Q49 54 32 55T15 36Z" fill="${skin}" ${K}/>${beard}${top}${brow}${eyes}<path d="M32 32q5 6-1 6" fill="none" ${K}/>${mouth}${stache}</svg>`;
  },

  // Taş, kâğıt, makas elleri
  hand(k) {
    const f = (d, w = 11) => `<path d="${d}" fill="none" stroke="#111" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f3c19b" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const palm = '<rect x="21" y="38" width="38" height="33" rx="11" fill="#f3c19b" stroke="#111" stroke-width="2.6"/>', cuff = '<path d="M27 70H53V88H27Z" fill="var(--kit,#fff)" stroke="#111" stroke-width="2.6"/>', curl = x => `<rect x="${x}" y="36" width="10" height="19" rx="5" fill="#f3c19b" stroke="#111" stroke-width="2.6"/>`;
    return `<svg class="hand" viewBox="0 0 80 90" aria-hidden="true">${cuff}${k === 't' ? palm + [20.5, 30.5, 40.5, 50.5].map(curl).join('') + f('M26 62H44', 8)
      : k === 'k' ? f('M27 45V20') + f('M37 42V11') + f('M47 42V13') + f('M57 46V23', 9) + f('M24 60L10 46', 9) + '<rect x="21" y="38" width="38" height="33" rx="11" fill="#f3c19b" stroke="#111" stroke-width="2.6"/><rect x="23" y="37" width="34" height="14" rx="5" fill="#f3c19b"/>'
      : f('M33 44L20 11') + f('M46 44L58 11') + palm + [42, 51].map(curl).join('') + f('M27 60H42', 8)}</svg>`;
  },

  before: (m, wd) => F.pick([`${wd} günü hesap var`, 'Kaleye geçen yok, herkes forvet', 'Kramponlar hazır, laflar daha hazır', 'Bu maçta da kimse pas vermeyecek', 'Isınmadan çıkan sakatlanır', 'Son golü atan kazanır diyen yine çıkacak'], m.id + m.date),
  after(m) {
    const d = Math.abs(m.sa - m.sb), [w, l] = m.sa > m.sb ? [m.na, m.nb] : [m.nb, m.na];
    return F.pick(!d ? ['Yenişemediler, bahaneler hazır', 'Dostluk kazandı, kimse memnun değil', 'Bu iş rövanşa kaldı'] : d === 1 ? [`${w} kıl payı, ${l} hâlâ itirazda`, `${l} direkleri suçladı`, `Son gülen ${w}`]
      : d < 5 ? [`${w} güldü, ${l} zemini suçladı`, `${w} aldı, ${l} hakem aradı`, `${l} geri dönemedi`] : [`${w} acımadı`, `${l} halının altına süpürüldü`, `${w} şov yaptı, ${l} izledi`], m.id);
  },
  excuse: (m, p) => F.pick(['Krampon kurumadı', 'Toplantı uzayacakmış', 'Dizim hava durumunu tutturdu', 'Akşam misafir varmış', 'Diyete başladım, koşamam', 'Arabanın lastiği inik', 'Geçen maçın yorgunluğu geçmedi', 'Eşofmanı bulamadım', 'Kediyi yalnız bırakamam', 'Yarın erken kalkacakmış'], m.id + p),
  mood: d => (d <= 1 ? 'Bıçak sırtı' : d <= 3 ? 'Dengeli kadro' : d <= 6 ? 'Biraz kayırma var' : 'Bu maç şikeli'),

  // Röportaj: koşula uyan sorulardan üçü, her birine hazır cevaplar
  QA: [
    [c => c.g > 2, c => `${c.g} gol attın, topu eve götürdün mü?`, ['Götürdüm, başucumda duruyor. Gece bir ara kalkıp baktım.', 'Top sahanınmış, vermediler. Manevi değeri yeter.', 'Ben takım oyuncusuyum ama bugün takım bendim.']],
    [c => c.g > 0, () => 'Attığın golü anlatır mısın?', ['Orta açacaktım, top gol olmak istedi. Karşı gelmedim.', 'Kaleciyle göz göze geldim, o an bitmişti zaten.', 'Antrenmanda çok çalıştığımız bir pozisyondu. Antrenman yapmıyoruz tabii.']],
    [c => c.g === 0 && c.pos === 'FV', () => 'Forvetsin ama gol yok. Ne oldu?', ['Benim işim alan açmak. O kadar açtım ki kimse beni bulamadı.', 'Kale küçülmüş. Ölçtürsünler.', 'Golleri haftaya saklıyorum, faiziyle geri döneceğim.']],
    [c => c.as > 0, () => 'Asistin çok konuşuldu, bilerek mi verdin?', ['Şut çektim, arkadaş araya girdi. Asist yazıldıysa itiraz etmem.', 'Bakmadan verdim. Baksam vermezdim.', 'Ben hep pas veririm, bunu artık herkes öğrendi.']],
    [c => c.pos === 'KL', c => `Kalende ${c.yen} gol gördün. Defansa mesajın var mı?`, ['Defans mı vardı? Ben önümde kimseyi görmedim.', 'Ben çıkardıklarımı sayarım. Onları kimse yazmıyor.', 'Kaleye bir hafta da başkası geçsin, sonra konuşalım.']],
    [c => c.win > 0, () => 'Galibiyetin sırrı neydi?', ['Maç öncesi hiçbir şey konuşmadık. Taktik buydu.', 'Hocamızın verdiği görevi yaptık. Hocamız yok ama olsa bunu isterdi.', 'Rakibi çok iyi analiz ettik, sağ olsunlar kendileri anlattı.']],
    [c => c.win < 0, () => 'Mağlubiyeti neye bağlıyorsun?', ['Zemine, ışığa, topa ve biraz da ayakkabıya. Oyunda sorun yoktu.', 'Skor yanıltmasın, ısınmada üstündük.', 'Önümüzdeki maçlara bakacağız. Bu maça bakmak istemiyorum.']],
    [c => !c.win, () => 'Beraberlik adil bir sonuç mu?', ['Adil değil ama eve üzgün gitmiyoruz, mutlu da gitmiyoruz.', 'Bir dakika daha olsa alırdık. Ya da verirdik.', 'Dostluk kazandı. Ben kazansam daha iyiydi.']],
    [c => c.mvp, () => 'Haftanın oyuncusu seçildin, ne hissediyorsun?', ['Bu ödül takımın. Ama bende duracak.', 'Şaşırmadım. Oy verenlere tek tek teşekkür edeceğim, vermeyenleri de biliyorum.', 'Asıl zorluk zirvede kalmak. Haftaya gelmeyebilirim.']],
    [c => c.flop, () => 'Haftanın kazması seçildin. Cevap hakkın?', ['Oylamaya itiraz ettim, sandıklar yeniden sayılsın.', 'Kazma da bir emek işidir, kolay kazanılmıyor.', 'Beni eleştirenler önce o topa bir vursun. Ben vuramadım.']],
    [() => true, () => 'Kondisyonun nasıl?', ['İlk beş dakika Avrupa seviyesindeyim. Sonrasını sormayın.', 'Koşmuyorum, topu koşturuyorum. Top da yoruldu.', 'Merdivenleri asansörle çıkıyorum, gerisini siz düşünün.']],
    [() => true, () => 'Kendi performansına kaç puan verirsin?', ['On üzerinden on bir. Bir puanı mütevazılığımdan kırdım.', 'Ben puan vermem, oynarım. Oynamadım da bugün.', 'Yedi. Üçünü ayakkabı aldı.']],
    [() => true, () => 'Transfer iddiaları doğru mu?', ['Menajerim görüşüyor. Menajerim kuzenim.', 'Gönlüm burada, ama karşı takım çay ısmarlıyormuş.', 'Kararı ailemle vereceğiz. Annem gece maçlarında üşüdüğümü düşünüyor.']],
    [() => true, () => 'Haftaya için sözün var mı?', ['Haftaya bambaşka bir ben göreceksiniz. Gelirsem.', 'Bu sefer ısınacağım. Bunu manşet yapın.', 'Rakibe saygımız sonsuz, ama saha küçük. Bir taraf çıkacak.']],
    [() => true, () => 'Maçtan sonra ilk ne yaptın?', ['Yarım saat kaldırımda oturdum. Bacaklar gelmedi.', 'Grupta golü anlattım. Üç kere.', 'Çorbacıya gittim, orada da maçı anlattım.']],
  ],
  // Aynı maç, oyuncu ve tur hep aynı soruları verir
  interview(c, seed) {
    const rank = l => l.map((q, i) => [F.hash(seed + i + q[1](c)), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const fit = F.QA.filter(q => q[0](c)), sp = rank(fit.filter(q => String(q[0]) !== '() => true')), gen = rank(fit.filter(q => String(q[0]) === '() => true'));
    const s2 = sp.slice(0, 2);
    return [...s2, ...gen.slice(0, 3 - s2.length)].map((q, i) => ({ q: q[1](c), a: F.pick(q[2], seed + 'a' + i) }));
  },
};
if (typeof module !== 'undefined') module.exports = F;
