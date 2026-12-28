#!/bin/sh
# Construit Jojo_Raquette_Windows.zip (Go installé). Depuis le dossier windows : sh construire.sh
set -e
cd "$(dirname "$0")"; rm -rf jeu sortie; mkdir -p jeu "sortie/Jojo Raquette"
cp -r ../index.html ../style.css ../scores.js ../quitter-vr.js ../manifest.webmanifest ../js ../lib ../fonts ../img jeu/
python3 icone.py
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H=windowsgui" -o "sortie/Jojo Raquette/Jojo Raquette.exe" .
cp LISEZ-MOI.txt "sortie/Jojo Raquette/"; rm -f ../Jojo_Raquette_Windows.zip
(cd sortie && zip -qr ../../Jojo_Raquette_Windows.zip "Jojo Raquette"); rm -rf jeu sortie
