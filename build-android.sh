#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build/{classes,tools,dex}
sdk/aapt2 compile --dir android/res -o build/resources.zip
sdk/aapt2 link -I sdk/android.jar --manifest android/AndroidManifest.xml -A web -o build/unsigned.apk build/resources.zip
java -jar sdk/ecj.jar -source 8 -target 8 -proc:none -warn:none -cp sdk/android.jar -d build/classes $(find android/src -name '*.java' -print)
java -cp sdk/r8.jar com.android.tools.r8.D8 --min-api 26 --lib sdk/android.jar --output build/dex $(find build/classes -name '*.class' -print)
zip -jq build/unsigned.apk build/dex/classes.dex
# Private test key kept out of the source package.
KEY="${YO_GANO_TEST_KEY:-${XDG_DATA_HOME:-$HOME/.local/share}/yo-gano/yo-gano-prueba.p12}"
mkdir -p "$(dirname "$KEY")"
if [[ ! -f "$KEY" ]]; then
  (umask 077; keytool -genkeypair -alias yogano -keyalg RSA -keysize 2048 -validity 3650 -dname 'CN=Yo Gano Pruebas' -storetype PKCS12 -keystore "$KEY" -storepass android -keypass android)
fi
java -jar sdk/ecj.jar -source 8 -target 8 -proc:none -cp sdk/apksig.jar -d build/tools android/Sign.java
java -cp "build/tools:sdk/apksig.jar" Sign build/unsigned.apk build/Yo-Gano-1.0.apk "$KEY" android
sdk/aapt2 dump badging build/Yo-Gano-1.0.apk
