# Desarrollo

Guía técnica de Vanguardia Nebular: requisitos, comandos, estructura, compilación Android, recursos y tecnologías. Las reglas de versión, changelog y publicación están en [`AGENTS.md`](../AGENTS.md); el funcionamiento de CI, Pages y releases, en [`publicacion.md`](publicacion.md).

## Requisitos

- **Node.js** 20 o superior (probado con Node 24) y npm.
- Para compilar Android: **JDK 21**, **Android SDK** con la plataforma **36** y *build-tools* 36, y la variable de entorno `ANDROID_HOME` (o `ANDROID_SDK_ROOT`) apuntando al SDK. Gradle se descarga solo mediante el wrapper incluido.

## Web

```bash
npm install
npm run serve        # sirve www/ en http://localhost:5173
```

No hay paso de compilación: `www/` es la aplicación final y puede servirse desde cualquier alojamiento estático. El *service worker* solo se registra cuando no se ejecuta dentro de Capacitor, de modo que la web funciona sin conexión tras la primera visita.

Para comprobar que todo está en orden antes de subir cambios:

```bash
npm run check        # sintaxis de los módulos ES, manifiesto PWA, recursos de sw.js e index.html, Capacitor, Android y changelog
```

## Estructura del proyecto

```
├── www/                       Aplicación web (HTML5 + Canvas 2D + módulos ES, sin bundler)
│   ├── index.html             Estructura de menús, HUD, manual y pantallas
│   ├── css/style.css          Estilos (fuentes locales, unidades cqw para escalar con el lienzo)
│   ├── js/
│   │   ├── config.js          Armas, enemigos, meteoritos, recogibles y balance
│   │   ├── utils.js           Matemáticas, RNG, colisiones y almacenamiento
│   │   ├── gfx.js             Utilidades de dibujo (neones, polys, texto)
│   │   ├── audio.js           Música synthwave procedural y efectos WebAudio
│   │   ├── input.js           Teclado, joystick táctil y botones en pantalla
│   │   ├── background.js      Fondos por sector: estrellas, nebulosas, planetas
│   │   ├── projectiles.js     Proyectiles del jugador y de los enemigos
│   │   ├── asteroids.js       Meteoritos y fragmentación
│   │   ├── enemies.js         IA y disparo de las 7 naves enemigas
│   │   ├── boss.js            Jefes HIDRA-9 y GÓLEM MAGMA con 3 fases
│   │   ├── player.js          HALCÓN-7: movimiento, armas, escudo, impulso, EMP
│   │   ├── waves.js           Director de oleadas por sector
│   │   ├── game.js            Núcleo: estados, colisiones, puntuación, combos, modo práctica
│   │   ├── ui.js              HUD, menús, manual, novedades, pausa, resultados y controles táctiles
│   │   ├── version.js         Versión y fecha de compilación incrustadas (las actualiza npm run bump)
│   │   ├── changelog-data.js  Notas del changelog generadas desde CHANGELOG.md (tools/build-meta.mjs)
│   │   ├── update.js          Comprobación de actualizaciones: service worker (web) y releases de GitHub (APK)
│   │   └── main.js            Arranque, bucle principal y registro del service worker
│   ├── assets/fonts/          Orbitron y Rajdhani (woff2, locales)
│   ├── icons/                 Iconos PWA y Android generados
│   ├── manifest.webmanifest   Manifiesto PWA
│   ├── version.json           Versión publicada para que la web detecte actualizaciones (no se cachea)
│   └── sw.js                  Service worker (caché sin conexión; solo en la versión web)
├── android/                   Proyecto nativo generado por Capacitor
│   └── app/src/main/           Manifest, MainActivity (inmersión), recursos, iconos y splash
├── docs/
│   ├── desarrollo.md          Esta guía: requisitos, estructura, Android, iconos y tecnologías
│   └── publicacion.md         CI, GitHub Pages y releases del APK
├── tools/
│   ├── check.mjs              Comprobaciones de sintaxis, manifiesto, service worker, recursos y changelog (npm run check)
│   ├── bump-version.mjs       Sube la versión en npm, Android y el pie del menú (npm run bump)
│   ├── make_icons.py          Genera los iconos web (Pillow)
│   ├── build-meta.mjs         Genera www/js/changelog-data.js desde CHANGELOG.md (npm run meta)
│   ├── write-version.mjs      Escribe www/version.json en el despliegue
│   └── make_android_assets.py Genera iconos de lanzador, splash y colores de Android
├── .github/workflows/
│   ├── ci.yml                 Integración continua: comprueba la web en cada push a main y en cada PR
│   ├── deploy-pages.yml       Publica www/ en GitHub Pages cuando CI termina bien en main
│   └── release-apk.yml        Compila y publica el APK en releases (versión nueva en main, tags v* o manual)
├── dist/VanguardiaNebular.apk APK de depuración listo para instalar
├── AGENTS.md                  Reglas de versión, changelog y publicación
├── CHANGELOG.md               Historial de cambios
├── capacitor.config.json      Configuración de Capacitor
├── package.json               Scripts de desarrollo y compilación
└── LICENSE                    GNU AGPL v3
```

## APK Android

```bash
npm install
npm run apk
```

El script `apk` ejecuta `npx cap sync android` (copia `www/` al proyecto nativo) y `gradlew.bat assembleDebug`. El resultado queda en `android/app/build/outputs/apk/debug/app-debug.apk`; la copia distribuida está en `dist/VanguardiaNebular.apk`.

También puedes ejecutar los pasos por separado:

```bash
npm run cap:sync
npm run apk:debug
```

Notas sobre Android:

- Paquete `com.vanguardia.nebular`, `minSdk 24` y `targetSdk 36`, orientación `sensorLandscape`.
- `MainActivity` activa el modo inmersivo (barras del sistema ocultas, deslizar para mostrarlas) y `FLAG_KEEP_SCREEN_ON`.
- El APK de `dist/` está firmado con la **clave de depuración** de Android: sirve para instalar y probar en cualquier dispositivo, pero para publicar en Google Play hay que generar un *release* firmado con una clave propia (`./gradlew assembleRelease`).
- Si cambias `www/`, vuelve a ejecutar `npm run apk` para regenerar el APK.

## Regenerar iconos y splash

Los iconos web y los recursos nativos (iconos de lanzador adaptativos, splash por densidad y colores) se generan con Python y Pillow y son reproducibles:

```bash
pip install pillow
python tools/make_icons.py           # www/icons/*
python tools/make_android_assets.py  # android/.../res (tras npx cap add android)
```

## Tecnologías

- **Canvas 2D** con resolución lógica 1280×720 y escalado responsivo; HUD y menús en DOM con unidades de contenedor (`cqw`).
- **Módulos ES nativos**: sin framework ni empaquetador.
- **WebAudio**: banda sonora procedural (cambia entre menú, juego y jefe) y efectos sintetizados.
- **Capacitor 8** para empaquetar la web como aplicación Android.
- **Pillow** para generar todos los recursos gráficos (iconos y splash); el arte del juego se dibuja en tiempo real en el canvas.
