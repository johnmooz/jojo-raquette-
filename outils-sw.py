# Régénère jeu/sw.js : liste des fichiers gardés pour jouer sans internet. À lancer après chaque modification du jeu.
import os, hashlib, json
L=[];h=hashlib.sha1()
for d,_,F in os.walk('jeu'):
    for f in sorted(F):
        p=os.path.join(d,f)
        if f in('sw.js','partage.jpg','three.LICENSE'): continue
        L.append('./'+os.path.relpath(p,'jeu').replace(os.sep,'/'));h.update(open(p,'rb').read())
L.sort()
open('jeu/sw.js','w').write('''// Garde tout le jeu pour jouer sans internet : réseau d'abord, copie locale sinon. (généré par outils-sw.py)
const NOM = 'jojo-raquette-%s', FICHIERS = %s;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NOM).then(c => c.addAll(['./', ...FICHIERS]))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('jojo-raquette') && n !== NOM).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(NOM).then(k => k.put(e.request, c)).catch(() => {}); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
''' % (h.hexdigest()[:10],json.dumps(L)))
print(len(L),'fichiers',sum(os.path.getsize('jeu/'+x) for x in L)//1024,'Ko')
