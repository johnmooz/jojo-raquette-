// Le jeu a déménagé dans jeu/ : on retire l'ancien enregistrement de cette adresse.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.registration.unregister()));
