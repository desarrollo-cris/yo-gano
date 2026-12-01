# Yo Gano 1.0
Calculadora para Android en pesos chilenos. La cifra de cobro no se modifica: la ganancia es lo cobrado menos los gastos que agregues. “IVA 19%” es una reserva del 19% sobre el cobro, redondeada al peso. No calcula el IVA incluido de un documento tributario, ni reemplaza una declaración. No requiere cuentas y no tiene permiso de internet. El último cálculo se queda en la aplicación; borrar los datos o desinstalarla puede eliminarlo.

## Pruebas
- `node --test tests/math.test.cjs`
- `CHROME=/ruta/chrome-headless-shell node tests/browser-check.cjs` (Node 24 y un Chromium moderno)
- Ejemplo manual: $100.000 − $19.000 (IVA) − $8.000 (traslado) = $73.000.
- Android: mínimo API 26 y Android System WebView actualizado. El APK está firmado con un certificado de pruebas, no para subir a Google Play.

## Compilación de prueba
En Linux, con Java 21, zip/unzip y keytool. Copia a `sdk/` el ejecutable AAPT2 (8.8.2-12006047), android.jar (API 35 con tabla de recursos), ECJ (3.40.0) como ecj.jar, D8/R8 (8.3.8) como r8.jar y apksig (8.8.2) como apksig.jar. Ejecuta `./build-android.sh`. El script guarda la clave de pruebas fuera del proyecto, por defecto en `~/.local/share/yo-gano/` (o debajo de `XDG_DATA_HOME`, si está configurada). Puedes indicar una ruta de prueba con `YO_GANO_TEST_KEY`. No uses esta configuración para firmar producción. Una APK firmada con una clave de prueba nueva no puede actualizar una instalación firmada con otra clave. Los binarios y las claves no se incluyen.
