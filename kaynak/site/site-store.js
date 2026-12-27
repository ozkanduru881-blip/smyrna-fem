// Bağımsız site: Firebase Auth + Firestore. store.js'teki claudeStore ile aynı arayüz.
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword, setPersistence, browserLocalPersistence, browserSessionPersistence, signOut, updatePassword } from 'firebase/auth';
import { initializeFirestore, connectFirestoreEmulator, doc, collection, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, runTransaction, updateDoc, deleteField, Bytes } from 'firebase/firestore';

window.siteStore = async redraw => {
  const app = initializeApp(window.HS_SITE), auth = getAuth(app), db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  if (window.HS_EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8085); }
  await auth.authStateReady();
  const D = p => doc(db, p), row = s => ({ ...s.data(), id: s.id }), chain = {};
  const q = (p, fn) => (chain[p] = (chain[p] || Promise.resolve()).catch(() => {}).then(fn)); // aynı belgeye aynı anda tek yazma
  let tid0 = null; const urls = {}, busy = {};
  // Her adın hesabı: <oyuncu>.<sıra>@<takım>.hs.invalid. PIN'i Firebase doğrular, yanlış denemeleri de o sınırlar.
  const mail = (tid, pid, gen) => `${pid}.${gen}@${tid}.hs.invalid`, pass = pin => 'hs-pin-' + pin;
  const keep = rem => setPersistence(auth, rem ? browserLocalPersistence : browserSessionPersistence);
  const base = {
    uid: () => auth.currentUser?.uid || null, signOut: () => signOut(auth), isOwner: async () => false,
    // Görseller veritabanında ikili veri olarak durur; ilk istekte indirilir, gelince ekran yenilenir
    photoUrl(id) {
      if (!/^[a-z0-9]{8,40}$/.test(id || '')) return ''; if (urls[id]) return urls[id];
      if (!busy[id]) { busy[id] = true; getDoc(D('blobs/' + id)).then(s => { if (s.exists()) { urls[id] = URL.createObjectURL(new Blob([s.data().d.toUint8Array()], { type: s.data().t })); redraw(); } }).catch(() => { busy[id] = false; }); }
      return '';
    },
    async addPhoto(b) {
      if (b.size > 900000) b = await small(b);
      const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(36).padStart(2, '0')).join('');
      await setDoc(D('blobs/' + id), { tid: tid0, t: b.type, d: Bytes.fromUint8Array(new Uint8Array(await b.arrayBuffer())) }); urls[id] = URL.createObjectURL(b); return id;
    },
    dropPhoto: id => deleteDoc(D('blobs/' + id)).catch(() => {}),
    set: (p, d) => q(p, () => setDoc(D(p), d)), update: (p, d) => q(p, () => setDoc(D(p), d, { merge: true })), del: p => q(p, () => deleteDoc(D(p))),
    list: async c => (await getDocs(collection(db, c))).docs.map(row), get: async p => { const s = await getDoc(D(p)); return s.exists() ? row(s) : null; },
    findTeam: async code => { const c = await base.get('codes/' + code); const t = c && await base.get('teams/' + c.tid); return t && { ...t, code }; },
    async addTeam(tid, d) {
      const { code, ...rest } = d;
      const yeni = await getDoc(D('meta/kurallar2')).then(() => true, e => { if (e.code === 'permission-denied') return false; throw e; }); // Firebase'de eski kurallar duruyorsa kod takım belgesinde kalır
      await setDoc(D('teams/' + tid), yeni ? rest : d); if (yeni) await setDoc(D(`teams/${tid}/secret/code`), { code });
      await setDoc(D('codes/' + d.code), { tid });
    },
    async newCode(tid, old) {
      const code = T.code(); await setDoc(D(`teams/${tid}/secret/code`), { code }); await setDoc(D('codes/' + code), { tid }); if (old) await deleteDoc(D('codes/' + old)); return code;
    },
    acct: {
      async reg(tid, pid, pin, rem, code) {
        await keep(rem); const at = D(`teams/${tid}/locks/${pid}`), old = await getDoc(at); let gen = old.exists() ? old.data().gen : 0, u;
        for (let i = 0; !u && i < 6; i++) {
          try { u = (await createUserWithEmailAndPassword(auth, mail(tid, pid, gen), pass(pin))).user; }
          catch (e) { if (e.code !== 'auth/email-already-in-use') throw e; try { u = (await signInWithEmailAndPassword(auth, mail(tid, pid, gen), pass(pin))).user; } catch { gen++; } } // yarım kalmış kayıt
        }
        if (!u) throw new Error('kayit');
        if (code) await setDoc(D(`teams/${tid}/joins/${u.uid}`), { code }).catch(e => { if (e.code !== 'permission-denied') throw e; }); // kod yanlışsa aşağıdaki kayıt reddedilir
        try { await runTransaction(db, async t => { const s = await t.get(at); if (s.exists() && s.data().uid && s.data().uid !== u.uid) throw Object.assign(new Error('dolu'), { code: 'permission-denied' }); t.set(at, { uid: u.uid, gen, at: Date.now() }); }); }
        catch (e) { throw e.code === 'permission-denied' && e.message !== 'dolu' ? Object.assign(new Error('kod'), { code: 'hs/kod' }) : e; }
        tid0 = tid; return u.uid;
      },
      async check(tid, pid, k, pin, rem) {
        await keep(rem);
        try { const u = (await signInWithEmailAndPassword(auth, mail(tid, pid, k.gen), pass(pin))).user; tid0 = tid; return u.uid === k.uid ? u.uid : null; }
        catch (e) { if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(e.code)) return null; throw e; }
      },
      async change(tid, pid, k, old, pin) {
        try { await signInWithEmailAndPassword(auth, mail(tid, pid, k.gen), pass(old)); } catch (e) { if (['auth/invalid-credential', 'auth/wrong-password'].includes(e.code)) return null; throw e; }
        await updatePassword(auth.currentUser, pass(pin)); return auth.currentUser.uid;
      },
      reset: (tid, pid, k) => setDoc(D(`teams/${tid}/locks/${pid}`), { uid: null, gen: k.gen + 1, at: Date.now() }),
    },
    scope(tid) {
      tid0 = tid; const at = 'teams/' + tid;
      return { ...base,
        watch: (c, next, err) => onSnapshot(collection(db, at + '/' + c), { includeMetadataChanges: true }, s => next(s.docs.map(row), s.metadata.fromCache), err),
        watchTeam(next, err) {
          let tm, sc, cached = true, moved = false;
          const go = () => {
            if (tm === undefined || sc === undefined) return; next(tm && { ...tm, code: sc || tm.code }, cached);
            if (!cached && !moved && tm?.code && auth.currentUser?.email.split('.')[0] === tm.captain) { moved = true; move(tm.code); }
          };
          // Eski takımlarda kod herkesin okuyabildiği belgedeydi: kaptan girince gizli yere taşınır
          const move = async code => { try { if (!sc) await setDoc(D(at + '/secret/code'), { code }); await updateDoc(D(at), { code: deleteField() }); } catch {} };
          const a = onSnapshot(D(at), { includeMetadataChanges: true }, s => { tm = s.exists() ? row(s) : null; cached = s.metadata.fromCache; go(); }, err);
          const b = onSnapshot(D(at + '/secret/code'), s => { sc = s.exists() ? s.data().code : null; go(); }, () => { sc = null; go(); });
          return () => { a(); b(); };
        },
        setTeam: d => base.update(at, d), set: (p, d) => base.set(at + '/' + p, d), update: (p, d) => base.update(at + '/' + p, d), del: p => base.del(at + '/' + p) };
    },
  };
  return base;
};
async function small(b) {
  const im = await createImageBitmap(b), c = document.createElement('canvas'), png = b.type === 'image/png';
  for (let m = png ? 480 : 1100; ; m = m * .75) { const k = Math.min(1, m / Math.max(im.width, im.height)); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const o = await new Promise(y => c.toBlob(y, b.type, .8)); if (o.size < 900000) return o; }
}
