# Jojo Raquette

Badminton, tennis, tennis de table, tennis ballon, squash et padel en 3D.

**Toutes les versions : https://johnmooz.github.io/jojo-raquette-/**
**Jouer tout de suite : https://johnmooz.github.io/jojo-raquette-/jeu/**
**Android et Quest : [Jojo_Raquette.apk](Jojo_Raquette.apk)**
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
| `jeu/js/sports.js` | réglages des sports, joueurs, raquettes, volants, terrains |
| `jeu/js/sim.js` | physique, règles, ordinateurs |
| `jeu/js/chars.js`, `jeu/js/venues.js`, `jeu/js/view.js` | personnages, décors, affichage |
| `jeu/js/nature.js`, `jeu/js/modeles.js`, `jeu/modeles/` | herbe, arbres et public ; modèles 3D sculptés |
| `sculpture/` | programme Python qui sculpte les modèles (`python3 modeles.py`) |
| `jeu/js/rendu.js`, `jeu/js/matieres.js` | bloom, reflets au sol, rayons et volumes de lumière, étalonnage par lieu ; matières PBR |
| `jeu/js/net.js`, `jeu/js/vr.js`, `jeu/js/input.js`, `jeu/js/audio.js` | réseau, casque, commandes, sons |
| `apk/` | code de l'application Android et Quest (`bash construire-apk.sh`) |
| `outils-sw.py` | à lancer après une modification du jeu, pour la version hors connexion |
| `windows/` | code du lanceur Windows (`sh construire.sh`) |

Bibliothèques : three.js et PeerJS (licence MIT), polices Anybody et Figtree (OFL).

## Application iPhone et iPad

`Jojo_Raquette.ipa` est fabriqué par `python3 ios/construire-ipa.py` (Python et Pillow, sans Mac). Après une modification de `jeu/`, augmenter `version` dans `ios/app.json` et relancer ce script. L'IPA n'est pas signé : Sideloadly ou AltStore le signe à l'installation. `ios/programme-ios` est `ios/Application.swift` compilé avec Xcode ; il ne change pas quand le jeu change.
