(() => {
  const now = document.querySelector('meta[name=surum]').content, t0 = Date.now(); let last = 0, found = null;
  const seen = v => { try { const k = sessionStorage.getItem('hs-surum') === v; sessionStorage.setItem('hs-surum', v); return k; } catch { return true; } };
  const bar = () => {
    if (document.getElementById('yeni')) return; const b = document.createElement('button'); b.id = 'yeni'; b.textContent = 'Yeni sürüm hazır. Yenilemek için dokun'; b.onclick = () => location.reload();
    b.style.cssText = 'position:fixed;z-index:50;left:50%;top:70px;transform:translateX(-50%);width:max-content;max-width:92vw;min-height:46px;padding:0 18px;border:0;border-radius:23px;background:#ff8126;color:#00123a;font:700 16px Archivo,sans-serif;box-shadow:0 6px 24px #0008'; document.body.append(b);
  };
  const look = async () => {
    if (found || Date.now() - last < 6e4) return; last = Date.now();
    try {
      const r = await fetch(location.pathname, { cache: 'reload' }), v = r.ok && (await r.text()).match(/name="surum" content="(\w+)"/)?.[1]; if (!v || v === now) return; found = v;
      // Yalnızca sayfa yeni açılmışken kendiliğinden yenilenir; kullanırken yazılanlar gitmesin diye düğme çıkar
      if (Date.now() - t0 < 8000 && !document.querySelector('dialog[open]') && !seen(v)) location.reload(); else bar();
    } catch {}
  };
  addEventListener('DOMContentLoaded', look); addEventListener('pageshow', e => e.persisted && look()); document.addEventListener('visibilitychange', () => document.hidden || look()); setInterval(() => document.hidden || look(), 3e5);
})();
