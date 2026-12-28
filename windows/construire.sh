#!/bin/sh
# Construit Jojo_Raquette_Windows.zip (Go installé). Depuis le dossier windows : sh construire.sh
set -e
cd "$(dirname "$0")"; rm -rf jeu sortie; mkdir -p jeu "sortie/Jojo Raquette"
cp -r ../jeu/. jeu/; rm -f jeu/sw.js jeu/installer.html
python3 icone.py
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H=windowsgui" -o "sortie/Jojo Raquette/Jojo Raquette.exe" .
cp LISEZ-MOI.txt "sortie/Jojo Raquette/"; rm -f ../Jojo_Raquette_Windows.zip
(cd sortie && zip -qr ../../Jojo_Raquette_Windows.zip "Jojo Raquette"); rm -rf jeu sortie
