<div align="center">

# 🥋 Tatami Live

**Cuadros, marcador y pantalla en vivo para torneos privados de Brazilian Jiu-Jitsu.**
Sin cuentas. Sin suscripciones. Sin dependencias. Lo arrancas con un doble clic.

![Node](https://img.shields.io/badge/Node.js-%E2%89%A5%2016-3c873a?logo=node.js&logoColor=white)
![Dependencias](https://img.shields.io/badge/dependencias-0-fdd835)
![Licencia](https://img.shields.io/badge/licencia-AGPL--3.0-blue)
![Idioma](https://img.shields.io/badge/interfaz-espa%C3%B1ol-e53935)

<img src="docs/cuadro.png" alt="Cuadro de eliminatoria en Tatami Live" width="880">

</div>

---

## ✨ Qué hace

| | |
|---|---|
| 🏆 **Cuadros automáticos** | Eliminatoria directa con BYE repartidos entre los cabezas de serie, o todos contra todos con clasificación. El sorteo es aleatorio. |
| ➡️ **El ganador avanza solo** | Al terminar un combate, el ganador pasa a la siguiente ronda sin tocar nada. |
| ⏱️ **Marcador de combate** | Puntos (+2/+3/+4), ventajas, penalizaciones, stalling, cronómetro, deshacer y cambio de lados. |
| 🔴🔵 **Rojo y azul** | Cada lado tiene su color, personalizable. Al cambiar de lado, los luchadores intercambian colores. |
| 🎥 **Overlay para OBS** | Presentación de 3 s al seleccionar el combate y marcador inferior transparente en directo. |
| 📺 **Pantalla en vivo** | Abre una URL en otra tablet, móvil o TV y ve el combate en tiempo real, con el ganador al terminar. |
| ✎ **Edición del cuadro** | Pulsa un luchador y luego otro para intercambiarlos de sitio, aunque ya haya combates jugados en otras zonas. |
| 🗂️ **Varios torneos a la vez** | Cada torneo es un archivo `.json` en la carpeta `torneos/`. Cambias de uno a otro desde un selector. |
| 🥇 **Podio automático** | Oro, plata y bronce. En eliminatoria puedes elegir entre dos bronces (perdedores de semifinal) o un **combate por el bronce**; en todos contra todos, el top 3. |
| 🔒 **PIN opcional** | Protege la creación y edición; cualquiera puede *ver* el cuadro en modo público. |

## 📸 Capturas

<table>
  <tr>
    <td width="50%"><img src="docs/marcador.png" alt="Marcador de combate"><br><sub><b>Marcador</b> — lo usa el operador de la mesa.</sub></td>
    <td width="50%"><img src="docs/en-vivo.png" alt="Pantalla en vivo"><br><sub><b>Pantalla en vivo</b> — se actualiza sola en cualquier dispositivo.</sub></td>
  </tr>
</table>

## 🚀 Empezar

Necesitas [Node.js](https://nodejs.org) 16 o superior. No hay `npm install`: no usa ningún paquete externo.

**Windows:** doble clic en `start.bat`. Arranca el servidor y abre el navegador.

**macOS / Linux:**

```bash
git clone https://github.com/TU-USUARIO/tatami-live.git
cd tatami-live
node server.js
```

Verás algo así en la consola:

```
Tatami Live en marcha (sin PIN)
  Este equipo:  http://localhost:3000
  En tu red:    http://192.168.1.34:3000   (público: añade /?view=1)
  Torneos en:   ./torneos  (0 guardados)
```

> **Windows y el cortafuegos.** La primera vez, Windows pregunta si permites a *Node.js* usar la red. Marca **Redes privadas** (y *públicas* si tu Wi-Fi está como pública). Sin eso, el móvil carga la web pero otros equipos no se conectan bien.

## 🧭 Cómo se usa en un torneo

1. **Crea el torneo** con *+ Nuevo torneo*.
2. **Crea categorías** con *+ Nueva categoría*: nombre, formato, duración, si quieres **combate por el bronce** (los dos perdedores de semifinal combaten entre sí; mínimo 4 luchadores) y la lista de luchadores (`Nombre, Club`, uno por línea). El cuadro se sortea al instante.
3. **Ajusta el sorteo** si hace falta: *✎ Editar cuadro* → clic en un luchador → clic en otro. También puedes *Sortear de nuevo* mientras no se haya jugado nada.
4. **Combate**: en el cuadro o en *Próximos combates*, pulsa **Combatir ▶**. Se abre el marcador con los dos luchadores ya cargados.
5. **Termina el combate**: elige ganador y motivo (puntos, sumisión, descalificación, walkover, no show, decisión; en todos contra todos también empate). Confirma y pasa al siguiente combate o vuelve al cuadro.
6. **Corrige errores** con *Reabrir* (si el combate siguiente aún no se ha jugado) o con *Manual* para meter un resultado sin usar el marcador.

### Teclas y atajos del marcador

| Acción | Cómo |
|---|---|
| Iniciar / pausar el reloj | Clic en el reloj, botón ▶ o barra espaciadora |
| Ajustar tiempo | −30 · −10 · +10 · +30 |
| Quién va ganando | Más puntos → más ventajas → menos penalizaciones |
| Deshacer | Revierte las últimas acciones de puntuación |
| Colores y stalling | Engranaje ⚙ (colores) y selectores junto a los botones (rojo/azul) |

El marcador guarda su estado en el navegador: si se recarga a mitad de combate no se pierde nada.

## 📱 Varios dispositivos

Todos los dispositivos deben estar en la **misma red** que el ordenador que ejecuta el servidor.

| Para qué | Dirección |
|---|---|
| Organizador (cuadros, marcador) | `http://IP-DEL-PC:3000` |
| Público, solo lectura | `http://IP-DEL-PC:3000/?view=1&t=ID-DEL-TORNEO` (botón *Vista pública*) |
| Pantalla en vivo del torneo | `http://IP-DEL-PC:3000/live?t=ID-DEL-TORNEO` (botón *📺 Pantalla en vivo*) |
| Overlay para OBS | `http://IP-DEL-PC:3000/overlay?t=ID-DEL-TORNEO` (botón *🎥 Overlay OBS*) |
| Pantalla en vivo de un combate concreto | Enlace *Pantalla en vivo ↗* dentro del marcador (útil con varios tatamis) |

**Dos tatamis:** cada operador puntúa desde su móvil o tablet; cada pantalla usa el enlace del combate que quiere mostrar.

## 🎥 Overlay para OBS

Tatami Live incluye un **overlay transparente** para retransmitir los combates con OBS (o cualquier software que admita fuentes de navegador).

<table>
  <tr>
    <td width="50%"><img src="docs/overlay-intro.png" alt="Tarjeta de presentación del combate"><br><sub><b>1.</b> Al seleccionar el combate: tarjeta de presentación durante 3 s.</sub></td>
    <td width="50%"><img src="docs/overlay-marcador.png" alt="Marcador inferior"><br><sub><b>2.</b> Después: marcador en la parte inferior, en directo.</sub></td>
  </tr>
</table>

**Cómo añadirlo en OBS**

1. En la app pulsa **🎥 Overlay OBS**: copia la URL del torneo (`http://IP-DEL-PC:3000/overlay?t=ID-DEL-TORNEO`).
2. En OBS: *Fuentes → + → Navegador*. Pega la URL, tamaño **1920 × 1080** y deja el fondo transparente (el CSS por defecto de OBS ya lo hace).
3. Colócala encima de tu cámara. Cuando el operador abre un combate en el marcador, el overlay muestra la presentación **3 segundos** y después el marcador con puntos, ventajas, penalizaciones, stalling y reloj. Al terminar el combate muestra el ganador unos segundos y se oculta solo.

El overlay se ve más grande o más pequeño según el tamaño de la fuente: está diseñado a 1920×1080 y se escala solo.

| Parámetro | Ejemplo | Qué hace |
|---|---|---|
| `t` | `?t=ab12cd34` | Torneo (obligatorio) |
| `c`, `m` | `&c=…&m=…` | Limita el overlay a una categoría o a un combate concreto (útil con varios tatamis; el marcador tiene un enlace *Overlay OBS ↗* ya preparado) |
| `intro` | `&intro=5` | Segundos de la tarjeta de presentación (`0` para quitarla). Por defecto `3` |
| `end` | `&end=10` | Segundos que se muestra el ganador (`0` para quitarlo). Por defecto `8` |
| `dim` | `&dim=0` | Quita el oscurecimiento del fondo durante la presentación |
| `demo` | `?demo&bg=1` | Ciclo de demostración con datos falsos, sin necesidad de un combate real. Sirve para preparar la escena |
| `bg` | `&bg=1` | Pinta un fondo de prueba para verlo en un navegador normal |

Si recargas la fuente de OBS a mitad de un combate, el overlay salta directamente al marcador, sin repetir la presentación.

## ⚙️ Configuración

Se configura con variables de entorno:

| Variable | Por defecto | Para qué |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `TORNEO_PIN` | *(vacío)* | Si lo defines, crear, editar y puntuar piden este PIN. Ver sigue siendo libre |
| `TORNEOS_DIR` | `./torneos` | Carpeta donde se guardan los torneos |

```bash
TORNEO_PIN=1234 PORT=8080 node server.js        # macOS / Linux
```

En Windows, descomenta la línea `rem set TORNEO_PIN=1234` de `start.bat`.

## 💾 Datos y copias de seguridad

Cada torneo es **un archivo legible** en `torneos/`, con nombre `nombre-del-torneo_ID.json`. Para una copia de seguridad basta con copiar la carpeta. Un torneo eliminado se mueve a `torneos/_papelera/`, no se borra.

La carpeta `torneos/` está en `.gitignore`: **los nombres de tus participantes no se suben a GitHub**.

## 🧱 Estructura

```
tatami-live/
├── server.js          # Servidor HTTP + API + lógica de cuadros (sin dependencias)
├── start.bat          # Arranque con doble clic en Windows
├── public/
│   ├── index.html     # Cuadros, categorías, cola de combates, edición
│   ├── match.html     # Marcador de combate (operador)
│   ├── live.html      # Pantalla en vivo (espectadores)
│   └── overlay.html   # Overlay transparente para OBS
├── docs/              # Capturas del README
└── torneos/           # Se crea sola: un .json por torneo
```

<details>
<summary><b>🔌 API</b> (por si quieres integrarlo con otra cosa)</summary>

<br>

Todas las rutas devuelven JSON. Las que modifican datos requieren la cabecera `x-pin` si hay PIN configurado.

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/torneos` | Lista de torneos |
| `POST` | `/api/torneos` | Crea un torneo `{title}` |
| `DELETE` | `/api/torneos/:id` | Mueve un torneo a la papelera |
| `GET` | `/api/t/:id/state` | Estado completo del torneo |
| `POST` | `/api/t/:id/title` | Renombra el torneo |
| `POST` | `/api/t/:id/cat` | Crea y sortea una categoría `{name, format, duration, athletes[]}` |
| `DELETE` | `/api/t/:id/cat/:cid` | Elimina una categoría |
| `POST` | `/api/t/:id/cat/:cid/reshuffle` | Vuelve a sortear (si no hay combates jugados) |
| `POST` | `/api/t/:id/cat/:cid/swap` | Intercambia dos luchadores `{x, y}` |
| `POST` | `/api/t/:id/cat/:cid/match/:mid/result` | Guarda un resultado `{winner, reason, score}` |
| `POST` | `/api/t/:id/cat/:cid/match/:mid/reopen` | Reabre un combate |
| `POST` | `/api/t/:id/live` | El marcador publica su estado en vivo |
| `GET` | `/api/live` | Combates en vivo ahora mismo |
| `GET` | `/api/events` | Eventos en tiempo real (SSE): `change` y `live` |

</details>

## 🧩 Cómo funciona por dentro

- **Tiempo real:** el servidor usa [Server-Sent Events](https://developer.mozilla.org/es/docs/Web/API/Server-sent_events). Las pantallas, además, consultan el estado cada 2 s como respaldo si la conexión se corta.
- **Cronómetro:** el marcador envía el tiempo restante y si está corriendo; cada pantalla cuenta localmente, así que el reloj va fluido sin saturar la red.
- **Sorteo:** barajado Fisher–Yates con `crypto.randomInt`; los BYE se asignan a las posiciones de los cabezas de serie.
- **Cuadros editables:** al intercambiar luchadores se recalculan los BYE y los avances, y el servidor rechaza movimientos que dejarían el cuadro inconsistente.

## ⚠️ Limitaciones actuales

- Solo eliminatoria directa y todos contra todos: **no hay doble eliminación ni repesca** (sin combate por el bronce, los dos bronces salen de los perdedores de semifinal).
- El sorteo no separa luchadores del mismo club.
- No se pueden editar nombres ni clubes de un luchador una vez creada la categoría (sí intercambiarlos de posición).
- Pensado para uso en una red local; si lo expones a internet, activa `TORNEO_PIN` y ponlo detrás de HTTPS.
- La tipografía [Oswald](https://fonts.google.com/specimen/Oswald) se carga desde Google Fonts; sin internet se usa una fuente de respaldo.

## 🗺️ Ideas para el futuro

- [ ] Separar por club al sortear
- [ ] Doble eliminación y repesca
- [ ] Editar nombre/club y sustituir a un luchador
- [ ] Importar luchadores desde CSV
- [ ] Impresión del cuadro y del podio en PDF
- [ ] Asignación de combates a tatamis y orden de combate

## 🤖 Sobre este proyecto

Tatami Live es un proyecto **vibecodeado**: el código se ha generado con ayuda de IA ([Claude](https://claude.ai), de Anthropic) y está **supervisado, probado y mantenido por su autor**, [@Daviid926](https://github.com/Daviid926). Se ha probado con torneos de ejemplo, pero revisa y prueba el cuadro antes de usarlo en un evento real. Los *issues* y *pull requests* son bienvenidos.

## 📄 Licencia

**GNU Affero General Public License v3.0 only** (`AGPL-3.0-only`). Puedes usarlo, modificarlo y compartirlo. Si ofreces una versión modificada como servicio por red, la licencia te obliga a ofrecer su código fuente a quienes la usen. Texto completo: <https://www.gnu.org/licenses/agpl-3.0.html>. Más detalles en [LICENSE](LICENSE).

<div align="center">
<sub>Hecho para que los torneos pequeños no tengan que pagar por organizarse. Oss! 🥋</sub>
</div>
