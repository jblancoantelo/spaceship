# Changelog

Todos los cambios relevantes de **Vanguardia Nebular**. Hay una entrada por cada commit integrado en `main`, ordenadas de la más reciente a la más antigua.

Todas las entradas siguen este formato:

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

Las secciones `Añadido`/`Cambiado`/`Corregido` son las de siempre (solo las que apliquen) y se mantienen junto a la tabla y a `Por qué hacía falta` y `Qué se hizo`.

Cada commit a `main` tiene su propia entrada y su propia versión: no se acumulan varios commits en una misma entrada ni se reutiliza una versión. La versión se sube con `npm run bump patch|minor|major` (nunca editando `package.json` a mano) y `npm run check` comprueba que la última entrada coincide con `package.json`. La entrada **1.0.0** agrupa los commits de la publicación inicial, que compartieron esa versión.

## [2026-12-27] — Publica la release automáticamente al subir la versión y documenta las reglas en AGENTS.md

| Cambio | Detalle |
|--------|---------|
| `.github/workflows/release-apk.yml` | Nuevo job `version` que resuelve la etiqueta `vX.Y.Z` desde `package.json` en push a `main`, desde la etiqueta en push `v*` o desde `workflow_dispatch`; si la release/etiqueta ya existe en un push a `main` se salta la compilación y, si no existe, compila el APK y crea la release apuntando al commit con `--target` |
| `AGENTS.md` | Guía para agentes y contribuidores con las reglas de versión, changelog, publicación automática de la release, flujo de push a `main`, calidad, Android, licencia y estructura del proyecto |
| `tools/bump-version.mjs` | El mensaje final recuerda que al llegar a `main` se publicará la release `vX.Y.Z` automáticamente |
| `README.md` | Documenta que basta con subir la versión y empujar a `main` para que salte la release, enlaza `AGENTS.md`, actualiza la tabla de workflows, el árbol del proyecto y el enlace a la última release |
| `CHANGELOG.md` | Nueva entrada para esta versión |
| `package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html` | Versión 1.0.1 → 1.0.2 (`versionName` `1.0.2`, `versionCode` 3 y pie del menú `v1.0.2`) |

### Añadido
- Publicación automática de la release del APK al empujar a `main` un commit que sube la versión: el workflow lee `package.json`, calcula `vX.Y.Z`, compila el APK y crea la release con `VanguardiaNebular-vX.Y.Z.apk` si aún no existe.
- `AGENTS.md` con las reglas del repositorio: una entrada y una versión por commit en `main`, subida de versión con `npm run bump`, release automática al subir versión, flujo de publicación y comprobaciones obligatorias.

### Cambiado
- El workflow **Compilar y publicar APK** se dispara también en cada push a `main` y no solo con etiquetas `v*` o de forma manual; en `main` evita reconstruir si la etiqueta o la release de esa versión ya existen.
- La creación de la release desde `main` usa el commit empujado como destino de la etiqueta.
- `README.md` y `AGENTS.md` recogen el nuevo flujo sin necesidad de crear etiquetas a mano.

### Por qué hacía falta
- Al subir la versión y empujar `main` no saltaba la release: el workflow solo escuchaba etiquetas `v*`, así que había que crear y empujar la etiqueta a mano y era fácil olvidarlo.
- Las reglas de versionado, changelog y publicación estaban repartidas y no había una guía permanente para agentes y contribuidores.

### Qué se hizo
- Se añadió el disparo por `push` a `main` con un job previo que detecta la versión de `package.json`, comprueba si la etiqueta/release ya existe y decide si hay que compilar; el job de compilación reutiliza esa etiqueta y crea la release en el commit correspondiente.
- Se creó `AGENTS.md` con todas las reglas, incluida la de que **siempre que se sube versión a `main` debe publicarse la release automáticamente**, y se actualizaron `README.md` y el mensaje de `npm run bump`.
- Verificado con `npm run check` y, al empujar `main`, con la ejecución del propio workflow que publica la release `v1.0.2`.

- Versión **1.0.2**.

## [2026-12-27] — Reorganiza los controles de la nave e implanta el changelog versionado

| Cambio | Detalle |
|--------|---------|
| `www/index.html` | La tarjeta de la nave de la pantalla de entrada usa una fila `.sc-keyrow` por control, con las teclas agrupadas en `.sc-combo` y la etiqueta en `.sc-label`; el pie del menú pasa a mostrar `v1.0.1` |
| `www/css/style.css` | `.sc-keys` pasa a ser una lista vertical con una fila por control, teclas a la izquierda y etiqueta alineada a la derecha; se añaden `.sc-keyrow`, `.sc-combo` y `.sc-label` y se retira la rejilla de dos columnas que partía los controles |
| `CHANGELOG.md` | Historial de cambios con el formato de Consumo Luz: una entrada por commit, tabla `Cambio`/`Detalle`, secciones funcionales y `Por qué hacía falta`/`Qué se hizo`, y versión al final |
| `tools/bump-version.mjs` | Script `npm run bump [patch\|minor\|major]` que sube la versión en `package.json`, `package-lock.json`, `android/app/build.gradle` (con `versionCode` +1) y el pie de `www/index.html` |
| `tools/check.mjs` | Valida que `package.json` tiene una versión `x.y.z`, que hay una versión por entrada del changelog, sin duplicados, y que la última coincide con `package.json` |
| `package.json`, `package-lock.json` | Nuevo script `bump` y versión 1.0.0 → 1.0.1 |
| `README.md` | Enlaza el `CHANGELOG.md`, documenta el comando `bump`, actualiza el árbol del proyecto y deja de fijar una versión Android concreta |

### Añadido
- `CHANGELOG.md` con el historial de Vanguardia Nebular y el formato de entrada por commit y versión.
- Comando `npm run bump patch|minor|major` para subir la versión de forma conjunta en npm, Android y el pie del menú.
- Comprobación en `npm run check` de la coherencia entre el changelog y `package.json`.

### Cambiado
- La tarjeta de la nave muestra los controles en cuatro filas independientes: `W` `A` `S` `D` o flechas → **MOVER**, `Espacio` o `J` → **DISPARAR**, `Shift` o `K` → **IMPULSO**, `E` o `L` → **PULSO EMP**.
- La versión del proyecto pasa a **1.0.1** y el pie del menú la muestra actualizada.

### Corregido
- En la pantalla de entrada, las etiquetas y las teclas de la tarjeta de la nave se veían mal: la rejilla de dos columnas partía la fila de movimiento y desalineaba cada etiqueta respecto a sus teclas. Ahora cada etiqueta queda en la misma fila que sus teclas, a la derecha y alineada.

### Por qué hacía falta
- Las teclas de movimiento ocupaban demasiado para media tarjeta y obligaban a saltos de línea que separaban las etiquetas de sus teclas, dificultando saber qué hacía cada control.
- El proyecto no tenía historial de versiones ni una forma reproducible de subir la versión, y la versión de npm, Android y el menú podía quedar desincronizada.

### Qué se hizo
- Se sustituyó la rejilla de controles por una lista vertical con una fila por control, teclas a la izquierda y etiqueta a la derecha, con un acento lateral que agrupa visualmente cada pareja.
- Se creó `CHANGELOG.md` con el formato de Consumo Luz, se añadió el script `tools/bump-version.mjs` y se conectó su validación en `tools/check.mjs`.
- Verificado con `node tools/check.mjs` y revisión visual de la tarjeta a 1280×720.

- Versión **1.0.1**.

## [2026-12-27] — Publicación inicial: Vanguardia Nebular para web y Android

| Cambio | Detalle |
|--------|---------|
| `www/index.html`, `www/css/style.css` | Menú principal, modos Arcade y Práctica, HUD, manual de vuelo, pausa, resultados, banner de sector y barra de jefe; estilos con unidades `cqw` |
| `www/js/*.js` | Juego en módulos ES sin empaquetador: bucle principal, jugador HALCÓN-7, cinco armas, meteoritos, siete naves enemigas, jefes HIDRA-9 y GÓLEM MAGMA, oleadas, fondos por sector, audio WebAudio procedural, entrada de teclado y táctil, HUD y menús |
| `www/assets/fonts/*`, `www/icons/*`, `www/manifest.webmanifest`, `www/sw.js` | Tipografías locales Orbitron y Rajdhani, iconos PWA y Android, manifiesto instalable y service worker con precaché sin conexión |
| `android/**` | Proyecto nativo Capacitor con `MainActivity` en modo inmersivo y pantalla siempre encendida, iconos y splash por densidad |
| `tools/check.mjs`, `tools/make_icons.py`, `tools/make_android_assets.py` | Comprobaciones estáticas de sintaxis, manifiesto, service worker y recursos, y generación reproducible de iconos y splash |
| `.github/workflows/*.yml` | CI en cada push a `main` y pull request, despliegue en GitHub Pages tras CI verde y compilación y publicación del APK en releases por etiqueta `v*` |
| `dist/VanguardiaNebular.apk`, `capacitor.config.json`, `package.json`, `package-lock.json`, `LICENSE`, `README.md` | APK de depuración listo para instalar, configuración de Capacitor, dependencias, licencia AGPL-3.0-only y documentación del juego y de la publicación |

### Añadido
- **Vanguardia Nebular**, shooter lateral arcade en español con modos **Arcade** (5 vidas, récords persistentes, mejoras de arma) y **Práctica** (vidas infinitas, escudo permanente y cinco armas a nivel 3).
- Combos, sectores infinitos con fondos propios, jefes de tres fases en los sectores 5, 10, 15…, recogibles y mejoras, récords y ajustes guardados en el dispositivo.
- Controles de teclado (`WASD` o flechas, `Espacio`/`J`, `Shift`/`K`, `E`/`L`, `1`–`5`, `P`/`Esc`) y táctiles (joystick flotante y botones `FUEGO`, `IMPULSO` y `EMP`).
- Versión web instalable como PWA y APK de Android empaquetado con Capacitor.
- Publicación automática en GitHub Pages y compilación del APK en GitHub Releases.

### Por qué hacía falta
- El repositorio solo contenía la licencia; faltaba el juego completo, su empaquetado Android y la automatización de comprobaciones y publicación.

### Qué se hizo
- Se creó el juego web completo sin dependencias de ejecución, se empaquetó con Capacitor para Android y se montaron los workflows de CI, Pages y release del APK, todo documentado en el `README.md`.
- Verificado con `node tools/check.mjs` en CI y en local.

- Versión **1.0.0**.
