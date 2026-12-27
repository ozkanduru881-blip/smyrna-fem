# smyrna-fem

Halı saha grubunun ortak uygulaması: https://ozkanduru881-blip.github.io/smyrna-fem/

- Kök klasör: yayındaki site (GitHub Pages).
- `web/`, `firebase.json`: smyrna-fem.web.app kapı sayfası (Firebase Hosting); kodları GitHub Pages adresinden yükler.
- `kaynak/`: düzenlenen kaynak kod. Değişiklikten sonra `python3 kaynak/site/build.py <node_modules>` çalıştırılır, `kaynak/site/dist` içeriği köke kopyalanır.
- `kaynak/site/firestore.rules`: Firebase'deki güvenlik kuralları.
