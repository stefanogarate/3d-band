# BANDA — low poly session

Escenario 3D interactivo hecho con **Three.js** (Vite, JavaScript plano). Cinco músicos low-poly tocan en un escenario con luces de concierto, y cada uno se puede controlar desde el panel o desde la consola del navegador.


> 🚨 No hacen música, solo tocan para que puedas poner tu música encima y hagas tu video!

![Captura de pantalla](./public/screenshots/banda.png)
![Captura de pantalla](./public/screenshots/timeline.png)


## Arrancar

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # bundle de producción en dist/
```

## Qué se puede controlar

| Miembro | Acción | Valores |
| --- | --- | --- |
| Guitarra | posición de la mano en el mástil | `near` · `mid` · `far` |
| Guitarra / bajo | púa / rasgueo | `strum()` |
| Teclado | sección que toca | `left` · `mid` · `right` |
| Batería | pieza que golpea | `kick` · `snare` · `hihat` · `crash` |
| Voz | registro | `normal` · `scream` · `growl` |
| Todos | posición y giro en el escenario | `place(x, z, rotation)` |

El panel lateral conserva el mini-mapa del escenario y el tempo (70–168 BPM). Los controles de cada músico viven ahora en un **timeline modal inferior** tipo piano-roll.

## Timeline

- Cada músico tiene su pista: guitarra y bajo (traste + púa/rasgueo), teclado (sección + tocar), batería (bombo, caja, charles, crash) y voz (normal, grito, gutural).
- Clic en una celda para activarla o desactivarla; arrastrá con el mouse para pintar varios pasos.
- Las filas de traste, sección y voz son excluyentes: activar una apaga las otras del mismo paso.
- El timeline arranca con la demo original de 8 compases y se puede cambiar a 4, 8 o 16 compases. El contenido se repite/recorta al cambiar la duración.
- **Play** inicia la reproducción en loop, **Pausa** congela la toma y **Stop** vuelve al inicio y deja a la banda en reposo.
- Antes de dar play los músicos quedan totalmente quietos: no hay groove, ni balanceo, ni instrumentos en movimiento. `Espacio` reproduce o pausa.

## API desde la consola

```js
band.guitar.fret("far");        // mano al final del mástil
band.bass.strum();
band.keys.section("left");
band.drums.hit("snare");
band.vocal.mode("scream");
band.place("guitar", 2.4, 1.6, -0.4);

show.play();                    // arranca el timeline
show.setBpm(132);
show.setBars(16);               // 4 | 8 | 16
show.setCell("drums.crash", 0, true);
show.toggleCell("vocal.scream", 16);
```

`band`, `show` y `stage` quedan expuestos en `window`.

## Estructura

```
src/
  main.js              arranque, bucle de render
  stage.js             renderer, cámara, luces, escenario y post-proceso
  band.js              los cinco músicos, colocación y pose de reposo
  show.js              timeline programable (pistas, celdas, loop y transporte)
  ui.js                panel lateral y piano-roll del timeline
  characters/          rig low-poly (cuerpo, cabeza, pelo, brazos, piernas)
    arm.js             brazo con IK analítico de dos huesos
  instruments/         guitarra/bajo, teclado, batería, micrófono
  members/             lógica de cada músico (postura, manos, instrumento)
  lib/                 matemáticas (damp, IK, segmentos) y materiales
```

## Detalles de implementación

- **Manos sin dedos**, geometría facetada y materiales planos con `flat()`.
- **IK de dos huesos** resuelta en el espacio local del pecho; los instrumentos cuelgan del pecho (guitarra, micro) o de la raíz (teclado, batería) y se convierten con `toChest()`.
- Las tres posiciones del mástil se interpolan con un escalar (`fretSlide`), así la mano se desliza en lugar de saltar.
- La batería usa un pie para el bombo; las manos golpean las piezas con un resorte en los platillos.
- `Band.update` recibe el estado de reproducción: en reposo solo se actualiza la colocación, así los cuerpos y los instrumentos quedan congelados.
- Cada miembro implementa `restPose()` para apagar su instrumento (teclas, platillos, boca y micrófono) antes del primer play o después de Stop.
- La cámara se reencuadra sola en orientación vertical (móvil).
- Bloom suave con `UnrealBloomPass`; se puede desactivar con `const BLOOM = false` en `src/stage.js`.
