// Fichero generado por tools/build-meta.mjs a partir de CHANGELOG.md. No editar a mano.
export const CHANGELOG_ENTRIES = [
  {
    "date": "2027-01-02",
    "title": "Fondo espacial más rápido y estrellas fugaces",
    "version": "1.6.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/js/background.js`",
        "Las nebulosas reutilizan su gradiente radial por contexto en vez de recrearlo cada frame, la base espacial cachea su gradiente, las estrellas se dibujan como puntos con `fillRect` agrupadas por color y se añade la animación de estrellas fugaces: estela pre-renderizada, destello en la cabeza, aparición aleatoria cada 2,8–7,5 s, a veces en pareja y con inclinación acorde al desplazamiento del fondo"
      ],
      [
        "`www/js/game.js`",
        "`resize()` limita el `dpr` a 1,5 en pantallas pequeñas (menos de 900×560 px) o táctiles en lugar de 2"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`, `www/sw.js`, `www/version.json`, `www/js/version.js`, `www/js/changelog-data.js`",
        "Versión 1.5.0 → 1.6.0 (`versionName` `1.6.0`, `versionCode` 12, caché del service worker y pie del menú actualizados)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "**Estrellas fugaces** en el fondo espacial: cruzan la pantalla en diagonal hacia abajo-izquierda con una estela luminosa y un pequeño destello en la cabeza, tanto en el menú como durante la partida."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "El fondo espacial reduce su coste por frame: nebulosas con gradiente reutilizado, base cacheada, estrellas como puntos con `fillRect` agrupadas por color y `dpr` limitado a 1,5 en móviles y pantallas pequeñas (un ~44 % menos de píxeles pintados por frame).",
          "Los planetas se siguen dibujando al vuelo, con su halo aditivo, porque pre-renderizarlos resultó más caro."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "El fondo se redibuja entero a 60 fps y concentraba su coste en las nebulosas, las estrellas y el render a `dpr` 2 en móviles; además solo tenía desplazamiento y parpadeo como animación propia."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se midió en Chromium el coste de cada capa y de varias alternativas (sprites de nebulosa y de planeta, `arc` frente a `fillRect`); se descartaron los sprites por ser más lentos en modo aditivo y se aplicaron solo las mejoras demostradas. La mejora medida del fondo es del ~14 % a `dpr` 1 y neutra a `dpr` 2, donde manda el área rellenada por las nebulosas.",
          "Las estrellas fugaces usan un sprite de estela pre-renderizado y el brillo cacheado de `gfx.js`, con un coste indistinguible del ruido de medida.",
          "Verificado con `npm run check`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2027-01-01",
    "title": "Escuadrón de drones ampliable con recogibles hasta 10 unidades",
    "version": "1.5.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/js/config.js`",
        "`DRONE` añade `max: 10` y `start: 1`; `PICKUPS` incorpora el recogible `drone` con su nombre y color"
      ],
      [
        "`www/js/player.js`",
        "El dron único pasa a ser un escuadrón (`droneCount` y `drones`) con formación de hasta 10 posiciones alrededor de la nave; `addDrone()` suma unidades hasta el máximo, `deployDrone()` despliega todo el escuadrón con disparo escalonado, y al caer en Arcade vuelve a 1 dron"
      ],
      [
        "`www/js/game.js`",
        "El recogible Dron entra en el botín aleatorio de ambos modos (sin salir si ya hay 10); al recogerlo añade un dron al escuadrón o suma +300 puntos si está al máximo"
      ],
      [
        "`www/js/projectiles.js`",
        "El recogible `drone` tiene etiqueta «DRON» e icono hexagonal propio de dron"
      ],
      [
        "`www/js/ui.js`",
        "El HUD muestra «DRON ×N», el indicador táctil enseña el número de drones cuando está listo y las mejoras activas reflejan el tamaño del escuadrón"
      ],
      [
        "`www/index.html`",
        "Etiqueta del medidor de dron con contador y textos de controles, consejos del manual actualizados al escuadrón ampliable"
      ],
      [
        "`README.md`",
        "Complemento, tabla de recogibles, controles y pérdida de mejoras al caer actualizados con el escuadrón de hasta 10 drones"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`, `www/sw.js`, `www/version.json`, `www/js/version.js`, `www/js/changelog-data.js`",
        "Versión 1.4.0 → 1.5.0 (`versionName` `1.5.0`, `versionCode` 11, caché del service worker y pie del menú actualizados)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "**Recogible Dron Auxiliar**: durante los sectores aparece en el botín aleatorio de Arcade y Práctica y añade un dron al escuadrón, hasta un máximo de **10**.",
          "El escuadrón completo se despliega a la vez con `R` o el botón `DRON`, ocupando una formación alrededor de la nave y disparando de forma escalonada.",
          "El HUD indica el número de drones del escuadrón (`DRON ×N`) y avisa cuando está ampliado."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "El Dron Auxiliar deja de ser una sola unidad: empiezas con 1 dron y los recogibles amplían el escuadrón; en Arcade pierdes los drones extra al caer y vuelves a 1, mientras que en Práctica se conservan.",
          "Al recoger un dron con el escuadrón ya al máximo se suman **+300 puntos**."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "El complemento de dron siempre desplegaba una única unidad y no había forma de ampliarlo recogiendo bonus durante los sectores."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se convirtió el dron en un escuadrón con contador y formación de hasta 10 posiciones, se añadió el recogible con su icono y sonido de recogida, se integró en las tablas de botín y en el HUD, y se actualizaron textos y documentación.",
          "Verificado con `npm run check`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-31",
    "title": "Nuevas armas y complementos lanzables: Cañón de Riel, Metralla, Cohetes Tácticos y Dron Auxiliar",
    "version": "1.4.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/js/config.js`",
        "Se añaden las armas `riel` y `metralla` a `WEAPON_ORDER`, `WEAPONS` y `weaponStats` (tres niveles cada una); se definen `ROCKET` y `DRONE` con daño, área, velocidad, duración y recargas de Arcade y Práctica"
      ],
      [
        "`www/js/player.js`",
        "Disparo de `Cañón de Riel` (dardo perforante) y `Metralla` (abanico de perdigones); `fireRockets()` lanza una salva de cohetes guiados con explosión en área y `deployDrone()` despliega un dron que acompaña y dispara solo; cooldowns, dibujo del dron, reseteo al caer y al reaparecer"
      ],
      [
        "`www/js/projectiles.js`",
        "Nuevos proyectiles `slug`, `pellet`, `rocket` y `drone` con estelas, dibujo propio y explosión de cohete al agotarse"
      ],
      [
        "`www/js/game.js`",
        "`bulletHit()` trata los cohetes con `explodeRocket()`, que aplica daño en área con anillo, explosión y sacudida"
      ],
      [
        "`www/js/input.js`",
        "Acciones `rocket` (`Q`, `U`) y `drone` (`R`) con botones táctiles propios y limpieza de estado"
      ],
      [
        "`www/js/gfx.js`",
        "Glifos de las armas `riel` y `metralla` para HUD, selector y arsenal"
      ],
      [
        "`www/js/audio.js`",
        "Efectos `shoot_riel`, `shoot_metralla`, `shoot_rocket`, `drone` y `droneShot` con sus límites de repetición"
      ],
      [
        "`www/js/ui.js`",
        "Nombres, etiquetas y formatos de nivel de las nuevas armas; indicadores de recarga de cohetes y dron en el HUD, botones táctiles y aviso del dron activo entre las mejoras"
      ],
      [
        "`www/index.html`, `www/css/style.css`",
        "Medidores COHETES y DRON, botones táctiles nuevos, filas de controles y consejos del manual, textos de Práctica a siete armas y teclas 1–7, rejillas de siete/ cuatro columnas y ajustes del muelle de Práctica"
      ],
      [
        "`README.md`",
        "Tabla de armas con Riel y Metralla, sección de complementos, controles de teclado y táctil actualizados"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`, `www/sw.js`, `www/version.json`, `www/js/version.js`, `www/js/changelog-data.js`",
        "Versión 1.3.0 → 1.4.0 (`versionName` `1.4.0`, `versionCode` 10, caché del service worker y pie del menú actualizados)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "**Cañón de Riel** (tecla `6`): dardo hipersónico perforante de alto daño y cadencia lenta, con 3–5 objetivos atravesados según el nivel.",
          "**Metralla** (tecla `7`): abanico de 5–9 perdigones de corto alcance, ideal a bocajarro.",
          "**Cohetes Tácticos** (tecla `Q`/`U` o botón `COHETE`): salva de dos cohetes guiados con explosión en área que se lanza a voluntad cuando la recarga está lista.",
          "**Dron Auxiliar** (tecla `R` o botón `DRON`): dron que escolta a la nave y dispara solo al objetivo más cercano durante 10 segundos.",
          "Medidores de recarga de cohetes y dron en el HUD, con indicadores en los botones táctiles."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "El arsenal pasa de cinco a siete armas; en Práctica se seleccionan con `1`–`7` y la barra inferior, y el selector de arma inicial y el arsenal del manual se adaptan a las nuevas rejillas.",
          "Los complementos cohetes y dron están disponibles en ambos modos con recargas más cortas en Práctica, por lo que no dependen de recogibles."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "El juego solo tenía cinco armas principales y un único complemento pasivo; faltaban armas con roles claros (perforante pesado y corto alcance) y habilidades complementarias que el jugador pudiera lanzar cuando quisiera sin cambiar de arma."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se añadieron las dos armas siguiendo la estructura existente (configuración, disparo, proyectiles, glifos, sonidos, HUD y manual) y se integraron en `WEAPON_ORDER` para que teclado, Práctica y arsenal las recojan automáticamente.",
          "Se implementaron los complementos como acciones independientes del disparo principal: los cohetes generan una salva con recarga y el dron se actualiza, dibuja y dispara mientras está desplegado; ambos se muestran en el HUD y en los controles táctiles.",
          "Se actualizaron textos, estilos y documentación, y se verificó con `npm run check`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-31",
    "title": "Retrodisparo como complemento de todas las armas",
    "version": "1.3.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/js/config.js`",
        "Se retira el arma `retro` de `WEAPON_ORDER`, `WEAPONS` y `weaponStats`; se añade el recogible `retro` en `PICKUPS` y el arsenal vuelve a cinco armas"
      ],
      [
        "`www/js/player.js`",
        "Campo `retro` activo por defecto en Práctica y perdido al caer en Arcade; `fire()` dispara la salva del arma activa y, con Retrodisparo, también su versión espejada hacia atrás con el mismo nivel, daño, cadencia y proyectiles"
      ],
      [
        "`www/js/game.js`",
        "El Retrodisparo entra en la tabla de recogibles de ambos modos y su recogida activa el complemento o suma +300 puntos si ya estaba activo"
      ],
      [
        "`www/js/projectiles.js`",
        "Se elimina el proyectil propio `retro`; el recogible usa el glifo del complemento y la etiqueta «RETRO»"
      ],
      [
        "`www/js/gfx.js`",
        "El glifo `retro` se conserva para el recogible del complemento"
      ],
      [
        "`www/js/audio.js`",
        "Se retira el sonido `shoot_retro`: el disparo trasero usa el sonido del arma activa"
      ],
      [
        "`www/js/ui.js`",
        "Se quitan los textos del arma `retro` del arsenal y se muestra «Retrodisparo» en las mejoras activas del HUD"
      ],
      [
        "`www/index.html`, `www/css/style.css`",
        "Práctica vuelve a cinco armas y teclas 1–5, se anuncia el Retrodisparo siempre activo y las rejillas vuelven a cinco columnas"
      ],
      [
        "`README.md`",
        "Tabla de armas sin Retrodisparo, sección del complemento, recogible y modo Práctica actualizados"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`, `www/sw.js`, `www/version.json`, `www/js/version.js`, `www/js/changelog-data.js`",
        "Versión 1.2.0 → 1.3.0 (`versionName` `1.3.0`, `versionCode` 9, caché del service worker y pie del menú actualizados)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Cambiado",
        "items": [
          "El **Retrodisparo** deja de ser una sexta arma y pasa a ser un complemento: con cualquier arma activa replica hacia atrás la misma salva (Nova, Prisma, Enjambre, Tesla o Fusión), con su nivel y estadísticas.",
          "En **Práctica** el complemento está activo siempre; en **Arcade** se obtiene como recogible y se pierde al caer.",
          "El HUD muestra «Retrodisparo» entre las mejoras activas y el recogible aparece en la tabla de botín de ambos modos.",
          "El selector de arma inicial, la barra de Práctica y el arsenal del manual vuelven a cinco columnas y las teclas de selección a `1`–`5`."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "El Retrodisparo funcionaba como un arma más con proyectiles propios en lugar de complementar a las armas existentes, así que no se podía combinar el fuego trasero con Nova, Prisma, Enjambre, Tesla o Fusión."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se eliminó el arma `retro` y su proyectil, y se refactorizó el disparo del jugador para lanzar la salva del arma activa con una dirección (`1` delante, `-1` detrás) cuando el complemento está activo.",
          "Se añadió el recogible Retrodisparo, su recogida con puntos si ya estaba activo, el indicador en el HUD y la disponibilidad permanente en Práctica.",
          "Verificado con `npm run check`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-31",
    "title": "Nuevo arma Retrodisparo con fuego hacia delante y por detrás",
    "version": "1.2.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/js/config.js`",
        "Sexta arma `retro` en `WEAPON_ORDER`, definición en `WEAPONS`, estadísticas por nivel en `weaponStats` y color propio"
      ],
      [
        "`www/js/player.js`",
        "Disparo de `Retrodisparo`: abanico de plasma hacia delante y salva espejada por detrás de la nave, con partículas en ambos extremos"
      ],
      [
        "`www/js/projectiles.js`",
        "Nuevo proyectil `retro` con dibujo, estela y etiqueta corta «RETRO» en los recogibles"
      ],
      [
        "`www/js/gfx.js`",
        "Glifo del arma `retro` con doble chevrón y núcleo central"
      ],
      [
        "`www/js/audio.js`",
        "Efecto de sonido `shoot_retro` con su límite de repetición"
      ],
      [
        "`www/js/ui.js`",
        "Nombres cortos, etiqueta, descripción y formato de niveles para el arsenal y el selector de práctica"
      ],
      [
        "`www/js/input.js`, `www/js/game.js`",
        "Las teclas de selección de arma pasan a recorrer `WEAPON_ORDER` en lugar de un límite fijo de 5"
      ],
      [
        "`www/index.html`, `www/css/style.css`",
        "Textos de controles y práctica actualizados a 1–6 y seis armas; rejillas del selector y del arsenal a seis columnas"
      ],
      [
        "`README.md`",
        "Tabla de armas, controles y modo Práctica con el Retrodisparo y las teclas 1–6"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.1.0 → 1.2.0 (`versionName` `1.2.0`, `versionCode` 8 y pie del menú `v1.2.0`)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "**Retrodisparo**: sexta arma, disponible en Práctica con la tecla `6` o desde la barra inferior y como recogible en Arcade.",
          "Dispara un abanico de plasma hacia delante y otro espejado hacia atrás en cada ráfaga, con 3, 4 o 5 proyectiles por sentido según el nivel."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "El límite fijo de cinco armas en la entrada de teclado y en la selección de Práctica se sustituye por `WEAPON_ORDER`.",
          "El selector de arma inicial, la barra de Práctica y el arsenal del manual se adaptan a seis columnas."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "Faltaba una opción de fuego trasero que cubriera enemigos que quedan detrás de la nave tras un impulso o un sobrevuelo."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se añadió el arma `retro` siguiendo la estructura de las existentes (configuración, disparo, proyectil, glifo, sonido, HUD y manual) y se actualizó la documentación de usuario y los textos de teclas.",
          "Verificado con `npm run check`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-28",
    "title": "Notas de versión, historial y actualizaciones en web y APK",
    "version": "1.1.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/index.html`",
        "Nueva pestaña «Novedades» en el Manual de vuelo y botón «NOVEDADES» en el menú principal con indicador de actualización"
      ],
      [
        "`www/js/update.js`",
        "Comprobación de actualizaciones: `version.json` y service worker en web; release más reciente de GitHub y descarga del APK con el plugin Browser en Android"
      ],
      [
        "`www/js/changelog-data.js`",
        "Notas del changelog incrustadas como módulo ES, generadas desde `CHANGELOG.md`"
      ],
      [
        "`www/js/ui.js`",
        "Render del historial de versiones, notas de la versión instalada, estado de comprobación y botones de actualización"
      ],
      [
        "`www/js/version.js`",
        "Versión y fecha de compilación incrustadas, gestionadas por `npm run bump`"
      ],
      [
        "`www/sw.js`",
        "Sin `skipWaiting` automático, activación por mensaje `SKIP_WAITING`, caché con la versión y `version.json` siempre desde la red"
      ],
      [
        "`www/css/style.css`",
        "Estilos de novedades, tablas del changelog, estados y aviso del menú"
      ],
      [
        "`tools/build-meta.mjs`, `tools/write-version.mjs`",
        "Generación reproducible de `changelog-data.js` y `version.json`"
      ],
      [
        "`tools/bump-version.mjs`, `tools/check.mjs`",
        "El bump actualiza `version.js`, `version.json`, la caché del service worker y el changelog incrustado; el check verifica su coherencia"
      ],
      [
        "`www/js/main.js`",
        "El registro del service worker pasa al módulo de actualizaciones"
      ],
      [
        "`.github/workflows/deploy-pages.yml`",
        "Genera `version.json` con la fecha de despliegue antes de publicar"
      ],
      [
        "`package.json`, `package-lock.json`",
        "Nuevo script `meta` y plugin `@capacitor/browser` para abrir la descarga del APK"
      ],
      [
        "`README.md`, `docs/desarrollo.md`, `docs/publicacion.md`",
        "Documentación de novedades, actualizaciones y ficheros nuevos"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.0.5 → 1.1.0 (`versionName` `1.1.0`, `versionCode` 7 y pie del menú `v1.1.0`)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "**Novedades de la versión actual**: el panel muestra la versión instalada, su fecha de compilación y las notas de esa versión extraídas de `CHANGELOG.md`.",
          "**Historial completo**: sección desplegable con todas las versiones del changelog, de la más reciente a la más antigua.",
          "**Buscar actualización**:",
          "Indicador dorado en el botón **NOVEDADES** del menú cuando hay una actualización disponible en la web."
        ],
        "paragraphs": [
          "- En la web: consulta `version.json` sin caché, fuerza `reg.update()` del service worker y avisa si hay una compilación nueva esperando; el botón **Descargar actualización** activa el service worker nuevo y recarga la página. - En el APK: consulta la última release de GitHub, compara versiones semver y el botón **Descargar APK** abre la descarga del `VanguardiaNebular-vX.Y.Z.apk` en el navegador del dispositivo."
        ],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "El service worker ya no se activa solo al instalarse: queda esperando y nada se recarga hasta que el usuario decide actualizar.",
          "La caché del service worker pasa a llamarse `vanguardia-nebular-vX.Y.Z` y se actualiza automáticamente en cada `npm run bump`.",
          "El historial que se muestra en la app se genera con `npm run meta` (y automáticamente en el bump) a partir de `CHANGELOG.md`."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "Los usuarios no tenían forma de consultar qué incluye la versión que están usando ni el historial de cambios.",
          "En la web una versión nueva quedaba en caché hasta una recarga manual y no había ninguna comprobación visible; en el APK no existía ningún aviso ni enlace de descarga de la última release."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se adaptó el enfoque de Consumo Luz (service worker en modo aviso, `version.json`, changelog incrustado y sección de versión con comprobar/descargar) a la web estática sin bundler de Vanguardia Nebular y se añadió la rama nativa de Capacitor con la API de releases de GitHub.",
          "Se generan `www/js/changelog-data.js` y `www/version.json` de forma reproducible, y `npm run check` falla si no coinciden con `CHANGELOG.md` y `package.json`.",
          "Verificado con `npm run check` y revisión del panel en la web."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-28",
    "title": "Agranda el menú principal en móvil",
    "version": "1.0.5",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/css/style.css`",
        "Nuevo bloque `@media` para pantallas táctiles o de poca altura en horizontal que amplía tipografías, tarjetas de modo, botones, interruptores y tarjeta de la nave del menú principal"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.0.4 → 1.0.5 (`versionName` `1.0.5`, `versionCode` 6 y pie del menú `v1.0.5`)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Cambiado",
        "items": [
          "En móvil en horizontal el menú principal aprovecha mejor el escenario 16:9: título, subtítulo, descripciones y llamadas a la acción se ven más grandes, las tarjetas de modo son más anchas y altas y los botones e interruptores tienen mayor superficie táctil.",
          "La tarjeta de la nave también crece y el diseño de escritorio permanece intacto."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "En el teléfono el menú se veía demasiado pequeño y dejaba espacio libre alrededor, con textos de difícil lectura y botones pequeños."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se añadió una media query que se activa en horizontal con puntero táctil o con una altura de ventana de hasta 480 px: ensancha la columna principal, reduce márgenes y aumenta proporcionalmente las medidas en `cqw` del menú principal sin salirse del escenario.",
          "Se verificó en viewport móvil de 844×390 y en escritorio de 1280×720, sin desbordes ni cambios en el diseño de escritorio."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-27",
    "title": "Mueve la documentación técnica del README a docs/ y la enlaza desde AGENTS.md",
    "version": "1.0.4",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`docs/desarrollo.md`",
        "Nueva guía técnica con requisitos, comandos web, estructura del proyecto, compilación Android, regeneración de iconos y splash, y tecnologías; antes estaban en `README.md`"
      ],
      [
        "`docs/publicacion.md`",
        "Nueva guía con el funcionamiento técnico de los workflows, GitHub Pages, releases del APK y notas de compilación; antes estaban en `README.md`"
      ],
      [
        "`README.md`",
        "Queda solo como documentación de usuario (modos, controles, armas, recogibles, bestiario, combos, créditos y licencia) con una sección «Documentación» que enlaza a `docs/`, `AGENTS.md` y `CHANGELOG.md`; se retiran las secciones de estructura, desarrollo, publicación y tecnologías"
      ],
      [
        "`AGENTS.md`",
        "«Documentación canónica» incluye `docs/desarrollo.md` y `docs/publicacion.md`; los enlaces internos pasan a esos ficheros y el detalle técnico de disparadores y reconstrucción de releases se delega en `docs/publicacion.md`"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.0.3 → 1.0.4 (`versionName` `1.0.4`, `versionCode` 5 y pie del menú `v1.0.4`)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Cambiado",
        "items": [
          "El `README.md` deja de contener información técnica de desarrollo y publicación; esa información vive en `docs/desarrollo.md` y `docs/publicacion.md`.",
          "`AGENTS.md` enlaza directamente a las guías de `docs/` como documentación canónica para agentes y contribuidores."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "Aunque el README ya no repetía las reglas de `AGENTS.md`, seguía mezclando la presentación del juego con estructura del proyecto, comandos de desarrollo, compilación Android, publicación y tecnologías.",
          "La documentación técnica estaba fuera de una carpeta `docs/` y no era fácil de localizar desde `AGENTS.md`."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se separó el contenido técnico del README en dos guías dentro de `docs/`, se dejó el README centrado en el jugador y se actualizaron `AGENTS.md` y los enlaces cruzados.",
          "Verificado con `node tools/check.mjs` y, al empujar `main`, con la publicación automática de la release `v1.0.4`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-27",
    "title": "Unifica la documentación: cada tema vive en un solo fichero",
    "version": "1.0.3",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`AGENTS.md`",
        "Se queda solo con las reglas y el flujo de trabajo; se retiran el resumen del juego, la tabla de comandos, el árbol del proyecto, la plantilla duplicada del changelog y los detalles de Android que ya están en `README.md` o `CHANGELOG.md`; se añade la sección «Documentación canónica» que asigna cada tema a un único fichero"
      ],
      [
        "`README.md`",
        "Se retiran las secciones duplicadas de versión/changelog y publicación (tabla de workflows, subsecciones de Pages y Releases y notas de workflows); quedan el juego, la estructura, el desarrollo local y una sección breve de publicación con enlaces a `AGENTS.md` y `CHANGELOG.md`"
      ],
      [
        "`CHANGELOG.md`",
        "La cabecera se limita al formato de entrada y a un enlace a `AGENTS.md` para las reglas; se elimina el párrafo que repetía las reglas de versionado y se añade la entrada de esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.0.2 → 1.0.3 (`versionName` `1.0.3`, `versionCode` 4 y pie del menú `v1.0.3`)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Cambiado",
        "items": [
          "La documentación queda separada por responsabilidades: `README.md` describe el juego, la estructura y el desarrollo; `AGENTS.md` fija las reglas de versión, changelog y publicación; `CHANGELOG.md` guarda el historial y el formato de las entradas.",
          "`AGENTS.md` indica expresamente que no se copie en un fichero lo que ya es canónico en otro."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "Las reglas de versionado y publicación se repetían en `README.md`, `AGENTS.md` y la cabecera de `CHANGELOG.md`, y la estructura del proyecto y los detalles de Android aparecían a la vez en `README.md` y `AGENTS.md`.",
          "Varias copias de la misma información podían quedar desincronizadas al cambiar una regla o un comando."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se definió una fuente única por tema y se recortó cada documento a su responsabilidad, dejando enlaces entre ellos en lugar de texto duplicado.",
          "Los detalles operativos de publicación quedan en `AGENTS.md` y la documentación de uso y desarrollo en `README.md`.",
          "Verificado con `node tools/check.mjs` y, al empujar `main`, con la publicación automática de la release `v1.0.3`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-27",
    "title": "Publica la release automáticamente al subir la versión y documenta las reglas en AGENTS.md",
    "version": "1.0.2",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`.github/workflows/release-apk.yml`",
        "Nuevo job `version` que resuelve la etiqueta `vX.Y.Z` desde `package.json` en push a `main`, desde la etiqueta en push `v*` o desde `workflow_dispatch`; si la release/etiqueta ya existe en un push a `main` se salta la compilación y, si no existe, compila el APK y crea la release apuntando al commit con `--target`"
      ],
      [
        "`AGENTS.md`",
        "Guía para agentes y contribuidores con las reglas de versión, changelog, publicación automática de la release, flujo de push a `main`, calidad, Android, licencia y estructura del proyecto"
      ],
      [
        "`tools/bump-version.mjs`",
        "El mensaje final recuerda que al llegar a `main` se publicará la release `vX.Y.Z` automáticamente"
      ],
      [
        "`README.md`",
        "Documenta que basta con subir la versión y empujar a `main` para que salte la release, enlaza `AGENTS.md`, actualiza la tabla de workflows, el árbol del proyecto y el enlace a la última release"
      ],
      [
        "`CHANGELOG.md`",
        "Nueva entrada para esta versión"
      ],
      [
        "`package.json`, `package-lock.json`, `android/app/build.gradle`, `www/index.html`",
        "Versión 1.0.1 → 1.0.2 (`versionName` `1.0.2`, `versionCode` 3 y pie del menú `v1.0.2`)"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "Publicación automática de la release del APK al empujar a `main` un commit que sube la versión: el workflow lee `package.json`, calcula `vX.Y.Z`, compila el APK y crea la release con `VanguardiaNebular-vX.Y.Z.apk` si aún no existe.",
          "`AGENTS.md` con las reglas del repositorio: una entrada y una versión por commit en `main`, subida de versión con `npm run bump`, release automática al subir versión, flujo de publicación y comprobaciones obligatorias."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "El workflow **Compilar y publicar APK** se dispara también en cada push a `main` y no solo con etiquetas `v*` o de forma manual; en `main` evita reconstruir si la etiqueta o la release de esa versión ya existen.",
          "La creación de la release desde `main` usa el commit empujado como destino de la etiqueta.",
          "`README.md` y `AGENTS.md` recogen el nuevo flujo sin necesidad de crear etiquetas a mano."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "Al subir la versión y empujar `main` no saltaba la release: el workflow solo escuchaba etiquetas `v*`, así que había que crear y empujar la etiqueta a mano y era fácil olvidarlo.",
          "Las reglas de versionado, changelog y publicación estaban repartidas y no había una guía permanente para agentes y contribuidores."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se añadió el disparo por `push` a `main` con un job previo que detecta la versión de `package.json`, comprueba si la etiqueta/release ya existe y decide si hay que compilar; el job de compilación reutiliza esa etiqueta y crea la release en el commit correspondiente.",
          "Se creó `AGENTS.md` con todas las reglas, incluida la de que **siempre que se sube versión a `main` debe publicarse la release automáticamente**, y se actualizaron `README.md` y el mensaje de `npm run bump`.",
          "Verificado con `npm run check` y, al empujar `main`, con la ejecución del propio workflow que publica la release `v1.0.2`."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-27",
    "title": "Reorganiza los controles de la nave e implanta el changelog versionado",
    "version": "1.0.1",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/index.html`",
        "La tarjeta de la nave de la pantalla de entrada usa una fila `.sc-keyrow` por control, con las teclas agrupadas en `.sc-combo` y la etiqueta en `.sc-label`; el pie del menú pasa a mostrar `v1.0.1`"
      ],
      [
        "`www/css/style.css`",
        "`.sc-keys` pasa a ser una lista vertical con una fila por control, teclas a la izquierda y etiqueta alineada a la derecha; se añaden `.sc-keyrow`, `.sc-combo` y `.sc-label` y se retira la rejilla de dos columnas que partía los controles"
      ],
      [
        "`CHANGELOG.md`",
        "Historial de cambios con el formato de Consumo Luz: una entrada por commit, tabla `Cambio`/`Detalle`, secciones funcionales y `Por qué hacía falta`/`Qué se hizo`, y versión al final"
      ],
      [
        "`tools/bump-version.mjs`",
        "Script `npm run bump [patch\\",
        "minor\\",
        "major]` que sube la versión en `package.json`, `package-lock.json`, `android/app/build.gradle` (con `versionCode` +1) y el pie de `www/index.html`"
      ],
      [
        "`tools/check.mjs`",
        "Valida que `package.json` tiene una versión `x.y.z`, que hay una versión por entrada del changelog, sin duplicados, y que la última coincide con `package.json`"
      ],
      [
        "`package.json`, `package-lock.json`",
        "Nuevo script `bump` y versión 1.0.0 → 1.0.1"
      ],
      [
        "`README.md`",
        "Enlaza el `CHANGELOG.md`, documenta el comando `bump`, actualiza el árbol del proyecto y deja de fijar una versión Android concreta"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "`CHANGELOG.md` con el historial de Vanguardia Nebular y el formato de entrada por commit y versión.",
          "Comando `npm run bump patch|minor|major` para subir la versión de forma conjunta en npm, Android y el pie del menú.",
          "Comprobación en `npm run check` de la coherencia entre el changelog y `package.json`."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Cambiado",
        "items": [
          "La tarjeta de la nave muestra los controles en cuatro filas independientes: `W` `A` `S` `D` o flechas → **MOVER**, `Espacio` o `J` → **DISPARAR**, `Shift` o `K` → **IMPULSO**, `E` o `L` → **PULSO EMP**.",
          "La versión del proyecto pasa a **1.0.1** y el pie del menú la muestra actualizada."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Corregido",
        "items": [
          "En la pantalla de entrada, las etiquetas y las teclas de la tarjeta de la nave se veían mal: la rejilla de dos columnas partía la fila de movimiento y desalineaba cada etiqueta respecto a sus teclas. Ahora cada etiqueta queda en la misma fila que sus teclas, a la derecha y alineada."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "Las teclas de movimiento ocupaban demasiado para media tarjeta y obligaban a saltos de línea que separaban las etiquetas de sus teclas, dificultando saber qué hacía cada control.",
          "El proyecto no tenía historial de versiones ni una forma reproducible de subir la versión, y la versión de npm, Android y el menú podía quedar desincronizada."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se sustituyó la rejilla de controles por una lista vertical con una fila por control, teclas a la izquierda y etiqueta a la derecha, con un acento lateral que agrupa visualmente cada pareja.",
          "Se creó `CHANGELOG.md` con el formato de Consumo Luz, se añadió el script `tools/bump-version.mjs` y se conectó su validación en `tools/check.mjs`.",
          "Verificado con `node tools/check.mjs` y revisión visual de la tarjeta a 1280×720."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  },
  {
    "date": "2026-12-27",
    "title": "Publicación inicial: Vanguardia Nebular para web y Android",
    "version": "1.0.0",
    "rows": [
      [
        "Cambio",
        "Detalle"
      ],
      [
        "`www/index.html`, `www/css/style.css`",
        "Menú principal, modos Arcade y Práctica, HUD, manual de vuelo, pausa, resultados, banner de sector y barra de jefe; estilos con unidades `cqw`"
      ],
      [
        "`www/js/*.js`",
        "Juego en módulos ES sin empaquetador: bucle principal, jugador HALCÓN-7, cinco armas, meteoritos, siete naves enemigas, jefes HIDRA-9 y GÓLEM MAGMA, oleadas, fondos por sector, audio WebAudio procedural, entrada de teclado y táctil, HUD y menús"
      ],
      [
        "`www/assets/fonts/*`, `www/icons/*`, `www/manifest.webmanifest`, `www/sw.js`",
        "Tipografías locales Orbitron y Rajdhani, iconos PWA y Android, manifiesto instalable y service worker con precaché sin conexión"
      ],
      [
        "`android/**`",
        "Proyecto nativo Capacitor con `MainActivity` en modo inmersivo y pantalla siempre encendida, iconos y splash por densidad"
      ],
      [
        "`tools/check.mjs`, `tools/make_icons.py`, `tools/make_android_assets.py`",
        "Comprobaciones estáticas de sintaxis, manifiesto, service worker y recursos, y generación reproducible de iconos y splash"
      ],
      [
        "`.github/workflows/*.yml`",
        "CI en cada push a `main` y pull request, despliegue en GitHub Pages tras CI verde y compilación y publicación del APK en releases por etiqueta `v*`"
      ],
      [
        "`dist/VanguardiaNebular.apk`, `capacitor.config.json`, `package.json`, `package-lock.json`, `LICENSE`, `README.md`",
        "APK de depuración listo para instalar, configuración de Capacitor, dependencias, licencia AGPL-3.0-only y documentación del juego y de la publicación"
      ]
    ],
    "items": [],
    "paragraphs": [],
    "groups": [
      {
        "title": "Añadido",
        "items": [
          "**Vanguardia Nebular**, shooter lateral arcade en español con modos **Arcade** (5 vidas, récords persistentes, mejoras de arma) y **Práctica** (vidas infinitas, escudo permanente y cinco armas a nivel 3).",
          "Combos, sectores infinitos con fondos propios, jefes de tres fases en los sectores 5, 10, 15…, recogibles y mejoras, récords y ajustes guardados en el dispositivo.",
          "Controles de teclado (`WASD` o flechas, `Espacio`/`J`, `Shift`/`K`, `E`/`L`, `1`–`5`, `P`/`Esc`) y táctiles (joystick flotante y botones `FUEGO`, `IMPULSO` y `EMP`).",
          "Versión web instalable como PWA y APK de Android empaquetado con Capacitor.",
          "Publicación automática en GitHub Pages y compilación del APK en GitHub Releases."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Por qué hacía falta",
        "items": [
          "El repositorio solo contenía la licencia; faltaba el juego completo, su empaquetado Android y la automatización de comprobaciones y publicación."
        ],
        "paragraphs": [],
        "rows": []
      },
      {
        "title": "Qué se hizo",
        "items": [
          "Se creó el juego web completo sin dependencias de ejecución, se empaquetó con Capacitor para Android y se montaron los workflows de CI, Pages y release del APK, todo documentado en el `README.md`.",
          "Verificado con `node tools/check.mjs` en CI y en local."
        ],
        "paragraphs": [],
        "rows": []
      }
    ]
  }
];
