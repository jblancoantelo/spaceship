# VANGUARDIA NEBULAR

**Shooter lateral espacial** con sabor a *R-Type* y *Asteroids*: pilota el caza **HALCÓN-7**, recoge armas y escudos, esquiva meteoritos y enfréntate a naves enemigas y a dos jefes colosales. Todo en español, con controles de teclado y táctiles.

Disponible como **web estática** (también instalable como PWA) y como **APK para Android**.

- Web: <https://jblancoantelo.github.io/spaceship/>
- APK: [releases de GitHub](https://github.com/jblancoantelo/spaceship/releases/latest) (`VanguardiaNebular-vX.Y.Z.apk`)

---

## Modos de juego

### Arcade
La experiencia clásica, pensada para puntuar y superar tu récord.

- **5 vidas** y **3 celdas de escudo** al empezar.
- Récord persistente en el dispositivo y contador animado en la pantalla de resultados.
- **Vida extra cada 30.000 puntos** (hasta 9 vidas; a partir de ahí, +2.000 puntos).
- Al perder una vida reapareces a los 1,5 s con 2,6 s de invulnerabilidad. **El arma vuelve a Pulso Nova Nv.1, pierdes el Retrodisparo y el escuadrón vuelve a 1 dron**: si caes, pierdes las mejoras.
- La partida termina cuando se agotan las vidas. Pausa disponible en cualquier momento (botón del HUD, `P` o `Esc`).

### Práctica
Un laboratorio de pruebas sin castigo para dominar todas las armas.

- **Vidas infinitas**, **escudo permanente de 5 celdas** y **EMP ilimitado** con 1 s de recarga.
- Las **7 armas** están disponibles en **nivel 3** desde el principio: cámbialas con las teclas `1`–`7` o desde la barra inferior de la pantalla. El **Retrodisparo** está siempre activo, y los **cohetes** y el **dron** recargan más rápido.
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
| Cohetes tácticos (salva de área bajo demanda) | `Q` o `U` |
| Escuadrón de drones (escoltan y disparan solos) | `R` |
| Cambiar de arma (solo Práctica) | `1`–`7` |
| Pausa / reanudar | `P` o `Esc` |

### Táctil (móvil y tableta)

- **Joystick flotante**: toca y arrastra en la mitad izquierda de la pantalla; el joystick aparece donde apoyas el dedo.
- **Botones**: `FUEGO`, `COHETE`, `DRON`, `IMPULSO` y `EMP` en la esquina inferior derecha.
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
| **Cañón de Riel** | `6` | Dardo hipersónico | Proyectil muy rápido y contundente que atraviesa varios objetivos en fila (3–5 según nivel). |
| **Metralla** | `7` | Perdigones de corto alcance | Abanico de 5–9 perdigones con gran daño a bocajarro y poco alcance. |

### Complementos

Los complementos no sustituyen al arma principal: se combinan con ella.

| Complemento | Cómo se usa | Efecto |
| --- | --- | --- |
| **Retrodisparo** | En Práctica siempre activo; en Arcade se recoge como cápsula y se pierde al caer. | Replica hacia atrás la misma salva del arma equipada, con su nivel y estadísticas. |
| **Cohetes Tácticos** | `Q` / `U` o botón `COHETE` cuando quieras. | Lanza una salva de 2 cohetes de área hacia delante. Recarga de 2,8 s en Arcade y 1 s en Práctica. |
| **Dron Auxiliar** | `R` o botón `DRON` cuando quieras. | Despliega todo tu escuadrón de drones, que te escolta y dispara solo al objetivo más cercano durante 10 s. Empiezas con 1 dron y cada recogible de Dron añade uno más (máximo 10). Recarga de 13 s en Arcade y 6 s en Práctica. |

## Mejoras y recogibles

| Recogible | Efecto |
| --- | --- |
| **Arma** | En Arcade cambia al arma recogida o, si ya la llevas, sube un nivel (máx. 3). Al máximo o en Práctica suma **+300 puntos**. |
| **Escudo** | Rellena 2 celdas (máx. 5). Cada celda absorbe un impacto. Si ya está lleno, **+250 puntos**. |
| **Retrodisparo** | Activa el complemento de fuego trasero con el arma activa. Si ya está activo o en Práctica, **+300 puntos**. |
| **Dron Auxiliar** | Añade 1 dron al escuadrón (hasta 10). Con el escuadrón al máximo, **+300 puntos**. En Arcade se pierden al caer. |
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
- **Récords y ajustes**: se guardan en el dispositivo. Puedes borrar los récords desde **Manual de vuelo → Ajustes** (pide confirmación en dos pasos).
- **Ajustes**: música, efectos de sonido y auto-disparo. La música y los efectos se generan en tiempo real; no hay archivos de audio externos.
- **Novedades y actualizaciones**: desde **Manual de vuelo → Novedades** (o con el botón **NOVEDADES** del menú) se ven las notas de la versión instalada, el historial completo de versiones incrustado desde `CHANGELOG.md` y el botón **Buscar actualización**. En la web descarga la nueva compilación con el service worker y recarga; en el APK consulta la última release de GitHub y abre la descarga del APK en el navegador.

---

## Documentación

- [`docs/desarrollo.md`](docs/desarrollo.md): requisitos, comandos, estructura del proyecto, compilación Android, iconos y tecnologías.
- [`docs/publicacion.md`](docs/publicacion.md): CI, GitHub Pages y publicación de releases.
- [`AGENTS.md`](AGENTS.md): reglas de versión, changelog y publicación para agentes y contribuidores.
- [`CHANGELOG.md`](CHANGELOG.md): historial de versiones.

---

## Créditos y licencia

- Código y diseño del juego: **Vanguardia Nebular**, distribuido bajo la **GNU Affero General Public License v3.0** (ver [`LICENSE`](LICENSE)).
- Tipografías: **Orbitron** (Matt McInerney) y **Rajdhani** (Indian Type Foundry), bajo *SIL Open Font License 1.1*.
- No se utilizan imágenes, sonidos ni recursos externos: toda la estética y el audio se generan en tiempo de ejecución.
