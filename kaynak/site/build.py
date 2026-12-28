# Siteyi kaynak/site/dist klasörüne kurar; içindekiler deponun köküne kopyalanır. Kullanım: python3 kaynak/site/build.py <node_modules klasörü (firebase, esbuild)>
import os, shutil, subprocess, sys, json, re, hashlib
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O = R + '/site/dist'; N = sys.argv[1]
shutil.rmtree(O, ignore_errors=True); os.makedirs(O)
for f in 'app.css logic.js fun.js team.js post.js poster.js album.js store.js app.js logo.png'.split(): shutil.copy(f'{R}/{f}', O)
shutil.copy(R + '/site/config.js', O)
subprocess.run([N + '/.bin/esbuild', R + '/site/site-store.js', '--bundle', '--minify', '--format=iife', f'--outfile={O}/site-store.js', '--log-level=error'], check=True, env={**os.environ, 'NODE_PATH': N})
h = open(R + '/index.html').read().replace('  <claude-share></claude-share>\n', '')
h = re.sub(r'<meta name="claude:search"[^>]*>', '<meta name="description" content="Halı saha grubunun ortak uygulaması: kadro, katılım, maç sonuçları ve röportajlar.">\n<meta property="og:title" content="Halı Saha Kadro"><meta property="og:image" content="https://ozkanduru881-blip.github.io/smyrna-fem/logo.png"><meta property="og:description" content="Kadro, katılım, maç sonuçları ve röportajlar.">\n<link rel="icon" href="logo.png"><link rel="apple-touch-icon" href="logo.png"><link rel="manifest" href="manifest.json"><meta name="theme-color" content="#00123a">', h)
h = h.replace('<script src="logic.js">', '<script src="config.js"></script>\n<script src="site-store.js"></script>\n<script src="logic.js">')
# Sürüm: dosya adresleri içerik değişince değişir, tarayıcı eski dosyayı hafızadan açamaz. guncel.js açılışta yeni sürüm varsa sayfayı yeniler.
V = hashlib.sha256((h + open(R + '/site/guncel.js').read() + ''.join(hashlib.sha256(open(f'{O}/{f}', 'rb').read()).hexdigest() for f in sorted(os.listdir(O)))).encode()).hexdigest()[:10]
v = re.sub(r'(<script src="|<link rel="stylesheet" href=")(?!https:)([^"]+)', rf'\1\2?v={V}', h).replace('<link rel="icon"', f'<meta name="surum" content="{V}">\n<link rel="icon"', 1)
v = v.replace('</head>', '<script>\n' + open(R + '/site/guncel.js').read() + '</script>\n</head>', 1)
open(O + '/index.html', 'w').write(v)
json.dump({'name': 'Halı Saha Kadro', 'short_name': 'Halı Saha', 'start_url': '.', 'display': 'standalone', 'background_color': '#00286b', 'theme_color': '#00123a', 'icons': [{'src': 'logo.png', 'sizes': '530x539', 'type': 'image/png'}]}, open(O + '/manifest.json', 'w'), ensure_ascii=False)
# web/: smyrna-fem.web.app adresine konan küçük kapı sayfası. Kodları GitHub Pages'ten yükler, böylece güncelleme için yeniden kurmak gerekmez.
# index.html'in yapısı (ör. yeni bir script etiketi) değişirse Firebase Hosting'e yeniden konmalıdır.
G = 'https://ozkanduru881-blip.github.io/smyrna-fem/'; B = O + '/../web'; shutil.rmtree(B, ignore_errors=True); os.makedirs(B)
w = re.sub(r'(<script src="|<link rel="stylesheet" href=")(?!https:)', lambda x: x[1] + G, h).replace(G + 'logo.png"><meta property="og:desc', 'https://smyrna-fem.web.app/logo.png"><meta property="og:desc')
open(B + '/index.html', 'w').write(w)
for f in ('logo.png', 'manifest.json'): shutil.copy(f'{O}/{f}', B)
