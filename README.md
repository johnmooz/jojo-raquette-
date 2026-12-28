# Jojo Raquette

Badminton, tennis, tennis de table, tennis ballon, squash et padel en 3D.

**Jouer : https://johnmooz.github.io/jojo-raquette-/**
**Version Windows : [Jojo_Raquette_Windows.zip](Jojo_Raquette_Windows.zip)** (décompresser, puis double-cliquer sur l'exécutable)

- PC, téléphone (tactile ou manette Bluetooth), casque VR, application Windows
- Seul, à deux sur le même écran, ou en ligne avec un code à 4 lettres : gratuit, sans compte, jusqu'à 4 joueurs
- Match, tournoi en trois tours, entraînement ; simple ou double ; 4 niveaux d'ordinateurs
- 15 joueurs, dont 10 joueuses, avec chacun leur coup spécial (désactivable), 8 raquettes, 7 lieux
- Volant plume, hybride ou plastique ; tennis sur dur, terre battue ou gazon ; vent en option
- Objets en option (désactivés au départ) : 9 objets à gagner en touchant les caisses avec la balle
- Records en ligne par sport

## Fichiers

| Dossier | Contenu |
|---|---|
| `js/sports.js` | réglages des sports, joueurs, raquettes, volants, terrains |
| `js/sim.js` | physique, règles, ordinateurs |
| `js/chars.js`, `js/venues.js`, `js/view.js` | personnages, décors, affichage |
| `js/net.js`, `js/vr.js`, `js/input.js`, `js/audio.js` | réseau, casque, commandes, sons |
| `windows/` | code du lanceur Windows (`sh construire.sh`) |

Bibliothèques : three.js et PeerJS (licence MIT), polices Anybody et Figtree (OFL).
