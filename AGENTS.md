# AGENTS.md — Vanguardia Nebular

Guía para agentes de IA y contribuidores que trabajen en este repositorio. Lee este fichero antes de tocar código o publicar.

## Resumen del proyecto

**Vanguardia Nebular** es un shooter lateral arcade en español (estilo *R-Type* + *Asteroids*) con modos **Arcade** y **Práctica**, cinco armas, meteoritos, siete tipos de nave enemiga y dos jefes de tres fases.

- **Web estática** (HTML5 + Canvas 2D + módulos ES nativos, sin bundler ni framework) publicada en GitHub Pages: <https://jblancoantelo.github.io/spaceship/>
- **APK Android** empaquetado con Capacitor 8 y publicado en GitHub Releases.
- Licencia: **AGPL-3.0-only** (`LICENSE`). No se aceptan dependencias ni código con licencias incompatibles.
- Idioma: documentación, interfaz, comentarios y commits **en español**; identificadores de código en inglés.
- Todo el arte y el audio se generan en tiempo de ejecución (Canvas, WebAudio, Pillow para iconos): no hay recursos externos de imagen, sonido ni peticiones de red en juego.

## Comandos

| Comando | Uso |
| --- | --- |
| `npm install` | Instalar dependencias de desarrollo y Capacitor. |
| `npm run serve` | Servir `www/` en `http://localhost:5173` (sin paso de compilación). |
| `npm run check` | Comprobaciones estáticas: sintaxis de los módulos ES, manifiesto PWA, recursos de `sw.js` e `index.html`, Capacitor, proyecto Android y coherencia del changelog. **Debe terminar en verde.** |
| `npm run bump patch\|minor\|major` | Subir la versión en `package.json`, `package-lock.json`, `android/app/build.gradle` y el pie de `www/index.html`. |
| `npm run cap:sync` | Sincronizar `www/` con el proyecto Android (`npx cap sync android`). |
| `npm run apk:debug` | Compilar el APK de depuración con Gradle. |
| `npm run apk` | `cap:sync` + `apk:debug`. Requiere JDK 21 y Android SDK. |

Antes de dar un cambio por terminado, ejecuta siempre `npm run check`. Si tocas Android, comprueba que el APK compila; si tocas recursos de la PWA, comprueba que `www/sw.js` precachea todo lo necesario y que la web sigue funcionando sin conexión.

## Reglas que no se pueden romper

### 1. Un commit a `main` = una entrada y una versión

Cada commit que llega a `main`, sea del tipo que sea (`feat`, `fix`, `docs`, `ci`, `chore`...), tiene **su propia entrada** en [`CHANGELOG.md`](CHANGELOG.md) y **su propia versión**. No se acumulan varios commits en una entrada ni se reutiliza una versión.

- La entrada nueva va **arriba del todo**, con esta estructura:
  ```md
  ## [YYYY-MM-DD] — Título descriptivo del cambio

  | Cambio | Detalle |
  |--------|---------|
  | `ruta/fichero` | Qué se cambió y con qué detalle técnico |

  ### Añadido
  - Lo nuevo que se incorpora (si aplica).

  ### Cambiado
  - Lo que se modifica o reorganiza (si aplica).

  ### Corregido
  - Lo que se arregla (si aplica).

  ### Por qué hacía falta
  - El problema o la necesidad que motivó el cambio.

  ### Qué se hizo
  - Qué se decidió, cómo se resolvió y qué se debe saber.

  - Versión **x.y.z**.
  ```
- El título dice de un vistazo **qué** cambia (nada de «cambios varios»). La tabla enumera ficheros y cambios concretos. `Añadido`, `Cambiado` y `Corregido` solo se incluyen si aplican; `Por qué hacía falta` y `Qué se hizo` son **obligatorias**.
- La versión se sube **siempre** con `npm run bump patch|minor|major`; nunca edites `package.json`, `package-lock.json`, `android/app/build.gradle` ni el pie de `www/index.html` a mano para cambiar la versión:
  - `patch`: correcciones, cambios internos o documentación que no cambian la funcionalidad visible.
  - `minor`: funcionalidad nueva compatible.
  - `major`: cambios incompatibles o rediseño mayor.
- `npm run check` falla si la última versión de `CHANGELOG.md` no coincide con `package.json`, si una entrada no declara versión o si se repite una versión. Si olvidaste la entrada, no reescribas `main`: añádela en un commit nuevo con una versión nueva.
- No se deja nunca una versión sin su entrada en el changelog ni una entrada sin subir la versión.

### 2. Al subir versión salta la release automáticamente

**Siempre que se sube la versión y se empuja a `main`, debe publicarse la release con el APK.** El workflow **Compilar y publicar APK** (`.github/workflows/release-apk.yml`) se dispara en cada push a `main`:

1. Lee la versión de `package.json` y calcula la etiqueta `vX.Y.Z`.
2. Si esa etiqueta/release **no existe**, compila el APK de depuración y crea la release `vX.Y.Z` con el fichero `VanguardiaNebular-vX.Y.Z.apk`.
3. Si ya existe, no reconstruye ni pisa la release (evita publicaciones duplicadas en commits que no suben versión).

Además, empujar una etiqueta `v*` dispara el mismo workflow (reemplaza el APK de esa release con `--clobber`) y también se puede lanzar a mano con `workflow_dispatch` indicando una etiqueta. Por tanto:

- No hace falta crear etiquetas ni releases a mano para publicar una versión: basta con subir la versión con `npm run bump` y empujar el commit a `main`.
- No se reutiliza una etiqueta ni una versión ya publicada para otro commit.
- Comprueba tras el push que el workflow **CI**, **Desplegar en GitHub Pages** y **Compilar y publicar APK** terminan en verde y que la release contiene `VanguardiaNebular-vX.Y.Z.apk`.
- Si un push a `main` no sube versión, el workflow de release se salta la compilación: por eso todo commit debe llevar su versión y su entrada.

### 3. Flujo de publicación

1. Haz el cambio en `www/` (y/o Android, workflows, docs).
2. Añade la entrada correspondiente al principio de `CHANGELOG.md`.
3. Ejecuta `npm run bump patch|minor|major`.
4. Ejecuta `npm run check` y corrige cualquier fallo.
5. Haz commit en `main` con un mensaje descriptivo en español (`fix:`, `feat:`, `docs:`, `ci:`...).
6. Empuja `main`. CI, GitHub Pages y la release del APK se encargan del resto.

### 4. Calidad y comprobaciones

- `npm run check` debe pasar siempre; no publiques con el check en rojo.
- No hay paso de compilación web: `www/` es la aplicación final. Mantén las rutas relativas en `index.html`, el manifiesto y `sw.js` para que funcione igual en la raíz que en la subruta `/spaceship/`.
- Si añades o renombras recursos de `www/`, actualiza la lista `ASSETS` de `www/sw.js`; el check verifica que todos existen.
- No añadas dependencias ni librerías nuevas sin justificarlas: el juego web no tiene dependencias de ejecución y el APK usa Capacitor.
- Respeta la estética y el idioma: interfaz, textos y documentación en español; comentarios en español; nombres de variables, funciones y ficheros en inglés.

### 5. Android y APK

- Paquete `com.vanguardia.nebular`, `minSdk 24`, `targetSdk 36`, orientación `sensorLandscape`.
- `versionCode` y `versionName` los gestiona `npm run bump` (suma 1 al `versionCode`).
- Tras cambiar `www/`, `npx cap sync android` copia la web al proyecto nativo antes de compilar.
- El APK publicado en releases es de **depuración** (clave debug de Android): sirve para instalar y probar, no para Google Play. Una release de producción requiere clave propia y `assembleRelease`.
- La copia local `dist/VanguardiaNebular.apk` no se regenera sola: si se actualiza, debe hacerse con `npm run apk` y copiando el APK resultante.

### 6. Licencia y privacidad

- Todo el proyecto se distribuye bajo **AGPL-3.0-only**; no se introducen licencias incompatibles.
- El juego no envía datos del usuario a ningún servidor ni usa analítica ni telemetría. Los récords y ajustes se guardan solo en `localStorage` del dispositivo.
- Las contribuciones externas deben respetar la licencia y la autoría del proyecto.

## Estructura del proyecto

```
├── www/                       Aplicación web (HTML5 + Canvas 2D + módulos ES)
│   ├── index.html             Menús, HUD, manual, pausa y resultados
│   ├── css/style.css          Estilos con unidades cqw
│   ├── js/                    Motor del juego, entidades, HUD, audio e input
│   ├── assets/fonts/          Orbitron y Rajdhani (woff2 locales)
│   ├── icons/                 Iconos PWA y Android generados
│   ├── manifest.webmanifest   Manifiesto PWA
│   └── sw.js                  Service worker (precaché sin conexión)
├── android/                   Proyecto nativo Capacitor
├── tools/
│   ├── check.mjs              Comprobaciones estáticas (npm run check)
│   ├── bump-version.mjs       Subida de versión coordinada (npm run bump)
│   ├── make_icons.py          Genera iconos web con Pillow
│   └── make_android_assets.py Genera iconos y splash de Android
├── .github/workflows/
│   ├── ci.yml                 npm ci + npm run check en push a main y PR
│   ├── deploy-pages.yml       Publica www/ en GitHub Pages tras CI verde
│   └── release-apk.yml        Compila y publica el APK en releases (main con versión nueva, etiquetas v* o manual)
├── dist/VanguardiaNebular.apk Copia local del APK de depuración
├── CHANGELOG.md               Historial: una entrada y una versión por commit en main
├── capacitor.config.json      Configuración de Capacitor
├── package.json               Versión, scripts y dependencias de desarrollo
├── LICENSE                    GNU AGPL v3
└── README.md                  Documentación del juego y de la publicación
```

## Convenciones de commits

- Mensajes descriptivos en español, con prefijo convencional cuando aplique: `feat:`, `fix:`, `docs:`, `ci:`, `chore:`.
- Un commit por cambio lógico; evita mensajes genéricos como «cambios» o «update».
- No reescribas el historial de `main` ya publicado; si falta algo, se corrige en un commit nuevo con su entrada y su versión.
