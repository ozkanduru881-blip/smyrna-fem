// Takım, kayıt ve giriş yardımcıları.
const T = {
  ALPH: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
  code: () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => T.ALPH[b % T.ALPH.length]).join(''),
  clean: s => String(s).toUpperCase().replace(/İ/g, 'I').replace(/[^A-Z0-9]/g, ''),
  hex: b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''),
  salt: () => T.hex(crypto.getRandomValues(new Uint8Array(16))),
  async hash(pin, salt) {
    const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pin), 'PBKDF2', false, ['deriveBits']);
    return T.hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(salt), iterations: 150000 }, k, 256));
  },
  async lock(pin) { const salt = T.salt(); return { salt, hash: await T.hash(pin, salt), at: Date.now() }; },
  // Logo yüklenmemişse takım adının baş harfleriyle arma
  crest(name) {
    const i = String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toLocaleUpperCase('tr').replace(/[&<>"']/g, '');
    return `<svg class="crest" viewBox="0 0 64 72" aria-hidden="true"><path d="M4 6Q32-3 60 6V38Q60 60 32 70Q4 60 4 38Z" fill="#0b6fc6" stroke="#fff" stroke-width="4"/><path d="M4 6Q32-3 60 6V18H4Z" fill="#ff8126"/><text x="32" y="50" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="28" fill="#fff">${i}</text></svg>`;
  },
  async png(file, max = 512) {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url;
    try {
      await im.decode(); const w = im.naturalWidth || max, h = im.naturalHeight || max, k = Math.min(1, max / Math.max(w, h)), cv = document.createElement('canvas');
      cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      return await new Promise((y, n) => cv.toBlob(b => (b ? y(b) : n()), 'image/png'));
    } finally { URL.revokeObjectURL(url); }
  },
};
