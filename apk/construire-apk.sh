#!/bin/bash
# Fabrique Jojo_Raquette.apk (téléphone Android et casque Quest). Outils : aapt, dalvik-exchange, zipalign, apksigner, libandroid-23-java, un JDK.
# CLE : fichier de signature à garder d'une version à l'autre (jamais dans le dépôt).
set -e
cd "$(dirname "$0")";JAR=/usr/lib/android-sdk/platforms/android-23/android.jar;CLE="${CLE:-$HOME/cle-jojo-raquette.jks}";SO=/tmp/apk-raquette
rm -rf "$SO";mkdir -p "$SO/classes" "$SO/assets/jeu";cp -r ../jeu/. "$SO/assets/jeu/";rm -f "$SO/assets/jeu/sw.js" "$SO/assets/jeu/installer.html"
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -d "$SO/classes" java/fr/jojo/raquette/*.java 2>&1 | grep -v "warning\|JAVA_TOOL" || true
(cd "$SO/classes"&&dalvik-exchange --dex --min-sdk-version=24 --output="$SO/classes.dex" .)
aapt package -f -0 "" -M AndroidManifest.xml -S res -A "$SO/assets" -I $JAR -F "$SO/brut.apk"
(cd "$SO"&&aapt add brut.apk classes.dex>/dev/null);zipalign -f 4 "$SO/brut.apk" "$SO/aligne.apk"
[ -f "$CLE" ]||keytool -genkeypair -keystore "$CLE" -storepass jojo-raquette -keypass jojo-raquette -alias raquette -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Jojo Raquette"
apksigner sign --ks "$CLE" --ks-pass pass:jojo-raquette --out ../Jojo_Raquette.apk "$SO/aligne.apk";rm -f ../Jojo_Raquette.apk.idsig
apksigner verify --print-certs --min-sdk-version 24 ../Jojo_Raquette.apk|head -2;ls -la ../Jojo_Raquette.apk
