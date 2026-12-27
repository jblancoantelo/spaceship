# VANGUARDIA NEBULAR

**Shooter lateral espacial** con sabor a *R-Type* y *Asteroids*: pilota el caza **HALCÓN-7**, recoge armas y escudos, esquiva meteoritos y enfréntate a naves enemigas y a dos jefes colosales. Todo en español, con controles de teclado y táctiles.

Disponible como **web estática** (también instalable como PWA) y como **APK para Android**.

- Web: <https://jblancoantelo.github.io/spaceship/> (publicada con GitHub Pages) · en local: `npm run serve` → <http://localhost:5173>
- APK: [releases de GitHub](https://github.com/jblancoantelo/spaceship/releases/latest) (`VanguardiaNebular-vX.Y.Z.apk`) y copia en [`dist/VanguardiaNebular.apk`](dist/VanguardiaNebular.apk)
- Changelog: [`CHANGELOG.md`](CHANGELOG.md) (una entrada y una versión por commit en `main`)

---

## Modos de juego

### Arcade
La experiencia clásica, pensada para puntuar y superar tu récord.

- **5 vidas** y **3 celdas de escudo** al empezar.
- Récord persistente en el dispositivo y contador animado en la pantalla de resultados.
- **Vida extra cada 30.000 puntos** (hasta 9 vidas; a partir de ahí, +2.000 puntos).
- Al perder una vida reapareces a los 1,5 s con 2,6 s de invulnerabilidad. **El arma vuelve a Pulso Nova Nv.1**: si caes, pierdes las mejoras.
- La partida termina cuando se agotan las vidas. Pausa disponible en cualquier momento (botón del HUD, `P` o `Esc`).

### Práctica
Un laboratorio de pruebas sin castigo para dominar todas las armas.

- **Vidas infinitas**, **escudo permanente de 5 celdas** y **EMP ilimitado** con 1 s de recarga.
- Las **5 armas** están disponibles en **nivel 3** desde el principio: cámbialas con las teclas `1`–`5` o desde la barra inferior de la pantalla.
- Elige el **arma inicial** y el **sector de inicio** (1 a 25) antes de despegar. Los sectores múltiplos de 5 incluyen jefe.
- También guarda tu mejor puntuación de práctica.
- Desde la pausa puedes **Finalizar práctica** para ver el resumen de la sesión o **Salir al menú**.

El juego se pausa solo cuando la pestaña o la app pasa a segundo plano.

---

## Controles

### Teclado

| Acción | Teclas |
| --- | --- |
| Mover el HALCÓN-7 | `W` `A` `S` `D` o flechas |
| Disparar (mantener pulsado) | `Espacio` o `J` |
| Impulso (esquiva invulnerable de 0,17 s) | `Shift` o `K` |
| Pulso EMP (borra proyectiles y daña a todos) | `E` o `L` |
| Cambiar de arma (solo Práctica) | `1`–`5` |
| Pausa / reanudar | `P` o `Esc` |

### Táctil (móvil y tableta)

- **Joystick flotante**: toca y arrastra en la mitad izquierda de la pantalla; el joystick aparece donde apoyas el dedo.
- **Botones**: `FUEGO`, `IMPULSO` y `EMP` en la esquina inferior derecha.
- **Barra de armas**: en Práctica, pulsa un arma de la barra inferior para cambiarla al instante.
- **Auto-disparo**: activado por defecto en pantallas táctiles (configurable en Ajustes o en la pausa).

En el primer toque o clic se desbloquea el audio (requisito de los navegadores). En Android la app se abre en **pantalla completa horizontal** y mantiene la pantalla encendida mientras juegas.

---

## Armas

Todas las armas tienen 3 niveles (`NV1`, `NV2`, `NV3`). En Arcade se mejoran recogiendo el mismo tipo de arma; en Práctica siempre están al máximo.

| Arma | Tecla | Estilo | Descripción |
| --- | --- | --- | --- |
| **Pulso Nova** | `1` | Abanico de plasma | 3–5 proyectiles en dispersión. Equilibrada y fiable a cualquier distancia. |
| **Láser Prisma** | `2` | Haz perforante | Atraviesa varios objetivos en línea (hasta 5 en NV3). |
| **Misiles Enjambre** | `3` | Misiles guiados | 2–4 misiles que persiguen blancos y estallan en área. |
| **Arco Tesla** | `4` | Rayo encadenado | Descarga rápida de corto alcance que salta entre enemigos cercanos (2–4 saltos). |
| **Cañón de Fusión** | `5` | Orbe explosivo | Orbe lento que detona en una gran explosión. Devastador contra grupos y jefes. |

## Mejoras y recogibles

| Recogible | Efecto |
| --- | --- |
| **Arma** | En Arcade cambia al arma recogida o, si ya la llevas, sube un nivel (máx. 3). Al máximo o en Práctica suma **+300 puntos**. |
| **Escudo** | Rellena 2 celdas (máx. 5). Cada celda absorbe un impacto. Si ya está lleno, **+250 puntos**. |
| **Pulso EMP** | +1 carga de EMP en Arcade (máx. 3). En Práctica, **+150 puntos** (allí es ilimitado). |
| **Sobrecarga** | 8 s con la cadencia de disparo multiplicada por 1,75 y +6 % de velocidad (acumulable hasta 16 s). |
| **Tiempo Balístico** | 4,5 s que ralentizan el mundo (enemigos, meteoritos, jefes y proyectiles enemigos) al 42 % (acumulable hasta 12 s). |
| **Vida Extra** | +1 vida en Arcade (hasta 9). Con 9 vidas o en Práctica, **+1.000 puntos**. |

Los jefes derrotados sueltan siempre una lluvia de premios (arma, escudo, EMP, sobrecarga y tiempo balístico o vida extra). Los recogibles que ya están al máximo se convierten en puntos extra.

---

## Bestiario

### Meteoritos

| Meteorito | Comportamiento |
| --- | --- |
| **Roca Ferrosa** | Al destruirla se parte en tres fragmentos más pequeños (grande → mediano → fragmento). |
| **Roca Ígnea** | Al romperse estalla en una lluvia de 8 esquirlas ardientes. |
| **Cristal de Escarcha** | Libera una nova de hielo que ralentiza tu nave unos segundos. |
| **Núcleo de Basalto** | Núcleo rocoso muy duro y lento; suelta dos recogibles asegurados. |
| **Cometa Errante** | Cruza la pantalla a gran velocidad con un trazado en zigzag. |
| **Reliquia Dorada** | Reliquia brillante y frágil; siempre suelta un arma y una mejora. |

### Naves enemigas

| Enemigo | Puntos | Amenaza |
| --- | --- | --- |
| **Dron Explorador** | 100 | Dron ligero que avanza en trayectorias onduladas. |
| **Avispa** | 70 | Muy rápida, ataca en enjambre y cae de un solo impacto. |
| **Caza Vanguardia** | 160 | Se detiene a media pantalla y dispara ráfagas dirigidas. |
| **Torreta Orbitante** | 240 | Torreta blindada que se ancla y bombardea con abanicos de orbes. |
| **Cuchilla Kamikaze** | 200 | Te marca con una línea de aviso y se lanza en picado. |
| **Minador Sombrío** | 220 | Siembra minas flotantes que estallan en 6 esquirlas. |
| **Portanaves Hércules** | 500 | Nave nodriza lenta y resistente que lanza drones exploradores; recogible asegurado. |

### Jefes

Aparecen al final de los sectores **5, 10, 15…** y se alternan entre los dos modelos. Ambos tienen **3 fases** que se desbloquean al bajar del **66 %** y del **33 %** de salud, con patrones cada vez más agresivos. Mientras el jefe está en pantalla suena su propia música.

| Jefe | Título | Sectores | Estilo |
| --- | --- | --- | --- |
| **HIDRA-9** | Acorazado de asalto | 5, 15, 25… | Alterna abanicos de plasma, espirales, drones y un láser horizontal anunciado con aviso. |
| **GÓLEM MAGMA** | Núcleo viviente | 10, 20… | Lanza anillos de orbes, ráfagas dirigidas, meteoritos Ígneos y una espiral de fuego. |

Al derrotar a un jefe hay cámara lenta, se limpian los proyectiles enemigos y se reparten recompensas; después se muestra el banner de sector despejado y se avanza al siguiente sector con su propia ambientación.

---

## Combos, puntuación y sectores

- **Combos**: cada 4 bajas seguidas suben el multiplicador en 0,25 (hasta **×4**). Si pasan 2,6 s sin derribar a nadie o recibes un golpe, el combo se reinicia.
- **Sectores**: infinitos en Arcade (1 a 25 como punto de partida en Práctica); cada uno tiene un nombre y un fondo distinto (órbita exterior, tormenta de iones, campo minado, vacío profundo…). La dificultad, la salud enemiga y la velocidad de sus proyectiles crecen con el sector.
- **Bonus de sector**: al despejar un sector ganas `500 + 100 × sector` puntos, más 1.500 extra tras un jefe, y se limpian los proyectiles enemigos.
- **Récords y ajustes**: se guardan en el almacenamiento local del dispositivo (`vn_scores_v1` y `vn_settings_v1`). Puedes borrar los récords desde **Manual de vuelo → Ajustes** (pide confirmación en dos pasos).
- **Ajustes**: música, efectos de sonido y auto-disparo. La música y los efectos se sintetizan en tiempo real con WebAudio; no hay archivos de audio externos.

---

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
│   │   ├── ui.js              HUD, menús, manual, pausa, resultados y controles táctiles
│   │   └── main.js            Arranque, bucle principal y registro del service worker
│   ├── assets/fonts/          Orbitron y Rajdhani (woff2, locales)
│   ├── icons/                 Iconos PWA y Android generados
│   ├── manifest.webmanifest   Manifiesto PWA
│   └── sw.js                  Service worker (caché sin conexión; solo en la versión web)
├── android/                   Proyecto nativo generado por Capacitor
│   └── app/src/main/           Manifest, MainActivity (inmersión), recursos, iconos y splash
├── tools/
│   ├── check.mjs              Comprobaciones de sintaxis, manifiesto, service worker, recursos y changelog (npm run check)
│   ├── bump-version.mjs       Sube la versión en npm, Android y el pie del menú (npm run bump)
│   ├── make_icons.py          Genera los iconos web (Pillow)
│   └── make_android_assets.py Genera iconos de lanzador, splash y colores de Android
├── .github/workflows/
│   ├── ci.yml                 Integración continua: comprueba la web en cada push a main y en cada PR
│   ├── deploy-pages.yml       Publica www/ en GitHub Pages cuando CI termina bien en main
│   └── release-apk.yml        Compila y publica el APK en releases (versión nueva en main, tags v* o manual)
├── dist/VanguardiaNebular.apk APK de depuración listo para instalar
├── CHANGELOG.md               Historial de cambios: una entrada y una versión por commit en main
├── capacitor.config.json      Configuración de Capacitor
├── package.json               Scripts de desarrollo y compilación
└── LICENSE                    GNU AGPL v3
```

---

## Desarrollo

### Requisitos

- **Node.js** 20 o superior (probado con Node 24) y npm.
- Para compilar Android: **JDK 21**, **Android SDK** con la plataforma **36** y *build-tools* 36, y la variable de entorno `ANDROID_HOME` (o `ANDROID_SDK_ROOT`) apuntando al SDK. Gradle se descarga solo mediante el wrapper incluido.

### Web

```bash
npm install
npm run serve        # sirve www/ en http://localhost:5173
```

No hay paso de compilación: `www/` es la aplicación final y puede servirse desde cualquier alojamiento estático. El *service worker* solo se registra cuando no se ejecuta dentro de Capacitor, de modo que la web funciona sin conexión tras la primera visita.

Para comprobar que todo está en orden antes de subir cambios:

```bash
npm run check        # sintaxis de los módulos ES, manifiesto PWA, recursos de sw.js e index.html, Capacitor, Android y changelog
```

### Versión y changelog

Cada commit que llega a `main` tiene su propia entrada en [`CHANGELOG.md`](CHANGELOG.md) y su propia versión: no se acumulan cambios de varios commits en una entrada ni se reutiliza una versión. El formato de cada entrada (tabla de ficheros, secciones `Añadido`/`Cambiado`/`Corregido`, `Por qué hacía falta`, `Qué se hizo` y versión) está en la cabecera del changelog.

Para subir la versión usa siempre el script, que la actualiza a la vez en `package.json`, `package-lock.json`, `android/app/build.gradle` (sumando 1 al `versionCode`) y el pie de la pantalla de entrada:

```bash
npm run bump patch   # corrección o cambio pequeño (por defecto)
npm run bump minor   # funcionalidad nueva compatible
npm run bump major   # cambio incompatible o versión mayor
```

`npm run check` falla si la última versión de `CHANGELOG.md` no coincide con `package.json`, si una entrada no declara su versión o si se repite alguna.

Al empujar el commit a `main`, el workflow **Compilar y publicar APK** detecta la versión nueva de `package.json` y publica automáticamente la release `vX.Y.Z` con su APK; no hace falta crear la etiqueta a mano. Las reglas completas están en [`AGENTS.md`](AGENTS.md).

### APK Android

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

- Paquete `com.vanguardia.nebular`, `minSdk 24` y `targetSdk 36`, orientación `sensorLandscape`; `versionName` y `versionCode` los gestiona `npm run bump`.
- `MainActivity` activa el modo inmersivo (barras del sistema ocultas, deslizar para mostrarlas) y `FLAG_KEEP_SCREEN_ON`.
- El APK de `dist/` está firmado con la **clave de depuración** de Android: sirve para instalar y probar en cualquier dispositivo, pero para publicar en Google Play hay que generar un *release* firmado con una clave propia (`./gradlew assembleRelease`).
- Si cambias `www/`, vuelve a ejecutar `npm run apk` para regenerar el APK.

### Regenerar iconos y splash

Los iconos web y los recursos nativos (iconos de lanzador adaptativos, splash por densidad y colores) se generan con Python y Pillow y son reproducibles:

```bash
pip install pillow
python tools/make_icons.py           # www/icons/*
python tools/make_android_assets.py  # android/.../res (tras npx cap add android)
```

---

## Publicación automática (GitHub Actions)

El repositorio incluye tres workflows en `.github/workflows/`:

| Workflow | Se ejecuta cuando… | Qué hace |
| --- | --- | --- |
| **CI** (`ci.yml`) | Push a `main` o pull request | Instala dependencias con `npm ci` y ejecuta `npm run check`. |
| **Desplegar en GitHub Pages** (`deploy-pages.yml`) | El workflow CI termina con éxito en `main` (o a mano) | Empaqueta `www/` y lo publica en GitHub Pages. Si CI falla, no publica. |
| **Compilar y publicar APK** (`release-apk.yml`) | Push a `main` con una versión nueva en `package.json` (lo habitual tras `npm run bump`), push de una etiqueta `v*` o a mano | Lee la versión, calcula `vX.Y.Z` y, si esa release no existe, sincroniza Capacitor, compila el APK de depuración y la crea con `VanguardiaNebular-vX.Y.Z.apk`. Si se empuja la etiqueta `v*` o se lanza a mano, reemplaza el APK aunque la release ya exista. |

### Web en GitHub Pages

- Dirección: <https://jblancoantelo.github.io/spaceship/>
- La web usa **rutas relativas** en `index.html`, el manifiesto y `sw.js`, de modo que funciona igual en la raíz de un dominio que en la subruta `/spaceship/` (el *service worker* queda con ámbito `/spaceship/`).
- En este repositorio ya está activado (**Settings → Pages → Build and deployment → Source: GitHub Actions**); si se recrea el repositorio, basta con activarlo así una vez. A partir de ahí, cada push a `main` que pase el CI se publica solo. También puedes lanzar el despliegue manualmente desde **Actions → Desplegar en GitHub Pages → Run workflow**.

### APK en GitHub Releases

No hace falta crear etiquetas ni releases a mano. Al subir una versión a `main`:

```bash
npm run bump patch
# añade la entrada de la nueva versión en CHANGELOG.md
node tools/check.mjs
git add -A && git commit -m "fix: describe el cambio"
git push origin main
```

El workflow **Compilar y publicar APK** lee la versión de `package.json`, calcula la etiqueta `vX.Y.Z` y, si esa release no existe, compila el APK y crea la release con `VanguardiaNebular-vX.Y.Z.apk`. Si la etiqueta o la release ya existen, el push a `main` no vuelve a publicar.

Si quieres forzar la reconstrucción del APK de una versión ya publicada, empuja su etiqueta o lánzalo a mano:

```bash
git tag v1.0.1
git push origin v1.0.1
```

Con una etiqueta `v*` (o desde **Actions → Compilar y publicar APK → Run workflow**, indicando en `tag` una etiqueta/release existente), el workflow reemplaza el APK con `gh release upload --clobber`. Resultado: <https://github.com/jblancoantelo/spaceship/releases>.

### Notas sobre los workflows

- El APK se compila en `ubuntu-latest` con Node 22, Java 21 (Temurin) y el SDK de Android del runner; no requiere `android/local.properties`, que está ignorado en git.
- Los archivos generados (`android/app/src/main/assets/public/`, `capacitor.config.json` de `assets`, `android/capacitor-cordova-android-plugins/`, `build/`, `.gradle/`) están en `.gitignore`: `npx cap sync android` los recrea en cada compilación.
- El APK publicado es de **depuración** (firmado con la clave debug de Android), igual que `dist/VanguardiaNebular.apk`: sirve para instalar y probar, no para publicar en Google Play.

---

## Tecnologías

- **Canvas 2D** con resolución lógica 1280×720 y escalado responsivo; HUD y menús en DOM con unidades de contenedor (`cqw`).
- **Módulos ES nativos**: sin framework ni empaquetador.
- **WebAudio**: banda sonora procedural (cambia entre menú, juego y jefe) y efectos sintetizados.
- **Capacitor 8** para empaquetar la web como aplicación Android.
- **Pillow** para generar todos los recursos gráficos (iconos y splash); el arte del juego se dibuja en tiempo real en el canvas.

## Créditos y licencia

- Código y diseño del juego: **Vanguardia Nebular**, distribuido bajo la **GNU Affero General Public License v3.0** (ver [`LICENSE`](LICENSE)).
- Tipografías: **Orbitron** (Matt McInerney) y **Rajdhani** (Indian Type Foundry), bajo *SIL Open Font License 1.1*.
- No se utilizan imágenes, sonidos ni recursos externos: toda la estética y el audio se generan en tiempo de ejecución.
